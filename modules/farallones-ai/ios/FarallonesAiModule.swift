import ExpoModulesCore
import FirebaseAILogic
import FirebaseAppCheck
import FirebaseCore
#if canImport(FoundationModels)
import FoundationModels
#endif

/// What JS asks for. Mode and model names match `lib/ai/types.ts`.
struct GenerateRequest: Record {
  @Field var prompt: String = ""
  @Field var mode: String = "prefer_on_device"
  @Field var cloudModel: String = ""
  @Field var onDeviceModel: String = "stable"
  @Field var responseSchema: [String: Any]?
}

struct ModelOptions: Record {
  @Field var cloudModel: String = ""
  @Field var onDeviceModel: String = "stable"
}

/// A typed failure; the code is what JS reads (`ERR_*`). Never carries the prompt.
final class AiException: Exception, @unchecked Sendable {
  init(_ code: String, _ message: String) {
    super.init(name: code, description: message, code: code)
  }
}

/// FARA-77 — Firebase AI Logic with hybrid inference on iOS, the same contract
/// as the Kotlin module (FARA-72).
///
/// The phone's model is Apple Foundation Models (`SystemLanguageModel`, iOS 26
/// with Apple Intelligence). The cloud model is Gemini through Firebase AI
/// Logic: on iOS 27 as `GeminiLanguageModel` in the same Foundation Models
/// session, so both models take the same prompt and the same schema; on older
/// systems through `GenerativeModel`. Firebase 13 dropped its own
/// `HybridModel` in favour of this, so the four modes are chosen here, and
/// `source` is the model that actually answered.
///
/// With a JSON Schema, both models are held to it: Apple's guided generation
/// on the phone and `responseJsonSchema` in the cloud. JS still validates.
///
/// The phone's model needs no Firebase setup; the cloud needs
/// `GoogleService-Info.plist` and App Check (debug provider in development,
/// App Attest in store builds).
///
/// Prompts and responses are never logged here.
public class FarallonesAiModule: Module {
  private var appCheckProvider = "none"
  private var warmSession: AnyObject?

  public func definition() -> ModuleDefinition {
    Name("FarallonesAi")

    Events("onDownloadProgress")

    OnCreate {
      self.configureFirebase()
    }

    Function("getConfig") {
      return ["appCheckProvider": self.appCheckProvider, "platform": "ios"]
    }

    AsyncFunction("getAvailability") { (_: ModelOptions) -> String in
      return Self.onDeviceAvailability()
    }

    /// Apple downloads the model with Apple Intelligence; an app cannot start
    /// it. This waits while the system finishes it, so the screen's progress
    /// still means something.
    AsyncFunction("prepare") { (_: ModelOptions) async throws -> Bool in
      var availability = Self.onDeviceAvailability()
      if availability == "available" {
        self.sendProgress("completed")
        return true
      }
      guard availability == "downloading" else {
        throw AiException("ERR_ON_DEVICE_UNAVAILABLE", "Apple Intelligence is off or this device has no on-device model")
      }
      self.sendProgress("started")
      for _ in 0..<300 {
        try await Task.sleep(nanoseconds: 2_000_000_000)
        availability = Self.onDeviceAvailability()
        if availability == "available" {
          self.sendProgress("completed")
          return true
        }
        if availability != "downloading" { break }
        self.sendProgress("downloading")
      }
      self.sendProgress("failed")
      throw AiException("ERR_ON_DEVICE_UNAVAILABLE", "The on-device model is not ready")
    }

    AsyncFunction("generate") { (request: GenerateRequest) async throws -> [String: Any] in
      if request.prompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
        throw AiException("ERR_INVALID_REQUEST", "Empty prompt")
      }
      if request.cloudModel.isEmpty {
        throw AiException("ERR_INVALID_REQUEST", "A cloud model name is required")
      }
      let started = DispatchTime.now()
      let (text, source) = try await self.run(request)
      let ms = Double(DispatchTime.now().uptimeNanoseconds - started.uptimeNanoseconds) / 1_000_000
      return ["text": text, "source": source, "ms": Int(ms.rounded())]
    }

    AsyncFunction("warmUp") {
      #if canImport(FoundationModels)
      if #available(iOS 26.0, *), Self.onDeviceAvailability() == "available", self.warmSession == nil {
        let session = LanguageModelSession()
        session.prewarm()
        self.warmSession = session
      }
      #endif
    }

    Function("release") {
      self.warmSession = nil
    }

    AsyncFunction("getAppCheckDebugToken") { () -> String? in
      guard self.appCheckProvider == "debug", let app = FirebaseApp.app() else { return nil }
      return AppCheckDebugProvider(app: app)?.currentDebugToken()
    }
  }

  // MARK: - Setup

  /// App Check's factory has to be set before `FirebaseApp.configure()`.
  /// Without `GoogleService-Info.plist` only the phone's model works.
  private func configureFirebase() {
    guard Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil else {
      appCheckProvider = "none"
      return
    }
    appCheckProvider = Self.configuredProvider()
    if FirebaseApp.app() == nil {
      if appCheckProvider == "debug" {
        AppCheck.setAppCheckProviderFactory(AppCheckDebugProviderFactory())
      } else {
        AppCheck.setAppCheckProviderFactory(AppAttestFactory())
      }
      FirebaseApp.configure()
    }
  }

  /// Written to Info.plist by the config plugin; debug builds default to the debug provider.
  private static func configuredProvider() -> String {
    if let value = Bundle.main.object(forInfoDictionaryKey: "FarallonesAppCheckProvider") as? String,
       value == "debug" || value == "app_attest" {
      return value
    }
    #if DEBUG
    return "debug"
    #else
    return "app_attest"
    #endif
  }

  private func sendProgress(_ state: String) {
    sendEvent("onDownloadProgress", ["state": state, "bytesDownloaded": 0, "bytesTotal": 0])
  }

  // MARK: - Modes

  private func run(_ request: GenerateRequest) async throws -> (String, String) {
    let localReady = Self.onDeviceAvailability() == "available"
    switch request.mode {
    case "only_on_device":
      guard localReady else {
        throw AiException("ERR_ON_DEVICE_UNAVAILABLE", "The on-device model is not available")
      }
      return (try await onDevice(request), "on_device")
    case "prefer_on_device":
      if localReady {
        do {
          return (try await onDevice(request), "on_device")
        } catch is CancellationError {
          throw AiException("ERR_UNKNOWN", "Cancelled")
        } catch {
          // Like the Android SDK: a failed local answer falls back to the cloud.
        }
      }
      return (try await cloud(request), "cloud")
    case "prefer_in_cloud":
      do {
        return (try await cloud(request), "cloud")
      } catch let error as AiException where localReady && ["ERR_NETWORK", "ERR_BUSY", "ERR_SERVICE_DISABLED", "ERR_APP_CHECK", "ERR_NOT_CONFIGURED"].contains(error.code) {
        return (try await onDevice(request), "on_device")
      }
    case "only_in_cloud":
      return (try await cloud(request), "cloud")
    default:
      throw AiException("ERR_INVALID_REQUEST", "Unknown mode: \(request.mode)")
    }
  }

  // MARK: - On-device (Apple Foundation Models)

  static func onDeviceAvailability() -> String {
    #if canImport(FoundationModels)
    if #available(iOS 26.0, *) {
      switch SystemLanguageModel.default.availability {
      case .available:
        return "available"
      case .unavailable(.modelNotReady):
        return "downloading"
      default:
        return "unavailable"
      }
    }
    #endif
    return "unavailable"
  }

  private func onDevice(_ request: GenerateRequest) async throws -> String {
    #if canImport(FoundationModels)
    if #available(iOS 26.0, *) {
      let session = LanguageModelSession()
      do {
        if let schema = try Self.generationSchema(request.responseSchema) {
          // Greedy: the most likely answer, the least room to invent.
          let response = try await session.respond(
            to: request.prompt,
            schema: schema,
            includeSchemaInPrompt: false,
            options: GenerationOptions(samplingMode: .greedy)
          )
          return response.content.jsonString
        }
        return try await session.respond(to: request.prompt).content
      } catch {
        throw Self.classify(error, request.mode, onDevice: true)
      }
    }
    #endif
    throw AiException("ERR_ON_DEVICE_UNAVAILABLE", "Foundation Models needs iOS 26")
  }

  // MARK: - Cloud (Gemini through Firebase AI Logic)

  /// Gemini sometimes never answers when it is overloaded; a reading must not hang.
  private static let cloudTimeout: UInt64 = 30_000_000_000

  private func cloud(_ request: GenerateRequest) async throws -> String {
    try await withThrowingTaskGroup(of: String.self) { group in
      group.addTask { try await self.callCloud(request) }
      group.addTask {
        try await Task.sleep(nanoseconds: Self.cloudTimeout)
        throw AiException("ERR_BUSY", "The cloud model did not answer in time")
      }
      defer { group.cancelAll() }
      guard let text = try await group.next() else {
        throw AiException("ERR_UNKNOWN", "No answer")
      }
      return text
    }
  }

  private func callCloud(_ request: GenerateRequest) async throws -> String {
    guard FirebaseApp.app() != nil else {
      throw AiException("ERR_NOT_CONFIGURED", "Firebase is not configured for iOS (GoogleService-Info.plist)")
    }
    let ai = FirebaseAI.firebaseAI(backend: .googleAI())
    do {
      #if canImport(FoundationModels)
      if #available(iOS 27.0, *) {
        let session = LanguageModelSession(model: ai.geminiLanguageModel(name: request.cloudModel))
        if let schema = try Self.generationSchema(request.responseSchema) {
          // Firebase sends the schema to Gemini as responseJsonSchema.
          let response = try await session.respond(to: request.prompt, schema: schema, includeSchemaInPrompt: false)
          return response.content.jsonString
        }
        return try await session.respond(to: request.prompt).content
      }
      #endif
      let model = ai.generativeModel(
        modelName: request.cloudModel,
        generationConfig: request.responseSchema == nil ? nil : GenerationConfig(responseMIMEType: "application/json")
      )
      return try await model.generateContent(request.prompt).text ?? ""
    } catch let error as AiException {
      throw error
    } catch {
      throw Self.classify(error, request.mode, onDevice: false)
    }
  }

  // MARK: - Schema

  #if canImport(FoundationModels)
  /// JSON Schema (as zod writes it) to a Foundation Models schema. Covers what
  /// the app's schemas use: objects, strings, numbers, booleans, arrays, string
  /// enums, and `anyOf` with null for optional values. JS sends `x-order` with
  /// each object's keys, because the bridge does not keep key order and the
  /// model fills properties in order.
  @available(iOS 26.0, *)
  static func generationSchema(_ json: [String: Any]?) throws -> GenerationSchema? {
    guard let json else { return nil }
    do {
      return try GenerationSchema(root: dynamicSchema(json, name: "Answer").schema, dependencies: [])
    } catch {
      throw AiException("ERR_INVALID_REQUEST", "Unsupported response schema")
    }
  }

  @available(iOS 26.0, *)
  private static func dynamicSchema(_ json: [String: Any], name: String) -> (schema: DynamicGenerationSchema, optional: Bool) {
    if let choices = json["anyOf"] as? [[String: Any]] {
      let values = choices.filter { ($0["type"] as? String) != "null" }
      let optional = values.count < choices.count
      if values.count == 1 {
        return (dynamicSchema(values[0], name: name).schema, optional)
      }
      let options = values.enumerated().map { dynamicSchema($0.element, name: "\(name)\($0.offset)").schema }
      return (DynamicGenerationSchema(name: name, anyOf: options), optional)
    }
    if let values = json["enum"] as? [String] {
      return (DynamicGenerationSchema(name: name, anyOf: values), false)
    }
    switch json["type"] as? String {
    case "object":
      let properties = json["properties"] as? [String: Any] ?? [:]
      let required = Set(json["required"] as? [String] ?? [])
      let order = (json["x-order"] as? [String])?.filter { properties[$0] != nil } ?? properties.keys.sorted()
      let fields = order.map { key -> DynamicGenerationSchema.Property in
        let child = properties[key] as? [String: Any] ?? [:]
        let (schema, optional) = dynamicSchema(child, name: key)
        return DynamicGenerationSchema.Property(
          name: key,
          description: child["description"] as? String,
          schema: schema,
          isOptional: optional || !required.contains(key)
        )
      }
      // Explicit nulls: the model writes every key, so it does not skip
      // fields that come after an empty one.
      if #available(iOS 26.4, *) {
        return (DynamicGenerationSchema(name: name, representNilExplicitlyInGeneratedContent: true, properties: fields), false)
      }
      return (DynamicGenerationSchema(name: name, properties: fields), false)
    case "array":
      let items = json["items"] as? [String: Any] ?? [:]
      return (DynamicGenerationSchema(arrayOf: dynamicSchema(items, name: "\(name)Item").schema), false)
    case "number":
      return (DynamicGenerationSchema(type: Double.self), false)
    case "integer":
      return (DynamicGenerationSchema(type: Int.self), false)
    case "boolean":
      return (DynamicGenerationSchema(type: Bool.self), false)
    default:
      return (DynamicGenerationSchema(type: String.self), false)
    }
  }
  #else
  static func generationSchema(_ json: [String: Any]?) throws -> Never? { nil }
  #endif

  // MARK: - Errors

  /// Maps framework and SDK failures to the codes JS understands.
  private static func classify(_ error: Error, _ mode: String, onDevice: Bool) -> AiException {
    if let error = error as? AiException { return error }
    let text = String(describing: error)
    #if DEBUG
    // Error types and server messages only; the prompt never reaches the log.
    NSLog("FarallonesAi: request failed (%@, %@): %@", mode, onDevice ? "on_device" : "cloud", String(text.prefix(400)))
    #endif

    #if canImport(FoundationModels)
    if #available(iOS 26.0, *), let generation = error as? LanguageModelSession.GenerationError {
      switch generation {
      case .rateLimited, .concurrentRequests:
        return AiException("ERR_BUSY", "The model is busy; try again")
      case .assetsUnavailable:
        return AiException("ERR_ON_DEVICE_UNAVAILABLE", "The on-device model is not available")
      case .exceededContextWindowSize, .unsupportedGuide, .unsupportedLanguageOrLocale:
        return AiException("ERR_INVALID_REQUEST", "The model cannot take this request")
      case .decodingFailure:
        return AiException("ERR_UNKNOWN", "The model's answer could not be read")
      default:
        return AiException("ERR_UNKNOWN", "The model declined to answer")
      }
    }
    if #available(iOS 27.0, *), let language = error as? LanguageModelError {
      switch language {
      case .rateLimited:
        return AiException("ERR_BUSY", "The model is busy; try again")
      case .timeout:
        return AiException("ERR_NETWORK", "The model did not answer in time")
      case .contextSizeExceeded, .unsupportedCapability, .unsupportedGenerationGuide, .unsupportedLanguageOrLocale:
        return AiException("ERR_INVALID_REQUEST", "The model cannot take this request")
      default:
        return AiException("ERR_UNKNOWN", "The model declined to answer")
      }
    }
    #endif

    let lower = text.lowercased()
    if lower.contains("429") || lower.contains("resource_exhausted") || lower.contains("resource exhausted") || lower.contains("quota") {
      return AiException("ERR_BUSY", "The model is busy; try again")
    }
    if lower.contains("firebasevertexai") || lower.contains("has not been used") || lower.contains("service_disabled") {
      return AiException("ERR_SERVICE_DISABLED", "Firebase AI Logic is not enabled for this project")
    }
    if lower.contains("app check") || lower.contains("appcheck") || lower.contains("permission_denied") || lower.contains("403") {
      return AiException("ERR_APP_CHECK", "Firebase rejected the request (App Check or project permissions)")
    }
    // Gemini overloaded: HTTP 503, or 500 with "high demand". Temporary, so busy.
    if lower.contains("serviceunavailable") || lower.contains("503") || lower.contains("high demand") || lower.contains("http 500") {
      return AiException("ERR_BUSY", "The cloud model is overloaded; try again")
    }
    if error is URLError || lower.contains("networkfailure") || lower.contains("offline") {
      return AiException("ERR_NETWORK", "No connection to the cloud model")
    }
    if mode == "only_on_device" {
      return AiException("ERR_ON_DEVICE_UNAVAILABLE", "The on-device model is not available")
    }
    return AiException("ERR_UNKNOWN", String(describing: type(of: error)))
  }
}

/// App Attest for store builds (iOS 14+), DeviceCheck before that.
private final class AppAttestFactory: NSObject, AppCheckProviderFactory {
  func createProvider(with app: FirebaseApp) -> AppCheckProvider? {
    if #available(iOS 14.0, *) {
      return AppAttestProvider(app: app)
    }
    return DeviceCheckProvider(app: app)
  }
}

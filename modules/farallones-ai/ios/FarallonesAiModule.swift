import ExpoModulesCore

/// FARA-72 placeholder: on iOS the AI is not wired yet (Apple Foundation
/// Models is FARA-77). Everything reports "unavailable" so screens hide the
/// AI controls instead of failing.
public class FarallonesAiModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FarallonesAi")

    Events("onDownloadProgress")

    Function("getConfig") {
      return ["appCheckProvider": "none", "platform": "ios"]
    }

    AsyncFunction("getAvailability") { (_: [String: Any]) -> String in
      return "unavailable"
    }

    AsyncFunction("prepare") { (_: [String: Any]) in
      throw Exception(name: "ERR_ON_DEVICE_UNAVAILABLE", description: "AI is not available on iOS yet")
    }

    AsyncFunction("generate") { (_: [String: Any]) in
      throw Exception(name: "ERR_ON_DEVICE_UNAVAILABLE", description: "AI is not available on iOS yet")
    }

    AsyncFunction("getAppCheckDebugToken") { () -> String? in
      return nil
    }
  }
}

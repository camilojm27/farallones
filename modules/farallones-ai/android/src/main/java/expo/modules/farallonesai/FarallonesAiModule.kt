package expo.modules.farallonesai

import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.util.Log
import android.os.SystemClock
import com.google.android.gms.tasks.Task
import com.google.firebase.Firebase
import com.google.firebase.FirebaseApp
import com.google.firebase.ai.DownloadStatus
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.InferenceMode
import com.google.firebase.ai.InferenceSource
import com.google.firebase.ai.OnDeviceConfig
import com.google.firebase.ai.OnDeviceModelOption
import com.google.firebase.ai.OnDeviceModelStatus
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.GenerativeBackend
import com.google.firebase.ai.type.PublicPreviewAPI
import com.google.firebase.appcheck.appCheck
import com.google.firebase.appcheck.debug.DebugAppCheckProviderFactory
import com.google.firebase.appcheck.playintegrity.PlayIntegrityAppCheckProviderFactory
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import java.io.IOException
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

private const val PROVIDER_META_KEY = "tech.vestigio.farallones.APP_CHECK_PROVIDER"
private const val DEBUG_SECRET_META_KEY = "tech.vestigio.farallones.APP_CHECK_DEBUG_SECRET"

// Where the App Check debug provider keeps its secret (firebase-appcheck-debug
// StorageHelper). Not a public API; checked against 20.1.0.
private const val DEBUG_SECRET_PREFS = "com.google.firebase.appcheck.debug.store.%s"
private const val DEBUG_SECRET_KEY = "com.google.firebase.appcheck.debug.DEBUG_SECRET"

/** What JS asks for. Mode and model names match `lib/ai/types.ts`. */
class GenerateRequest : Record {
  @Field val prompt: String = ""
  @Field val mode: String = "prefer_on_device"
  @Field val cloudModel: String = ""
  @Field val onDeviceModel: String = "stable"
}

class ModelOptions : Record {
  @Field val cloudModel: String = ""
  @Field val onDeviceModel: String = "stable"
}

/**
 * FARA-72 — Firebase AI Logic with hybrid inference, for JavaScript.
 *
 * One function generates text in one of four modes; `source` comes from the
 * SDK's `inferenceSource`, never from a guess. JSON formatting and validation
 * happen in JS, because on-device structured output only works with
 * compile-time @Generable classes.
 *
 * Prompts and responses are never logged here.
 */
@OptIn(PublicPreviewAPI::class)
class FarallonesAiModule : Module() {
  private val models = mutableMapOf<String, GenerativeModel>()
  private var appCheckProvider = "play_integrity"

  override fun definition() = ModuleDefinition {
    Name("FarallonesAi")

    Events("onDownloadProgress")

    OnCreate {
      installAppCheck()
    }

    Function("getConfig") {
      mapOf("appCheckProvider" to appCheckProvider, "platform" to "android")
    }

    AsyncFunction("getAvailability") Coroutine { options: ModelOptions ->
      val model = model("prefer_on_device", options.cloudModel, options.onDeviceModel)
      val extension = model.onDeviceExtension ?: return@Coroutine "unavailable"
      when (extension.checkStatus()) {
        OnDeviceModelStatus.AVAILABLE -> "available"
        OnDeviceModelStatus.DOWNLOADABLE -> "downloadable"
        OnDeviceModelStatus.DOWNLOADING -> "downloading"
        else -> "unavailable"
      }
    }

    AsyncFunction("prepare") Coroutine { options: ModelOptions ->
      val model = model("prefer_on_device", options.cloudModel, options.onDeviceModel)
      val extension = model.onDeviceExtension
        ?: throw AiException("ERR_ON_DEVICE_UNAVAILABLE", "This device has no on-device model")
      var total = 0L
      var failure: Throwable? = null
      extension.download().collect { status ->
        when (status) {
          is DownloadStatus.DownloadStarted -> {
            total = status.bytesToDownload
            sendEvent("onDownloadProgress", mapOf("state" to "started", "bytesDownloaded" to 0L, "bytesTotal" to total))
          }
          is DownloadStatus.DownloadInProgress -> {
            sendEvent("onDownloadProgress", mapOf("state" to "downloading", "bytesDownloaded" to status.totalBytesDownloaded, "bytesTotal" to total))
          }
          is DownloadStatus.DownloadCompleted -> {
            sendEvent("onDownloadProgress", mapOf("state" to "completed", "bytesDownloaded" to total, "bytesTotal" to total))
          }
          is DownloadStatus.DownloadFailed -> {
            failure = status.exception
            sendEvent("onDownloadProgress", mapOf("state" to "failed", "bytesDownloaded" to 0L, "bytesTotal" to total))
          }
          else -> Unit
        }
      }
      failure?.let { throw classify(it, "prefer_on_device") }
      true
    }

    AsyncFunction("generate") Coroutine { request: GenerateRequest ->
      if (request.prompt.isBlank()) {
        throw AiException("ERR_INVALID_REQUEST", "Empty prompt")
      }
      val model = model(request.mode, request.cloudModel, request.onDeviceModel)
      val started = SystemClock.elapsedRealtime()
      val response = try {
        model.generateContent(request.prompt)
      } catch (error: Throwable) {
        throw classify(error, request.mode)
      }
      val elapsed = SystemClock.elapsedRealtime() - started
      mapOf(
        "text" to (response.text ?: ""),
        "source" to when (response.inferenceSource) {
          InferenceSource.ON_DEVICE -> "on_device"
          else -> "cloud"
        },
        "ms" to elapsed,
      )
    }

    // The debug provider logs its secret once; the diagnostics screen shows
    // it so it can be registered in the console. Only the app's own log.
    AsyncFunction("getAppCheckDebugToken") Coroutine { ->
      if (appCheckProvider != "debug") {
        return@Coroutine null
      }
      runCatching { Firebase.appCheck.getAppCheckToken(false).awaitResult() }
      withContext(Dispatchers.IO) { readStoredDebugSecret() ?: readDebugSecretFromLog() }
    }
  }

  private fun installAppCheck() {
    val context = appContext.reactContext?.applicationContext ?: return
    val metaData = runCatching {
      context.packageManager.getApplicationInfo(context.packageName, PackageManager.GET_META_DATA).metaData
    }.getOrNull()
    appCheckProvider = metaData?.getString(PROVIDER_META_KEY) ?: "play_integrity"

    if (appCheckProvider == "debug") {
      metaData?.getString(DEBUG_SECRET_META_KEY)?.let { presetDebugSecret(context, it) }
    }

    val factory = if (appCheckProvider == "debug") {
      DebugAppCheckProviderFactory.getInstance()
    } else {
      PlayIntegrityAppCheckProviderFactory.getInstance()
    }
    Firebase.appCheck.installAppCheckProviderFactory(factory)
  }

  /**
   * The judges' APK ships one debug secret, registered once in the console,
   * so the cloud works on any judge's phone without registering each one.
   * The debug provider only generates a random secret when none is stored,
   * so writing it first is enough. Written on every start, so a rebuilt APK
   * with a rotated secret takes over.
   */
  private fun presetDebugSecret(context: android.content.Context, secret: String) {
    if (secret.isBlank()) return
    val persistenceKey = runCatching { FirebaseApp.getInstance().persistenceKey }.getOrNull() ?: return
    context.getSharedPreferences(DEBUG_SECRET_PREFS.format(persistenceKey), android.content.Context.MODE_PRIVATE)
      .edit()
      .putString(DEBUG_SECRET_KEY, secret)
      .commit()
  }

  private fun model(mode: String, cloudModel: String, onDeviceModel: String): GenerativeModel {
    if (cloudModel.isBlank()) {
      throw AiException("ERR_INVALID_REQUEST", "A cloud model name is required")
    }
    val key = "$mode|$cloudModel|$onDeviceModel"
    return synchronized(models) {
      models.getOrPut(key) {
        Firebase.ai(backend = GenerativeBackend.googleAI())
          .generativeModel(
            modelName = cloudModel,
            onDeviceConfig = OnDeviceConfig(
              mode = inferenceMode(mode),
              modelOption = if (onDeviceModel == "preview") OnDeviceModelOption.PREVIEW else OnDeviceModelOption.STABLE,
            ),
          )
      }
    }
  }

  private fun inferenceMode(mode: String): InferenceMode = when (mode) {
    "only_on_device" -> InferenceMode.ONLY_ON_DEVICE
    "prefer_on_device" -> InferenceMode.PREFER_ON_DEVICE
    "prefer_in_cloud" -> InferenceMode.PREFER_IN_CLOUD
    "only_in_cloud" -> InferenceMode.ONLY_IN_CLOUD
    else -> throw AiException("ERR_INVALID_REQUEST", "Unknown mode: $mode")
  }

  /** Maps SDK failures to the typed codes JS understands. Messages never carry the prompt. */
  private fun classify(error: Throwable, mode: String): CodedException {
    if (error is CodedException) return error
    val chain = generateSequence(error) { it.cause }.toList()
    val text = chain.joinToString(" | ") { "${it.javaClass.name}: ${it.message.orEmpty().take(300)}" }
    val throughAppCheck = chain.any { link -> link.stackTrace.any { it.className.startsWith("com.google.firebase.appcheck") } }
    if (isDebuggable()) {
      // Exception types and server messages only; the prompt never reaches the log.
      Log.w("FarallonesAi", "AI request failed ($mode): $text")
    }
    return when {
      chain.any { it.javaClass.simpleName == "ServiceDisabledException" } ->
        AiException("ERR_SERVICE_DISABLED", "Firebase AI Logic is not enabled for this project", error)
      throughAppCheck ||
        text.contains("App Check", ignoreCase = true) ||
        text.contains("PERMISSION_DENIED") ||
        text.contains("code: 403") ||
        text.contains("Permission denied", ignoreCase = true) ->
        AiException("ERR_APP_CHECK", "Firebase rejected the request (App Check or project permissions)", error)
      text.contains("BUSY") || text.contains("QUOTA_EXCEEDED") || text.contains("high demand", ignoreCase = true) || text.contains("RESOURCE_EXHAUSTED") ->
        AiException("ERR_BUSY", "The model is busy; try again", error)
      chain.any { it.javaClass.simpleName == "FirebaseAIOnDeviceNotAvailableException" } || mode == "only_on_device" ->
        AiException("ERR_ON_DEVICE_UNAVAILABLE", "The on-device model is not available", error)
      chain.any { it is IOException } || text.contains("Unable to resolve host", ignoreCase = true) ->
        AiException("ERR_NETWORK", "No connection to the cloud model", error)
      else -> AiException("ERR_AI", error.javaClass.simpleName, error)
    }
  }

  private fun isDebuggable(): Boolean {
    val info = appContext.reactContext?.applicationInfo ?: return false
    return info.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
  }

  /**
   * The debug provider keeps its secret in the app's own preferences
   * (`com.google.firebase.appcheck.debug.store.<app>` / `DEBUG_SECRET`). Not a
   * public API, so it is only a convenience for the diagnostics screen; the
   * log below is the fallback.
   */
  private fun readStoredDebugSecret(): String? {
    val context = appContext.reactContext?.applicationContext ?: return null
    val prefsDir = java.io.File(context.applicationInfo.dataDir, "shared_prefs")
    val prefix = "com.google.firebase.appcheck.debug.store."
    return prefsDir.listFiles()
      ?.filter { it.name.startsWith(prefix) && it.name.endsWith(".xml") }
      ?.firstNotNullOfOrNull { file ->
        context.getSharedPreferences(file.name.removeSuffix(".xml"), android.content.Context.MODE_PRIVATE)
          .getString("com.google.firebase.appcheck.debug.DEBUG_SECRET", null)
      }
  }

  private fun readDebugSecretFromLog(): String? {
    val process = ProcessBuilder("logcat", "-d", "-s", "FirebaseAppCheck:W", "DebugAppCheckProvider:D")
      .redirectErrorStream(true)
      .start()
    val output = process.inputStream.bufferedReader().use { it.readText() }
    // Older SDKs: "...allow list in the Firebase Console for your project: <secret>".
    // Current: "Register it with: firebase appcheck:debugtokens:create <secret> ...".
    return Regex("""(?:debugtokens:create|exchange debug token \(|for your project:)\s*([0-9a-fA-F]{8}-[0-9a-fA-F-]{27,})""")
      .findAll(output)
      .lastOrNull()
      ?.groupValues
      ?.get(1)
  }
}

class AiException(code: String, message: String, cause: Throwable? = null) : CodedException(code, message, cause)

private suspend fun <T> Task<T>.awaitResult(): T = suspendCancellableCoroutine { continuation ->
  addOnCompleteListener { task ->
    val exception = task.exception
    if (exception != null) {
      continuation.resumeWithException(exception)
    } else {
      continuation.resume(task.result)
    }
  }
}

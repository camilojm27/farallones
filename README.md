# Farallones

**Group outings that keep working where the signal stops.** Farallones is a mobile app for hiking, cycling and riding communities in Colombia: organizers publish outings, people sign up, share rides and hand over the safety data the organizer needs (blood type, allergies, emergency contact). It is built for #BuildHybridAI 2026 with **Firebase AI Logic hybrid inference**: the phone's model when there is one, the cloud when there isn't.

- App (this repo): React Native 0.88, Expo 58, TypeScript, Expo Router. Android, iOS and web (Chrome).
- API: Laravel 13 + PostgreSQL, in [camilojm27/larallones](https://github.com/camilojm27/larallones). A demo instance runs at `https://api.farallones.vestigio.tech`.
- License: [Apache 2.0](LICENSE).

## The problem

Trails in the Farallones de Cali have no signal. That is exactly when an organizer needs to know who made it to the summit, who is allergic to bee stings and who to call for the person who twisted an ankle. Paper lists get wet; cloud AI can't help offline, and medical data shouldn't leave the phone anyway.

## AI features

| Feature | What it does | Inference mode | Why |
|---|---|---|---|
| **Modo Sendero (Trail mode)** | Before leaving, the organizer downloads the outing's roster. On the trail, in airplane mode, they say *"Everyone made it except Mateo and Laura"* and the roll call is marked, or ask *"Who is allergic?"* / *"What's Laura's blood type?"* and get the answer from the roster. Marks sync when the signal is back. | `ONLY_ON_DEVICE` | Works with no signal, and health data never leaves the phone, not even as a fallback. Phones without a local model get the manual list and no AI controls. |
| **Create an outing from one sentence** | *"Hike to Pico de Loro on Sunday, meet at the Pance parking lot at 5:30, 15 spots, bring water"* fills the create-outing form (title, date, time, meeting point, capacity, difficulty, gear). A label says whether the phone or the cloud read it. | `PREFER_ON_DEVICE` | The hybrid showcase: fast and free on capable phones, the cloud everywhere else. |

The model only *extracts*. Code then checks every field against the sentence (a date the sentence doesn't say is dropped, "60 km" is not a capacity, a destination is not a meeting point; in a roll call the side, present or missing, comes from the words, not from the model), so a small on-device model stays reliable. Outputs are JSON validated with zod.

## Where Firebase AI Logic is imported and called

Firebase AI Logic has no React Native SDK, so the app wraps the native SDKs in a local Expo module with one contract (`modules/farallones-ai/types.ts`) on every platform:

| Platform | File | Firebase AI Logic usage |
|---|---|---|
| Android | [`modules/farallones-ai/android/src/main/java/expo/modules/farallonesai/FarallonesAiModule.kt`](modules/farallones-ai/android/src/main/java/expo/modules/farallonesai/FarallonesAiModule.kt) | `Firebase.ai(backend = GenerativeBackend.googleAI()).generativeModel(..., onDeviceConfig = OnDeviceConfig(...))` with `InferenceMode.ONLY_ON_DEVICE / PREFER_ON_DEVICE / PREFER_IN_CLOUD / ONLY_IN_CLOUD`; `model.generateContent(...)`; who answered comes from `InferenceSource`. Model download with progress. Gemini Nano via ML Kit (`firebase-ai-ondevice`). |
| iOS | [`modules/farallones-ai/ios/FarallonesAiModule.swift`](modules/farallones-ai/ios/FarallonesAiModule.swift) | `import FirebaseAILogic`, `FirebaseAI.firebaseAI(backend: .googleAI()).generativeModel(...)` for the cloud; Apple Foundation Models (`SystemLanguageModel`) on the phone. |
| Web (Chrome) | [`modules/farallones-ai/index.web.ts`](modules/farallones-ai/index.web.ts) | `getAI(app, { backend: new GoogleAIBackend() })`, `getGenerativeModel(ai, { mode, ... })` with hybrid params; Gemini Nano in Chrome through the Prompt API, Gemini in the cloud. |

The JavaScript API every screen uses is [`lib/ai/index.ts`](lib/ai/index.ts): `getAvailability()`, `prepare()` (download the local model) and `generate({ prompt, system, mode, schema })` → `{ text, json, source: 'on_device' | 'cloud', ms }`.

The features call it from:

- [`lib/ai/rollCall.ts`](lib/ai/rollCall.ts) and [`lib/ai/safetyQuery.ts`](lib/ai/safetyQuery.ts), used by [`components/trail/RollCallBox.tsx`](components/trail/RollCallBox.tsx) and [`components/trail/SafetyBox.tsx`](components/trail/SafetyBox.tsx) (Modo Sendero).
- [`lib/ai/eventDraft.ts`](lib/ai/eventDraft.ts), used by [`components/eventForm/PhraseDraftCard.tsx`](components/eventForm/PhraseDraftCard.tsx) on the create-outing screen.

**AI diagnostics** (Profile → Settings → About → AI diagnostics, in development and judges builds) shows the model status, runs any sentence in any of the four modes, says who answered and how long it took, runs the built-in sentence benchmarks, and shows the App Check debug token.

### App Check

Firebase AI Logic is enforced with App Check:

- Android: Play Integrity in store builds, the debug provider in development and in the judges APK.
- iOS: App Attest in store builds, the debug provider otherwise.
- Web: reCAPTCHA Enterprise when `EXPO_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY` is set, a debug token otherwise.

Prompts and answers are never logged or sent to Sentry.

## Try it

**Judges:** install the APK from the Devpost submission and sign in with the judges account given in the testing instructions. The account is in English and organizes *Sunrise at Pico de Loro*:

1. Open the outing → **Trail mode** → *Download list*. Turn on airplane mode and try *"Everyone made it except Mateo and Grace"* or *"Who is allergic?"*.
2. Open *Farallones Trail Club* → **Create outing** and type a sentence in the box at the top.

Modo Sendero's AI needs a phone with Gemini Nano (for example a recent Pixel or Galaxy). On other phones the manual list still works, and creating an outing falls back to the cloud. On a computer, the web build runs both features with Gemini Nano in Chrome.

## Run it yourself

Requirements: Node 22+, Yarn 4, Android Studio and/or Xcode 26. The AI module is native code, so Expo Go does not work: you need a development build.

```bash
yarn install
cp .env.example .env    # EXPO_PUBLIC_API_URL points at the API (local or the demo instance)
yarn android            # or: yarn ios, yarn web
```

- **Backend:** run [larallones](https://github.com/camilojm27/larallones) locally (see its README), or set `EXPO_PUBLIC_API_URL=https://api.farallones.vestigio.tech/api/v1`.
- **Firebase:** `google-services.json` and `GoogleService-Info.plist` point at this project's Firebase app. With App Check enforced, a new device or browser only gets cloud answers after its debug token (shown in AI diagnostics) is registered in the Firebase console. To use your own project, replace both files and the `EXPO_PUBLIC_FIREBASE_*` values, and enable AI Logic with the Gemini Developer API.
- **Checks:** `yarn lint` runs ESLint, `tsc` and Jest.

## Built during the contest (from November 11, 2026)

- The Firebase AI Logic hybrid module for Android, iOS and web, the `lib/ai` API, typed errors and the AI diagnostics screen with sentence benchmarks (FARA-72, FARA-77).
- **Modo Sendero:** offline trail pack, AI roll call and safety questions on the phone, manual fallback, upload queue for when the signal returns (FARA-73).
- **Create an outing from one sentence**, with difficulty and recommended gear on events (FARA-75).
- App Check on every platform, the web (Chrome) build, and the judges build and demo data in English (FARA-78).
- The "Cartel y sello" redesign in light and dark mode (FARA-70).

The full history is in this repository's commits.

## Pre-existing work (before November 11, 2026)

The app and API existed before the contest, as an MVP for outdoor communities. Already built:

- accounts and profiles;
- communities with roles and join requests;
- outings with sign-up, approval and waitlist;
- ride sharing;
- notifications;
- deep links;
- Spanish/English support.

None of it used AI. It is the base the hybrid features build on: real rosters, real safety data collected at sign-up, and real organizers who go where there's no signal.

Third-party code is used through standard open source packages (Expo, React Native, Firebase SDKs, Laravel and others) under their own licenses.

Pod::Spec.new do |s|
  s.name           = 'FarallonesAi'
  s.version        = '0.1.0'
  s.summary        = 'Farallones on-device and cloud AI (FARA-72, FARA-77)'
  s.description    = 'Firebase AI Logic hybrid inference: Apple Foundation Models on the phone, Gemini in the cloud.'
  s.author         = ''
  s.homepage       = 'https://farallones.vestigio.tech'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # Firebase AI Logic's Foundation Models integration (GeminiLanguageModel)
  # ships only through Swift Package Manager, not CocoaPods. React Native's
  # helper adds the package to the Pods project.
  spm_dependency(s,
    url: 'https://github.com/firebase/firebase-ios-sdk.git',
    requirement: { kind: 'upToNextMajorVersion', minimumVersion: '13.2.0' },
    products: ['FirebaseCore', 'FirebaseAILogic', 'FirebaseAppCheck']
  )

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  # Foundation Models exists from iOS 26; weak so older systems still launch
  # (the module checks availability at runtime).
  s.weak_frameworks = 'FoundationModels'

  s.source_files = "**/*.{h,m,swift}"
end

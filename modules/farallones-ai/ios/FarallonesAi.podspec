Pod::Spec.new do |s|
  s.name           = 'FarallonesAi'
  s.version        = '0.1.0'
  s.summary        = 'Farallones on-device and cloud AI (FARA-72)'
  s.description    = 'Placeholder until FARA-77 adds Apple Foundation Models.'
  s.author         = ''
  s.homepage       = 'https://farallones.vestigio.tech'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,swift}"
end

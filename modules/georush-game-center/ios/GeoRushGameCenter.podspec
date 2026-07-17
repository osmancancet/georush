Pod::Spec.new do |s|
  s.name           = 'GeoRushGameCenter'
  s.version        = '1.0.0'
  s.summary        = 'Minimal Game Center leaderboard bridge for GeoRush.'
  s.description    = 'Authenticate, submit a score, and present the native leaderboard UI.'
  s.license        = 'MIT'
  s.author         = 'Osman Can Cetlenbik'
  s.homepage       = 'https://osmancancetlenbik.com/'
  # Matches SDK 56's minimum; the Podfile resolves to 16.4.
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end

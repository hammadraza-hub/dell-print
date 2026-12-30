Pod::Spec.new do |s|
  s.name = 'ImageOcr'
  s.version = '1.0.0'
  s.summary = 'On-device text recognition for Print Studio'
  s.author = 'Print Studio'
  s.license = { :type => 'Proprietary' }
  s.homepage = 'https://expo.dev'
  s.source = { :path => '.' }
  s.platform = :ios, '16.4'
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'Vision'
  s.source_files = '**/*.swift'
end

Pod::Spec.new do |s|
  s.name = 'PdfImages'
  s.version = '1.0.0'
  s.summary = 'Local PDF page rendering for Print Studio'
  s.author = 'Print Studio'
  s.license = { :type => 'Proprietary' }
  s.homepage = 'https://expo.dev'
  s.source = { :path => '.' }
  s.platform = :ios, '16.4'
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'PDFKit'
  s.source_files = '**/*.swift'
end

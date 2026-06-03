Pod::Spec.new do |s|
  s.name           = 'SatevaWireGuard'
  s.version        = '1.0.0'
  s.summary        = 'In-app WireGuard client for Sateva Mobile'
  s.license        = 'MIT'
  s.author         = 'Sateva'
  s.homepage       = 'https://github.com/Mustafa0u0/sateva'
  s.platform       = :ios, '15.1'
  s.swift_version  = '5.9'
  s.source         = { path: '.' }
  s.source_files   = 'SatevaWireGuardModule.swift'

  s.dependency 'ExpoModulesCore'
end

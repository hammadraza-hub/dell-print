import ExpoModulesCore
import Foundation

public class DeviceLanguagesModule: Module {
  public func definition() -> ModuleDefinition {
    Name("DeviceLanguages")
    Function("preferred") { Locale.preferredLanguages }
  }
}

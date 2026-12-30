package expo.modules.devicelanguages

import android.os.LocaleList
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class DeviceLanguagesModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("DeviceLanguages")
    Function("preferred") {
      val locales = appContext.reactContext?.resources?.configuration?.locales ?: LocaleList.getDefault()
      (0 until locales.size()).map { locales.get(it).toLanguageTag() }
    }
  }
}

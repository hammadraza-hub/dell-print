import { createContext, useContext, useEffect, useState } from 'react'
import { AppState, I18nManager, NativeModules } from 'react-native'
import { requireOptionalNativeModule } from 'expo'
import { resolveLocale } from '../languages'

export const LanguageContext = createContext(null)
export function useTranslation() {
  return useContext(LanguageContext)
}

const device = requireOptionalNativeModule('DeviceLanguages')
function systemLocale() {
  const preferred = device?.preferred() ?? NativeModules.SettingsManager?.settings?.AppleLanguages ?? []
  if (Array.isArray(preferred) && preferred.length) return resolveLocale(preferred)
  return resolveLocale([I18nManager.getConstants().localeIdentifier, Intl.DateTimeFormat().resolvedOptions().locale])
}

export function useLocale(preference) {
  const [system, setSystem] = useState(systemLocale)
  const automatic = !preference || preference === 'system'
  useEffect(() => {
    if (!automatic) return
    setSystem(systemLocale())
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') setSystem(systemLocale())
    })
    return () => listener.remove()
  }, [automatic])
  return automatic ? system : preference
}

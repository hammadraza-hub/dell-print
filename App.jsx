import colors from './colors'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import LaunchScreen from './LaunchScreen'
import LanguageScreen from './LanguageScreen'
import PremiumScreen from './PremiumScreen'
import HomeScreen from './HomeScreen'
import { languageFor, localeKey, readPreference } from './languages'
import { LanguageContext, useLocale, useTranslation } from './localization'
import { translator } from './localization/translator'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context'
import { Alert, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native'
import * as Print from './printHistory'
import { testPage } from './testPage'
import BrandLogo from './BrandLogo'

function Printer() {
  return (
    <View style={styles.printer}><BrandLogo size={146} /></View>
  )
}

const launchCountKey = 'dellPrint.launchCount'

async function countLaunch() {
  const previous = Number(await AsyncStorage.getItem(launchCountKey))
  const count = Number.isSafeInteger(previous) && previous >= 0 ? previous + 1 : 1
  await AsyncStorage.setItem(launchCountKey, String(count))
  return count
}

export default function App() {
  const [launching, setLaunching] = useState(true)
  const startup = useRef(null)
  const [route, setRoute] = useState(null)
  const [selected, setSelected] = useState(null)
  const [draft, setDraft] = useState('system')
  const screen = route && !selected ? 'language' : route
  const locale = useLocale(selected)
  const activeLocale = route ? locale : 'en'
  const t = useMemo(() => translator(activeLocale), [activeLocale])
  const current = languageFor(locale)
  const languageName = selected === 'system' ? t('system') + ' · ' + current.name : current.name
  const finishLaunch = useCallback(() => setLaunching(false), [])

  useEffect(() => {
    let active = true
    // Reuse the same launch if React replays the effect.
    startup.current ??= Promise.all([
      readPreference(AsyncStorage).catch(() => null),
      countLaunch().catch(() => null),
    ])
    startup.current.then(([code, count]) => {
      if (!active) return
      if (code) setSelected(code)
      const showPremium = count === 1 || (count !== null && count % 3 === 0)
      setRoute(showPremium ? 'premium' : 'home')
    })
    return () => { active = false }
  }, [])

  function confirmLanguage() {
    setSelected(draft)
    if (screen === 'settings') setRoute('home')
    AsyncStorage.setItem(localeKey, draft).catch(() => {
      const next = translator(draft === 'system' ? locale : draft)
      Alert.alert(next('language'), next('sessionOnly'))
    })
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <LanguageContext.Provider value={t}>
        <View style={{ flex: 1, direction: t.direction }} pointerEvents={launching ? 'none' : 'auto'}
          accessibilityElementsHidden={launching}
          importantForAccessibility={launching ? 'no-hide-descendants' : 'auto'}>
          {screen === 'language' && (
            <LanguageScreen selected={draft} onSelect={setDraft} onContinue={confirmLanguage} />
          )}
          {(screen === 'premium' || screen === 'plans') && <PremiumScreen visible={!launching} onSkip={() => setRoute('home')} />}
          {['home', 'settings', 'plans'].includes(screen) && (
            <View style={{ flex: 1, display: screen === 'home' || screen === 'settings' ? 'flex' : 'none' }}>
              <HomeScreen
                languageName={languageName}
                onPremium={() => setRoute('plans')}
                onSettings={() => { setDraft(selected); setRoute('settings') }}
                printables={<PrintScreen />}
              />
            </View>
          )}
          {screen === 'settings' && <Modal transparent animationType="slide" statusBarTranslucent
            onRequestClose={() => setRoute('home')}>
            <View style={[styles.sheetOverlay, { direction: t.direction }]}>
              <Pressable style={StyleSheet.absoluteFillObject} accessibilityLabel={t('close')} accessibilityRole="button" onPress={() => setRoute('home')} />
              <View style={styles.languageSheet} accessibilityViewIsModal>
                <LanguageScreen sheet selected={draft} onSelect={setDraft}
                  onContinue={confirmLanguage} onClose={() => setRoute('home')} />
              </View>
            </View>
          </Modal>}
        </View>
        {launching && <LaunchScreen ready={route !== null} onFinish={finishLaunch} />}
      </LanguageContext.Provider>
    </SafeAreaProvider>
  )
}

function PrintScreen() {
  const t = useTranslation()
  const [opening, setOpening] = useState(false)

  async function printTestPage() {
    setOpening(true)
    try {
      await Print.printAsync({ html: testPage(t) }, { key: 'testPage' })
    } catch (error) {
      if (!/cancel|did not complete/i.test(error.message)) {
        Alert.alert(t('printError'), t.error(error))
      }
    } finally {
      setOpening(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.screen} contentInsetAdjustmentBehavior="automatic">
      <StatusBar barStyle={colors.statusBar} />
      <Printer />
      <Text accessibilityRole="header" style={styles.title}>Dell Print</Text>
      <Text style={styles.subtitle}>{t('testHint')}</Text>
      <Pressable
        accessibilityRole="button"
        disabled={opening}
        onPress={printTestPage}
        style={({ pressed }) => [styles.button, (pressed || opening) && styles.pressed]}
      >
        <Text style={styles.label}>{opening ? t('opening') : t('testPrint')}</Text>
      </Pressable>
    </ScrollView>
  )
}

const ink = colors.printables.ink
const styles = StyleSheet.create({
  sheetOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.language.backdrop },
  languageSheet: { height: '85%', borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden', backgroundColor: colors.surface },
  screen: {
    flexGrow: 1, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 24, paddingVertical: 64, backgroundColor: colors.printables.background,
  },
  printer: { width: 146, height: 146, alignItems: 'center', marginBottom: 24 },
  title: { color: ink, fontSize: 44, fontWeight: '800', letterSpacing: -1.5 },
  subtitle: { marginTop: 12, color: colors.printables.subtitle, fontSize: 17, lineHeight: 25, textAlign: 'center', maxWidth: 280 },
  button: { marginTop: 30, paddingVertical: 16, paddingHorizontal: 32, backgroundColor: colors.printables.button, borderRadius: 14 },
  pressed: { opacity: 0.7 },
  label: { color: colors.onAccent, fontSize: 17, fontWeight: '600' },
})


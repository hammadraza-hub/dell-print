import colors from './colors'
import { useCallback, useEffect, useState } from 'react'
import LaunchScreen from './LaunchScreen'
import LanguageScreen from './LanguageScreen'
import PremiumScreen from './PremiumScreen'
import HomeScreen from './HomeScreen'
import { countryFor, messages } from './languages'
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

const preferenceKey = 'dellPrint.country'

export default function App() {
  const [launching, setLaunching] = useState(true)
  const [screen, setScreen] = useState('language')
  const [selected, setSelected] = useState(null)
  const [draftCountry, setDraftCountry] = useState('US')
  const country = countryFor(selected)
  const finishLaunch = useCallback(() => setLaunching(false), [])

  useEffect(() => {
    AsyncStorage.getItem(preferenceKey)
      .then(code => setSelected(current => current ?? countryFor(code).code))
      .catch(() => setSelected(current => current ?? 'US'))
  }, [])

  function confirmLanguage() {
    const code = screen === 'settings' ? draftCountry : country.code
    setSelected(code)
    setScreen(screen === 'settings' ? 'home' : 'premium')
    AsyncStorage.setItem(preferenceKey, code).catch(() => {
      Alert.alert('Language preference', 'Your choice will only apply to this session.')
    })
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <View style={{ flex: 1 }} pointerEvents={launching ? 'none' : 'auto'}
        accessibilityElementsHidden={launching}
        importantForAccessibility={launching ? 'no-hide-descendants' : 'auto'}>
        {screen === 'language' && (
          <LanguageScreen selected={country.code} onSelect={setSelected} onContinue={confirmLanguage} />
        )}
        {(screen === 'premium' || screen === 'plans') && <PremiumScreen onSkip={() => setScreen('home')} />}
        {['home', 'settings', 'plans'].includes(screen) && (
          <View style={{ flex: 1, display: screen === 'home' || screen === 'settings' ? 'flex' : 'none' }}>
            <HomeScreen
              countryName={country.name}
              copy={messages[country.language]}
              onPremium={() => setScreen('plans')}
              onSettings={() => { setDraftCountry(country.code); setScreen('settings') }}
              printables={<PrintScreen copy={messages[country.language]} />}
            />
          </View>
        )}
        {screen === 'settings' && <Modal transparent animationType="slide" statusBarTranslucent
          onRequestClose={() => setScreen('home')}>
          <View style={styles.sheetOverlay}>
            <Pressable style={StyleSheet.absoluteFillObject} accessibilityLabel="Dismiss language" accessibilityRole="button" onPress={() => setScreen('home')} />
            <View style={styles.languageSheet} accessibilityViewIsModal>
              <LanguageScreen sheet selected={draftCountry} onSelect={setDraftCountry}
                onContinue={confirmLanguage} onClose={() => setScreen('home')} />
            </View>
          </View>
        </Modal>}
      </View>
      {launching && <LaunchScreen onFinish={finishLaunch} />}
    </SafeAreaProvider>
  )
}

function PrintScreen({ copy }) {
  const [opening, setOpening] = useState(false)

  async function printTestPage() {
    setOpening(true)
    try {
      await Print.printAsync({ html: testPage }, 'Printer test page')
    } catch (error) {
      if (!/cancel|did not complete/i.test(error.message)) {
        Alert.alert(copy.error, error.message)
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
      <Text style={styles.subtitle}>{copy.description}</Text>
      <Pressable
        accessibilityRole="button"
        disabled={opening}
        onPress={printTestPage}
        style={({ pressed }) => [styles.button, (pressed || opening) && styles.pressed]}
      >
        <Text style={styles.label}>{opening ? copy.opening : copy.print}</Text>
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


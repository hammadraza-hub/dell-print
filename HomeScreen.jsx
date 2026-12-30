import { useTranslation } from './localization'
import colors from './colors'
import { useCallback, useEffect, useState } from 'react'
import { Alert, BackHandler, Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import BottomNavBar from './BottomNavBar'
import { LinearGradient } from 'expo-linear-gradient'
import { useFonts } from 'expo-font'
import { NavIcon, ToolIcon } from './HomeIcons'
import FileTools from './FileTools'
import { useSharedFiles } from './sharedFiles'
import ScannerScreen from './ScannerScreen'
import PrintablesScreen from './PrintablesScreen'
import HistoryScreen from './HistoryScreen'
import SettingsScreen from './SettingsScreen'

const tools = [
  { id: 'documents', title: 'documents', detail: 'documentsHint' },
  { id: 'photo', title: 'photo', detail: 'photoHint' },
  { id: 'imagePdf', title: 'imagePdf', detail: 'imagePdfHint' },
  { id: 'pdfImage', title: 'pdfImage', detail: 'pdfImageHint' },
  { id: 'sign', title: 'sign', detail: 'signHint' },
  { id: 'contacts', title: 'contacts', detail: 'contactsHint' },
  { id: 'printables', title: 'printables', detail: 'printablesHint', tab: 'Printables' },
  { id: 'email', title: 'email', detail: 'emailHint' },
  { id: 'web', title: 'web', detail: 'webHint' },
  { id: 'scanner', title: 'docScanner', detail: 'scannerHint', tab: 'Scanner' },
  { id: 'camera', title: 'camera', detail: 'cameraHint' },
  { id: 'text', title: 'text', detail: 'textHint' },
  { id: 'layout', title: 'layout', detail: 'layoutHint' },
  { id: 'split', title: 'split', detail: 'splitHint' },
  { id: 'merge', title: 'merge', detail: 'mergeHint' },
  { id: 'drive', title: 'drive', detail: 'driveHint' },
  { id: 'ocr', title: 'ocr', detail: 'ocrHint' },
  { id: 'delete', title: 'deletePages', detail: 'deleteHint' },
  { id: 'lock', title: 'lock', detail: 'lockHint' },
  { id: 'unlock', title: 'unlock', detail: 'unlockHint' },
]
const toolRows = Array.from({ length: Math.ceil(tools.length / 2) }, (_, i) => tools.slice(2 * i, 2 * i + 2))
const tabs = ['Home', 'Scanner', 'Printables', 'Files', 'Settings']
const currentFiles = { id: 'current', title: 'current' }

function Tile({ tool, onPress, scale, fonts }) {
  const t = useTranslation()
  const short = ['split', 'ocr', 'imagePdf', 'contacts', 'sign', 'text'].includes(tool.id)
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t(tool.title)} accessibilityHint={t(tool.detail)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile, { boxShadow: '0px 6px 13px ' + colors.home.shadow(tool.id) }, pressed && styles.tapped,
      ]}>
      <LinearGradient colors={colors.home.gradients[tool.id]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[styles.gradient, { minHeight: 147.5 * scale, paddingStart: 15 * scale, paddingEnd: 13 * scale }]}>
        <ToolIcon name={tool.id} size={52 * scale} />
        <View style={[styles.arrow, t.mirror]}><NavIcon name="arrow" color={colors.onAccent} size={13} /></View>
        <View>
          <Text style={[styles.title, fonts.bold, { fontSize: 14.5 * scale, lineHeight: 20 * scale }]}>{t(tool.title)}</Text>
          <Text style={[styles.description, fonts.regular, {
            fontSize: 11 * scale, lineHeight: 14 * scale, letterSpacing: (short ? 0.07 : 0.25) * scale,
          }]}>{t(tool.detail)}</Text>
        </View>
      </LinearGradient>
    </Pressable>
  )
}

export default function HomeScreen({ onPremium, onSettings, printables, languageName }) {
  const t = useTranslation()
  const [tab, setTab] = useState('Home')
  const [tool, setTool] = useState(null)
  const [files, setFiles] = useState([])
  const openFiles = useCallback(items => {
    setFiles(previous => [...items, ...previous.filter(old => !items.some(item => item.uri === old.uri))])
    setTab('Files')
    setTool(currentFiles)
  }, [])
  useSharedFiles(openFiles)
  const [scans, setScans] = useState([])
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const scale = Math.max(0.9, Math.min(width / 360, 1.2))
  const [ready] = useFonts({
    PoppinsRegular: require('@expo-google-fonts/poppins/400Regular/Poppins_400Regular.ttf'),
    PoppinsSemi: require('@expo-google-fonts/poppins/600SemiBold/Poppins_600SemiBold.ttf'),
  })
  const fonts = {
    regular: ready && !t.rtl ? { fontFamily: 'PoppinsRegular' } : {},
    bold: ready && !t.rtl ? { fontFamily: 'PoppinsSemi' } : { fontWeight: '600' },
  }
  const home = tab === 'Home' && !tool
  const heading = t(tool?.title ?? (home ? 'printer' : tab.toLowerCase()))

  function go(next) {
    setTool(null)
    setTab(next)
  }

  useEffect(() => {
    if (home) return
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      setTool(null)
      setTab('Home')
      return true
    })
    return () => listener.remove()
  }, [home])

  function help() {
    Alert.alert(t('help'), [
      [t('documents'), t('pickPdf'), t('print')],
      [t('scanner'), t('scanStart')],
      [t('printables'), t('testPage')],
      [t('settings'), t('language')],
    ].map(steps => steps.join(t.rtl ? ' ← ' : ' → ')).join('\n'))
  }

  return (
    <SafeAreaView style={styles.page} edges={['top', 'left', 'right']}>
      <StatusBar barStyle={colors.statusBar} />
      <View style={[styles.frame, tab === 'Scanner' && { backgroundColor: colors.scanner.background }]}>
        <View style={[styles.header, tab === 'Printables' && styles.galleryHeader, (tab === 'Settings' || (tab === 'Files' && !tool)) && styles.hidden]}>
          {tab === 'Printables' && <View style={styles.action} />}
          <Text accessibilityRole="header" style={[styles.heading, fonts.bold, tab === 'Printables' && styles.galleryTitle]}>{heading}</Text>
          {tab !== 'Scanner' && <Pressable accessibilityRole="button" accessibilityLabel={t('premium')} onPress={onPremium} style={styles.action}>
            <NavIcon name="crown" size={22} color={colors.home.crown} />
          </Pressable>}
          {tab !== 'Scanner' && tab !== 'Printables' && <Pressable accessibilityRole="button" accessibilityLabel={t('help')} onPress={help} style={styles.action}>
            <NavIcon name="help" size={23} />
          </Pressable>}
        </View>
        <ScrollView style={[styles.main, !home && styles.hidden]} contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}>
          {toolRows.map(row => (
            <View key={row[0].id} style={styles.row}>
              {row.map(item => (
                <Tile key={item.id} tool={item} scale={scale} fonts={fonts}
                  onPress={() => item.tab ? go(item.tab) : setTool(item)} />
              ))}
            </View>
          ))}
        </ScrollView>
        {!home && (tab === 'Settings' ? <SettingsScreen languageName={languageName} onLanguage={onSettings} onPremium={onPremium} /> : tab === 'Files' && !tool ? <HistoryScreen hasFiles={files.length > 0} onOpenFiles={() => setTool(currentFiles)} /> : tab === 'Printables' ? <PrintablesScreen testPage={printables} /> : tab === 'Scanner' ? <ScannerScreen scans={scans} onScan={scan => setScans(previous => [scan, ...previous])} /> : (
          <FileTools key={tool?.id} tool={tool} files={files} section={tab}
            onUnlock={file => setTool({ ...tools.find(item => item.id === 'unlock'), file })}
            onHome={() => go('Home')} onFiles={openFiles} />
        ))}
      </View>
      <BottomNavBar
        tabs={tabs.map(name => ({ key: name, label: t(name.toLowerCase()) }))}
        activeKey={tab} onTabPress={go} theme={colors.navigation} bottomInset={insets.bottom}
        labelStyle={fonts.regular} activeLabelStyle={fonts.bold}
        renderIcon={({ tab: item, color, size }) => <NavIcon name={item.key} active={false} size={size} color={color} />}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surface },
  frame: { flex: 1, backgroundColor: colors.home.background },
  header: {
    flexDirection: 'row', alignItems: 'center', minHeight: 45,
    paddingLeft: 18, paddingRight: 11, paddingBottom: 4,
  },
  heading: { flex: 1, color: colors.home.heading, fontSize: 26, lineHeight: 35, includeFontPadding: true },
  action: { width: 37, height: 41, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1 },
  hidden: { display: 'none' },
  galleryHeader: { backgroundColor: colors.surface, paddingLeft: 11 },
  galleryTitle: { textAlign: 'center', fontSize: 20 },
  grid: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 14.5, paddingTop: 36.5, paddingBottom: 6, gap: 12.5 },
  row: { flexDirection: 'row', gap: 12.5 },
  tile: { flex: 1, borderRadius: 15 },
  tapped: { opacity: 0.83, transform: [{ scale: 0.985 }] },
  gradient: { position: 'relative', flexGrow: 1, paddingTop: 10, paddingBottom: 11, borderRadius: 15, justifyContent: 'space-between', gap: 8 },
  arrow: {
    position: 'absolute', end: 7.5, top: 7.5, backgroundColor: colors.home.arrowBackground,
    width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
  },
  title: { color: colors.onAccent, includeFontPadding: true, marginBottom: 2 },
  description: { color: colors.home.description, includeFontPadding: true },
})


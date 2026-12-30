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
  { id: 'documents', title: 'Documents', detail: 'Print documents from files' },
  { id: 'photo', title: 'Photo Print', detail: 'Print photos from gallery' },
  { id: 'imagePdf', title: 'Image to PDF', detail: 'Turn photos into a PDF' },
  { id: 'pdfImage', title: 'PDF to Image', detail: 'Save PDF pages as images' },
  { id: 'sign', title: 'Sign', detail: 'Sign a PDF or a photo' },
  { id: 'contacts', title: 'Contacts', detail: 'Choose a phone contact to print' },
  { id: 'printables', title: 'Printables', detail: 'Print gift cards, planners, calendars', tab: 'Printables' },
  { id: 'email', title: 'Email', detail: 'Find and print Gmail attachments' },
  { id: 'web', title: 'Web Print', detail: 'Preview and print an HTTPS page' },
  { id: 'scanner', title: 'Doc Scanner', detail: 'Scan and crop document pages', tab: 'Scanner' },
  { id: 'camera', title: 'Camera', detail: 'Take a photo and print it' },
  { id: 'text', title: 'Smart Text', detail: 'Type text and print it' },
  { id: 'layout', title: 'Page Layout', detail: 'Arrange pages before printing' },
  { id: 'split', title: 'Split PDF', detail: 'Split one PDF into parts' },
  { id: 'merge', title: 'Merge PDF', detail: 'Combine PDFs into one' },
  { id: 'drive', title: 'Drive', detail: 'Open a PDF or photo from Drive' },
  { id: 'ocr', title: 'OCR Image', detail: 'Read text from a photo' },
  { id: 'delete', title: 'Delete Pages', detail: 'Remove pages from a PDF' },
  { id: 'lock', title: 'Lock PDF', detail: 'Save a PDF that asks for a password' },
  { id: 'unlock', title: 'Unlock PDF', detail: 'Remove a password you know' },
]
const toolRows = Array.from({ length: Math.ceil(tools.length / 2) }, (_, i) => tools.slice(2 * i, 2 * i + 2))
const tabs = ['Home', 'Scanner', 'Printables', 'Files', 'Settings']
const currentFiles = { id: 'current', title: 'Current files' }

function Tile({ tool, onPress, scale, fonts }) {
  const short = ['split', 'ocr', 'imagePdf', 'contacts', 'sign', 'text'].includes(tool.id)
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={tool.title} accessibilityHint={tool.detail}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile, { boxShadow: '0px 6px 13px ' + colors.home.shadow(tool.id) }, pressed && styles.tapped,
      ]}>
      <LinearGradient colors={colors.home.gradients[tool.id]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[styles.gradient, { minHeight: 147.5 * scale, paddingLeft: 15 * scale, paddingRight: 13 * scale }]}>
        <ToolIcon name={tool.id} size={52 * scale} />
        <View style={styles.arrow}><NavIcon name="arrow" color={colors.onAccent} size={13} /></View>
        <View>
          <Text style={[styles.title, fonts.bold, { fontSize: 14.5 * scale, lineHeight: 20 * scale }]}>{tool.title}</Text>
          <Text style={[styles.description, fonts.regular, {
            fontSize: 11 * scale, lineHeight: 14 * scale, letterSpacing: (short ? 0.07 : 0.25) * scale,
          }]}>{tool.detail}</Text>
        </View>
      </LinearGradient>
    </Pressable>
  )
}

export default function HomeScreen({ onPremium, onSettings, copy, printables, countryName }) {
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
    regular: ready ? { fontFamily: 'PoppinsRegular' } : {},
    bold: ready ? { fontFamily: 'PoppinsSemi' } : { fontWeight: '600' },
  }
  const home = tab === 'Home' && !tool
  const heading = tool?.title ?? (home ? 'Printer' : tab)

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
    Alert.alert('Printer help', 'Use Drive or Files to open a PDF or photo. Choose Scanner to take a picture, or Printables to print a test page. Tap Settings to change the language.')
  }

  return (
    <SafeAreaView style={styles.page} edges={['top', 'left', 'right']}>
      <StatusBar barStyle={colors.statusBar} />
      <View style={[styles.frame, tab === 'Scanner' && { backgroundColor: colors.scanner.background }]}>
        <View style={[styles.header, tab === 'Printables' && styles.galleryHeader, (tab === 'Settings' || (tab === 'Files' && !tool)) && styles.hidden]}>
          {tab === 'Printables' && <View style={styles.action} />}
          <Text accessibilityRole="header" style={[styles.heading, fonts.bold, tab === 'Printables' && styles.galleryTitle]}>{heading}</Text>
          {tab !== 'Scanner' && <Pressable accessibilityRole="button" accessibilityLabel="Premium" onPress={onPremium} style={styles.action}>
            <NavIcon name="crown" size={22} color={colors.home.crown} />
          </Pressable>}
          {tab !== 'Scanner' && tab !== 'Printables' && <Pressable accessibilityRole="button" accessibilityLabel="Help" onPress={help} style={styles.action}>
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
        {!home && (tab === 'Settings' ? <SettingsScreen countryName={countryName} onLanguage={onSettings} onPremium={onPremium} /> : tab === 'Files' && !tool ? <HistoryScreen hasFiles={files.length > 0} onOpenFiles={() => setTool(currentFiles)} /> : tab === 'Printables' ? <PrintablesScreen testPage={printables} /> : tab === 'Scanner' ? <ScannerScreen scans={scans} onScan={scan => setScans(previous => [scan, ...previous])} /> : (
          <FileTools key={heading} tool={tool} files={files} section={tab}
            onUnlock={file => setTool({ ...tools.find(item => item.id === 'unlock'), file })}
            onHome={() => go('Home')} onFiles={openFiles} />
        ))}
      </View>
      <BottomNavBar
        tabs={tabs.map(name => ({ key: name, label: name === 'Settings' ? copy.settings : name }))}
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
  heading: { flex: 1, color: colors.home.heading, fontSize: 26, lineHeight: 35, includeFontPadding: false },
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
    position: 'absolute', right: 7.5, top: 7.5, backgroundColor: colors.home.arrowBackground,
    width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
  },
  title: { color: colors.onAccent, includeFontPadding: false, marginBottom: 2 },
  description: { color: colors.home.description, includeFontPadding: false },
})


import { useTranslation } from './localization'
import { useRef, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { CameraView } from 'expo-camera'
import * as Print from './printHistory'
import { File, Paths } from 'expo-file-system'
import colors from './colors'
import { photosToPdf } from './pdfPages'
import ScannerIcon from './ScannerIcons'
import ScanCamera, { scanKeys } from './ScanCamera'

export default function ScannerScreen({ scans, onScan }) {
  const t = useTranslation()
  const [busy, setBusy] = useState(false)
  const working = useRef(false)
  const [cameraMode, setCameraMode] = useState(null)

  async function run(task) {
    if (working.current) return
    working.current = true
    setBusy(true)
    try {
      await task()
    } catch (error) {
      if (!/cancel|did not complete/i.test(error.message)) {
        Alert.alert(t('scanner'), t.error(error))
      }
    } finally {
      working.current = false
      setBusy(false)
    }
  }

  async function scanDocument() {
    if (!CameraView.isDocumentScannerAvailable) return setCameraMode('Document')
    let result
    try {
      result = await CameraView.scanDocumentAsync({ requestPdf: true, quality: 0.95 })
    } catch {
      Alert.alert(t('autoFail'), t('manualCamera'), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('manualCamera'), onPress: () => setCameraMode('Document') },
      ])
      return
    }
    if (!result?.pages.length) return
    const { pages, pdfUri } = result
    if (!pdfUri) throw new Error('The scanner could not save the PDF. Please scan again.')
    const scan = { photo: pages[0], uri: pdfUri, mode: 'Document', created: Date.now(), count: pages.length }
    onScan(scan)
    await Print.printAsync({ uri: pdfUri }, { key: scanKeys[scan.mode] })
  }

  async function gallery() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.9 })
    if (!result.canceled) await savePhoto(result.assets[0], 'Document')
  }

  async function savePhoto(selected, mode) {
    const bytes = await photosToPdf([selected])
    const file = new File(Paths.cache, 'Scan-' + Date.now() + '.pdf')
    file.create()
    await file.write(bytes)
    onScan({ photo: selected.uri, uri: file.uri, mode, created: Date.now() })
    setCameraMode(null)
    // Android owns the destination, paper, orientation, copies and page controls.
    await Print.printAsync({ uri: file.uri }, { key: scanKeys[mode] })
  }

  function Tile({ name, large, action }) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={t(scanKeys[name])} disabled={busy} onPress={() => run(action)}
        style={({ pressed }) => [styles.tile, large && styles.largeTile, (pressed || busy) && styles.dim]}>
        <ScannerIcon name={name} size={large ? 27 : 24} />
        <Text style={styles.tileLabel}>{t(scanKeys[name])}</Text>
      </Pressable>
    )
  }

  return (
    <View style={styles.screen}>
      {cameraMode && <ScanCamera initialMode={cameraMode} onClose={() => setCameraMode(null)} onPhoto={savePhoto} />}
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.section}>{t('scan')}</Text>
        <View style={styles.row}>
          <Tile name="Document" large action={scanDocument} />
          <Tile name="Gallery" large action={gallery} />
        </View>
        {CameraView.isDocumentScannerAvailable && (
          <View style={styles.modeRow}>
            <Text style={styles.caption}>{t('document')} · {t('autoCrop')}</Text>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => setCameraMode('Document')}>
              <Text style={styles.manual}>{t('manualCamera')}</Text>
            </Pressable>
          </View>
        )}
        <Text style={styles.section}>{t('tools')}</Text>
        <View style={styles.toolsRow}>
          {['ID Card', 'Passport', 'Book', 'QR Code'].map(name => (
            <Tile key={name} name={name} action={() => setCameraMode(name)} />
          ))}
        </View>
        <Text style={styles.section}>{t('recent')}</Text>
        {scans.length ? scans.map(scan => (
          <Pressable key={scan.uri} accessibilityRole="button" accessibilityLabel={t('print') + ' · ' + t(scanKeys[scan.mode])}
            disabled={busy} onPress={() => run(() => Print.printAsync({ uri: scan.uri }, { key: scanKeys[scan.mode] }))} style={styles.recent}>
            <Image source={{ uri: scan.photo }} style={styles.thumbnail} resizeMode="contain" />
            <View style={styles.recentText}>
              <Text style={styles.tileLabel}>{t(scanKeys[scan.mode])}</Text>
              <Text style={styles.caption}>{t.date(scan.created)} · {t('pages')} {t.number(scan.count || 1)}</Text>
            </View>
          </Pressable>
        )) : (
          <View style={styles.empty}>
            <View style={styles.circle}><ScannerIcon name="scan" size={34} /></View>
            <Text style={styles.emptyTitle}>{t('noScans')}</Text>
            <Text style={styles.caption}>{t('scanStart')}</Text>
          </View>
        )}
        {busy && <Text accessibilityLiveRegion="polite" style={styles.caption}>{t('opening')}</Text>}
      </ScrollView>
      <Pressable accessibilityRole="button" accessibilityLabel={t('docScanner')} disabled={busy}
        onPress={() => run(scanDocument)}
        style={({ pressed }) => [styles.fab, (pressed || busy) && styles.dim]}>
        <ScannerIcon name="scan" color={colors.onAccent} size={27} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.scanner.background },
  section: { color: colors.scanner.text, fontSize: 15, fontWeight: '600', letterSpacing: 0.4, marginTop: 19, marginBottom: 13 },
  row: { flexDirection: 'row', gap: 12 },
  modeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  manual: { paddingVertical: 12, color: colors.scanner.action, fontSize: 14, fontWeight: '600' },
  toolsRow: { flexDirection: 'row', gap: 9, marginBottom: 2 },
  tile: { flex: 1, minHeight: 77, borderRadius: 13, justifyContent: 'center', alignItems: 'center', gap: 8,
    backgroundColor: colors.scanner.tile, boxShadow: '0px 5px 15px ' + colors.scanner.shadow,
    borderWidth: 1, borderColor: colors.surface },
  largeTile: { minHeight: 88 },
  tileLabel: { color: colors.scanner.text, fontSize: 12.5, fontWeight: '500', textAlign: 'center' },
  empty: { alignItems: 'center', paddingTop: 29, gap: 9 },
  circle: { backgroundColor: colors.surface, width: 85, height: 85, borderRadius: 43, alignItems: 'center', justifyContent: 'center', marginBottom: 9 },
  emptyTitle: { color: colors.scanner.text, fontSize: 18, fontWeight: '600' },
  caption: { color: colors.scanner.muted, fontSize: 12, lineHeight: 19, textAlign: 'center' },
  fab: { position: 'absolute', bottom: 20, right: 15, width: 54, height: 54, borderRadius: 17,
    backgroundColor: colors.scanner.action, alignItems: 'center', justifyContent: 'center',
    boxShadow: '0px 3px 6px ' + colors.scanner.shadow },
  recent: { flexDirection: 'row', padding: 12, marginTop: 10, gap: 12, backgroundColor: colors.surface, borderRadius: 14 },
  thumbnail: { width: 48, height: 65 },
  recentText: { flex: 1, justifyContent: 'center', alignItems: 'flex-start', gap: 6 },
  content: { paddingHorizontal: 18, paddingBottom: 94, width: '100%', maxWidth: 600, alignSelf: 'center' },
  dim: { opacity: 0.65 },
})




import { useRef, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import * as Print from './printHistory'
import { File, Paths } from 'expo-file-system'
import colors from './colors'
import { photosToPdf } from './pdfPages'
import ScannerIcon from './ScannerIcons'
import ScanCamera from './ScanCamera'

export default function ScannerScreen({ scans, onScan }) {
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
        Alert.alert('Scanner', error.message || 'Could not open the document.')
      }
    } finally {
      working.current = false
      setBusy(false)
    }
  }

  async function selectPhoto(camera, mode = 'Document') {
    if (camera) { setCameraMode(mode); return }
    const options = { mediaTypes: ['images'], base64: true, quality: 0.9 }
    const result = camera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options)
    if (result.canceled) return
    const selected = result.assets[0]
    await savePhoto(selected, mode)
  }

  async function savePhoto(selected, mode) {
    const bytes = await photosToPdf([selected])
    const file = new File(Paths.cache, 'Scan-' + Date.now() + '.pdf')
    file.create()
    file.write(bytes)
    onScan({ photo: selected.uri, uri: file.uri, name: mode + ' scan', created: Date.now() })
    setCameraMode(null)
    // Android owns the destination, paper, orientation, copies and page controls.
    await Print.printAsync({ uri: file.uri }, mode + ' scan')
  }

  function Tile({ name, large, action }) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={name} disabled={busy} onPress={() => run(action)}
        style={({ pressed }) => [styles.tile, large && styles.largeTile, (pressed || busy) && styles.dim]}>
        <ScannerIcon name={name} size={large ? 27 : 24} />
        <Text style={styles.tileLabel}>{name}</Text>
      </Pressable>
    )
  }

  return (
    <View style={styles.screen}>
      {cameraMode && <ScanCamera initialMode={cameraMode} onClose={() => setCameraMode(null)} onPhoto={savePhoto} />}
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.section}>Scan</Text>
        <View style={styles.row}>
          <Tile name="Document" large action={() => selectPhoto(true)} />
          <Tile name="Gallery" large action={() => selectPhoto(false)} />
        </View>
        <Text style={styles.section}>Tools</Text>
        <View style={styles.toolsRow}>
          {['ID Card', 'Passport', 'Book', 'QR Code'].map(name => (
            <Tile key={name} name={name} action={() => selectPhoto(true, name)} />
          ))}
        </View>
        <Text style={styles.section}>Recent scans</Text>
        {scans.length ? scans.map(scan => (
          <Pressable key={scan.uri} accessibilityRole="button" accessibilityLabel={'Print ' + scan.name}
            disabled={busy} onPress={() => run(() => Print.printAsync({ uri: scan.uri }, scan.name))} style={styles.recent}>
            <Image source={{ uri: scan.photo }} style={styles.thumbnail} resizeMode="contain" />
            <View style={styles.recentText}>
              <Text style={styles.tileLabel}>{scan.name}</Text>
              <Text style={styles.caption}>{new Date(scan.created).toLocaleDateString()} · 1 page</Text>
            </View>
          </Pressable>
        )) : (
          <View style={styles.empty}>
            <View style={styles.circle}><ScannerIcon name="scan" size={34} /></View>
            <Text style={styles.emptyTitle}>No scans yet</Text>
            <Text style={styles.caption}>Tap the blue button to scan your first page</Text>
          </View>
        )}
        {busy && <Text accessibilityLiveRegion="polite" style={styles.caption}>Opening…</Text>}
      </ScrollView>
      <Pressable accessibilityRole="button" accessibilityLabel="Scan document" disabled={busy}
        onPress={() => run(() => selectPhoto(true))}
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




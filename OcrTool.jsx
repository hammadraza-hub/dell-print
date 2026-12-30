import { useEffect, useRef, useState } from 'react'
import { Alert, Image, Platform, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native'
import { requireOptionalNativeModule } from 'expo'
import * as ImagePicker from 'expo-image-picker'
import { Directory, File, Paths } from 'expo-file-system'
import { preparePhoto, removeTemporary } from './imageFiles'
import colors from './colors'

const ocr = requireOptionalNativeModule('ImageOcr')
const scripts = { latin: 'English / Latin', devanagari: 'हिन्दी', japanese: '日本語' }

async function saveText(text) {
  const folder = await Directory.pickDirectoryAsync()
  const file = new File(Paths.cache, 'OCR-' + Date.now() + '.txt')
  file.create()
  try {
    await file.write(text)
    await file.copy(folder)
    Alert.alert('Saved', file.name + ' saved to the selected folder.')
  } finally {
    removeTemporary(file.uri)
  }
}

async function copyText(text) {
  const Clipboard = require('expo-clipboard')
  await Clipboard.setStringAsync(text, { ios: { localOnly: true }, android: { isSensitive: true } })
  Alert.alert('Copied', 'Text copied to the clipboard.')
}

export default function OcrTool({ Action, busy, run, onPrint, setProgress }) {
  const [script, setScript] = useState('latin')
  const [scan, setScan] = useState(null)
  const [text, setText] = useState('')
  const closed = useRef(false)
  const disabled = busy || !text.trim()

  useEffect(() => {
    closed.current = false
    return () => { closed.current = true }
  }, [])
  useEffect(() => () => {
    if (scan) removeTemporary(scan.uri)
  }, [scan?.uri])

  async function recognize(uri) {
    setProgress('Reading text…')
    let result
    try {
      result = (await ocr.recognize(uri, script)).trim()
    } catch {
      if (closed.current) return
      throw new Error('Could not read this image. Try a clear photo with the text upright.')
    }
    if (closed.current) return
    setScan({ uri, script, original: result })
    setText(result)
  }

  async function pick(camera) {
    if (camera) {
      const permission = await ImagePicker.requestCameraPermissionsAsync()
      if (!permission.granted) throw new Error('Allow camera access or choose a photo from your library.')
      if (closed.current) return
    }
    const options = { mediaTypes: ['images'], quality: 1 }
    const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options)
    if (result.canceled || closed.current) return
    setProgress('Preparing image…')
    const photo = await preparePhoto(result.assets[0])
    try {
      if (!closed.current) await recognize(photo.uri)
    } catch (error) {
      removeTemporary(photo.uri)
      throw error
    }
    if (closed.current) removeTemporary(photo.uri)
  }

  if (!ocr) {
    return <Text style={styles.body}>OCR Image needs a native app build with text recognition. It is unavailable in Expo Go.</Text>
  }

  return (
    <>
      <Text style={styles.body}>Read printed text from a photo on this device. For best results, keep the text upright and in focus.</Text>
      {Platform.OS === 'android' && (
        <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Text script">
          {Object.entries(scripts).map(([key, label]) => (
            <Pressable key={key} disabled={busy} onPress={() => setScript(key)}
              accessibilityRole="radio" accessibilityState={{ checked: key === script, disabled: busy }}
              style={[styles.option, key === script && styles.selected]}>
              <Text style={[styles.optionText, key === script && styles.selectedText]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.row}>
        <Action label="Choose photo" disabled={busy} onPress={() => run(() => pick(false))} />
        <Action label="Take photo" secondary disabled={busy} onPress={() => run(() => pick(true))} />
      </View>
      {scan && (
        <>
          <Image source={{ uri: scan.uri }} accessibilityLabel="Selected image" style={styles.preview}
            resizeMode="contain" resizeMethod="resize" />
          {scan.script !== script && (
            <Action label={'Read again · ' + scripts[script]} disabled={busy} onPress={() => run(() => recognize(scan.uri))} />
          )}
          {scan.original ? (
            <>
              <Text style={styles.title}>Recognized text</Text>
              <TextInput accessibilityLabel="Recognized text" multiline editable={!busy} autoCorrect={false}
                style={styles.editor} value={text} onChangeText={setText} />
              <View style={styles.row}>
                <Action label="Copy" disabled={disabled} onPress={() => run(() => copyText(text))} />
                <Action label="Share" secondary disabled={disabled} onPress={() => run(() => Share.share({ message: text }))} />
                <Action label="Print" secondary disabled={disabled} onPress={() => run(() => onPrint(text))} />
              </View>
              <Action label="Save as .txt" secondary disabled={disabled} onPress={() => run(() => saveText(text))} />
            </>
          ) : (
            <Text accessibilityLiveRegion="polite" style={styles.body}>No text found. Try a closer photo with better lighting.</Text>
          )}
        </>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  body: { fontSize: 15, lineHeight: 22, color: colors.files.body },
  title: { fontSize: 16, fontWeight: '600', color: colors.files.title },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  option: { borderWidth: 1, borderColor: colors.files.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 10 },
  selected: { borderColor: colors.files.action, backgroundColor: colors.files.secondaryBackground },
  optionText: { fontSize: 14, color: colors.files.body },
  selectedText: { color: colors.files.secondaryLabel, fontWeight: '600' },
  preview: { width: '100%', height: 180, backgroundColor: colors.files.secondaryBackground },
  editor: { minHeight: 160, maxHeight: 320, textAlignVertical: 'top', fontSize: 16, lineHeight: 23,
    borderWidth: 1, borderColor: colors.files.border, borderRadius: 12, padding: 12, color: colors.files.input },
})

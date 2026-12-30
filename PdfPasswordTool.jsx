import { useEffect, useRef, useState } from 'react'
import { Platform, StyleSheet, Text, TextInput } from 'react-native'
import { requireOptionalNativeModule } from 'expo'
import * as DocumentPicker from 'expo-document-picker'
import { removeTemporary } from './imageFiles'
import colors from './colors'

const pdf = requireOptionalNativeModule('PdfImages')
const errors = {
  alreadyLocked: 'This PDF is already protected. Use Unlock PDF first.',
  alreadyOpen: 'This PDF already opens without a password.',
  wrongPassword: 'Incorrect PDF password. Please try again.',
  ownerRequired: 'This PDF has restrictions. Enter the owner password.',
  invalidPassword: 'Choose a different password. Try a shorter passphrase.',
  invalidPdf: 'Choose a readable PDF with at least one page.',
  writeFailed: 'Could not verify the new PDF. Try a different file or check available storage.',
}

export default function PdfPasswordTool({ lock, initialFile, Action, busy, run, onFiles, setProgress }) {
  const [file, setFile] = useState(initialFile)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const closed = useRef(false)
  const picked = useRef(null)
  const writing = useRef(false)

  // Remove only the temporary duplicate created by the picker. Files opened
  // from Current files belong to that list and must remain available there.
  function clearPickerCopy() {
    if (picked.current) removeTemporary(picked.current)
    picked.current = null
  }

  useEffect(() => {
    closed.current = false
    return () => {
      closed.current = true
      if (!writing.current) clearPickerCopy()
    }
  }, [])

  if (!pdf?.passwordCopy) {
    return <Text style={s.body}>PDF passwords require the latest native app build. This tool is unavailable in Expo Go.</Text>
  }

  async function choose() {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf', multiple: false, copyToCacheDirectory: true,
    })
    if (result.canceled) return
    const next = result.assets[0]
    if (closed.current) return removeTemporary(next.uri)
    clearPickerCopy()
    picked.current = next.uri
    setFile(next)
    setPassword('')
    setRepeat('')
  }

  async function create() {
    if (writing.current) return
    if (!password || (lock && !password.trim())) throw new Error('Enter a password.')
    if (lock && password !== repeat) throw new Error('The passwords do not match.')
    if (lock && Platform.OS === 'ios' && !/^[ -~]{1,32}$/.test(password)) {
      throw new Error('Use up to 32 English letters, digits, spaces or standard symbols on iOS.')
    }
    if (lock && Platform.OS === 'android' && new TextEncoder().encode(password).length > 127) {
      throw new Error('Choose a shorter password. The limit is 127 UTF-8 bytes.')
    }
    writing.current = true
    setProgress(lock ? 'Locking PDF…' : 'Unlocking PDF…')
    try {
      let uri
      try {
        uri = await pdf.passwordCopy(file.uri, password, lock)
      } catch {
        throw new Error('Could not process this PDF. Check the file and available storage.')
      }
      if (!uri?.startsWith('file://')) throw new Error(errors[uri] || errors.writeFailed)
      if (closed.current) return removeTemporary(uri)
      setPassword('')
      setRepeat('')
      onFiles([{ name: uri.split('/').pop(), uri, mimeType: 'application/pdf', passwordCopy: true, locked: lock }])
    } finally {
      writing.current = false
      if (closed.current) clearPickerCopy()
    }
  }

  const input = {
    style: s.input, secureTextEntry: true, editable: !busy, autoCorrect: false,
    autoCapitalize: 'none', autoComplete: 'off', importantForAutofill: 'no',
    placeholderTextColor: colors.files.placeholder,
  }
  const label = lock ? 'New password' : 'PDF password'
  return (
    <>
      <Text style={s.body}>{lock
        ? 'Set a password to open the new PDF. Keep it somewhere safe. The original stays unchanged.'
        : 'Enter the current password to create a copy anyone can open. The original stays locked.'}</Text>
      <Action label={file ? 'Choose another PDF' : 'Choose PDF'} disabled={busy} onPress={() => run(choose)} />
      {file && <>
        <Text style={s.name}>{file.name}</Text>
        {lock && Platform.OS === 'ios' && <Text style={s.body}>Use up to 32 English letters, digits, spaces or standard symbols.</Text>}
        <TextInput {...input} accessibilityLabel={label} placeholder={label} value={password} onChangeText={setPassword} />
        {lock && <TextInput {...input} accessibilityLabel="Confirm password" placeholder="Confirm password"
          value={repeat} onChangeText={setRepeat} />}
        <Action label={lock ? 'Lock PDF' : 'Unlock PDF'} disabled={busy || !password || (lock && !repeat)}
          onPress={() => run(create)} />
      </>}
    </>
  )
}

const s = StyleSheet.create({
  body: { color: colors.files.body, fontSize: 15, lineHeight: 22 },
  name: { color: colors.files.title, fontSize: 16, fontWeight: '600' },
  input: { fontSize: 16, padding: 13, borderWidth: 1, borderRadius: 12, borderColor: colors.files.border, color: colors.files.input },
})

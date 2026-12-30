import { localizedError } from './localization/errors'
import { useTranslation } from './localization'
import { useEffect, useRef, useState } from 'react'
import { Platform, StyleSheet, Text, TextInput } from 'react-native'
import { requireOptionalNativeModule } from 'expo'
import * as DocumentPicker from 'expo-document-picker'
import { removeTemporary } from './imageFiles'
import colors from './colors'

const pdf = requireOptionalNativeModule('PdfImages')
const errors = {
  alreadyLocked: 'locked', alreadyOpen: 'unlocked', wrongPassword: 'wrongPassword',
  ownerRequired: 'owner', invalidPassword: 'password', invalidPdf: 'invalidPdf', writeFailed: 'saveError',
}

export default function PdfPasswordTool({ lock, initialFile, Action, busy, run, onFiles, setProgress }) {
  const t = useTranslation()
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
    return <Text style={s.body}>{t('native')}</Text>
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
    if (!password || (lock && !password.trim())) throw localizedError(t('password'))
    if (lock && password !== repeat) throw localizedError(t('mismatch'))
    if (lock && Platform.OS === 'ios' && !/^[ -~]{1,32}$/.test(password)) {
      throw localizedError(t('passwordLimit'))
    }
    if (lock && Platform.OS === 'android' && new TextEncoder().encode(password).length > 127) {
      throw localizedError(t('password') + ' ≤ 127 B (UTF-8)')
    }
    writing.current = true
    setProgress(t('working'))
    try {
      let uri
      try {
        uri = await pdf.passwordCopy(file.uri, password, lock)
      } catch {
        throw new Error('Could not process this PDF. Check the file and available storage.')
      }
      if (!uri?.startsWith('file://')) throw localizedError(t(errors[uri] || errors.writeFailed))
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
  const label = t(lock ? 'newPassword' : 'password')
  return (
    <>
      <Text style={s.body}>{t(lock ? 'lockHint' : 'unlockHint')} {t('copyHint')} {!lock && t('unlocked')}</Text>
      <Action label={t('pickPdf')} disabled={busy} onPress={() => run(choose)} />
      {file && <>
        <Text style={s.name}>{file.name}</Text>
        {lock && Platform.OS === 'ios' && <Text style={s.body}>{t('passwordLimit')}</Text>}
        <TextInput {...input} accessibilityLabel={label} placeholder={label} value={password} onChangeText={setPassword} />
        {lock && <TextInput {...input} accessibilityLabel={t('confirmPassword')} placeholder={t('confirmPassword')}
          value={repeat} onChangeText={setRepeat} />}
        <Action label={t(lock ? 'lock' : 'unlock')} disabled={busy || !password || (lock && !repeat)}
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

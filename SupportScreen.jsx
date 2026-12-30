import { useTranslation } from './localization'
import { useEffect, useRef, useState } from 'react'
import { Alert, BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import colors from './colors'

const topics = [
  ['documents', ['documents', 'pickPdf', 'print']],
  ['docScanner', ['scanner', 'scanStart']],
  ['history', ['files', 'historyHint']],
  ['language', ['settings', 'language', 'chooseLanguage', 'continue']],
]

export default function SupportScreen({ onBack }) {
  const t = useTranslation()
  const [expanded, setExpanded] = useState(null)
  const [category, setCategory] = useState('print')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const sharing = useRef(false)
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => { onBack(); return true })
    return () => listener.remove()
  }, [onBack])

  async function shareIssue() {
    if (!message.trim() || sharing.current) return
    sharing.current = true
    setBusy(true)
    Keyboard.dismiss()
    try {
      await Share.share({ title: t('support'), message: [t('support'), t('topic') + ' · ' + t(category), '', message.trim()].join('\n') })
    } catch { Alert.alert(t('support'), t('retry')) }
    finally { sharing.current = false; setBusy(false) }
  }

  return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={s.header}>
      <Pressable accessibilityLabel={t('back')} accessibilityRole="button" onPress={onBack} style={[s.back, t.mirror]}>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none"><Path d="m14 5-7 7 7 7" stroke={colors.settings.text} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </Pressable>
      <Text accessibilityRole="header" style={s.heading}>{t('support')}</Text><View style={[s.back, t.mirror]} />
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
      <View style={s.intro}>
        <View style={s.icon}><Svg width={30} height={30} viewBox="0 0 24 24" fill="none"><Path d="M3 13v-2a9 9 0 0 1 18 0v6q0 4-5 4h-4M3 12h3v6H3ZM18 12h3v6h-3Z" stroke={colors.settings.icon} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></Svg></View>
        <Text style={s.introTitle}>{t('helpTitle')}</Text>
        <Text style={s.subtitle}>{t('supportHint')}</Text>
      </View>
      <Text style={s.section}>{t('quickHelp')}</Text>
      <View style={s.card}>{topics.map(([title, answer], index) => <View key={title}>
        <Pressable accessibilityRole="button" accessibilityLabel={t(title)} accessibilityState={{ expanded: expanded === index }}
          onPress={() => setExpanded(expanded === index ? null : index)} style={[s.topic, index > 0 && s.divider]}>
          <Text style={s.topicTitle}>{t(title)}</Text><Text style={s.plus}>{expanded === index ? '−' : '+'}</Text>
        </Pressable>
        {expanded === index && <Text style={s.answer}>{answer.map(key => t(key)).join(t.rtl ? ' ← ' : ' → ')}</Text>}
      </View>)}</View>
      <Text style={s.section}>{t('report')}</Text>
      <View style={[s.card, s.form]}>
        <Text style={s.label}>{t('topic')}</Text>
        <View style={s.chips}>{['print', 'scanner', 'app', 'other'].map(name => <Pressable key={name}
          accessibilityRole="radio" accessibilityLabel={t(name)} accessibilityState={{ checked: category === name }}
          onPress={() => setCategory(name)} style={[s.chip, category === name && s.selected]}>
          <Text style={[s.chipText, category === name && s.selectedText]}>{t(name)}</Text>
        </Pressable>)}</View>
        <Text style={s.label}>{t('describe')}</Text>
        <TextInput accessibilityLabel={t('describe')} multiline textAlignVertical="top" maxLength={2000}
          value={message} onChangeText={setMessage} placeholder={t('describe')}
          placeholderTextColor={colors.settings.muted} style={s.input} />
        <Text style={s.counter}>{t.number(message.length)}/{t.number(2000)}</Text>
        <Text style={s.note}>{t('shareHint')}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t('share')} disabled={!message.trim() || busy}
          onPress={shareIssue} style={[s.button, (!message.trim() || busy) && s.disabled]}>
          <Text style={s.buttonText}>{busy ? t('opening') : t('share')}</Text>
        </Pressable>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.settings.background },
  header: { minHeight: 53, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  heading: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700', color: colors.settings.text },
  content: { padding: 18, paddingBottom: 28, gap: 12 },
  intro: { alignItems: 'center', gap: 10, paddingVertical: 12 },
  icon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.settings.iconBackground },
  introTitle: { fontSize: 22, fontWeight: '700', color: colors.settings.text },
  subtitle: { color: colors.settings.muted, textAlign: 'center', fontSize: 13, lineHeight: 20 },
  section: { color: colors.settings.icon, fontSize: 14, fontWeight: '700', marginTop: 8 },
  card: { borderRadius: 14, borderWidth: 1, borderColor: colors.settings.border, backgroundColor: colors.surface, overflow: 'hidden' },
  topic: { minHeight: 52, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { borderTopWidth: 1, borderColor: colors.settings.border },
  topicTitle: { flex: 1, color: colors.settings.text, fontSize: 14, fontWeight: '600' },
  plus: { color: colors.settings.icon, fontSize: 22 },
  answer: { paddingHorizontal: 14, paddingBottom: 16, fontSize: 13, lineHeight: 20, color: colors.settings.muted },
  form: { padding: 14, gap: 12 },
  label: { color: colors.settings.text, fontWeight: '600', fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.settings.background },
  chipText: { fontSize: 12, color: colors.settings.text },
  selected: { backgroundColor: colors.language.button },
  selectedText: { color: colors.onAccent },
  input: { minHeight: 125, borderWidth: 1, borderColor: colors.settings.border, borderRadius: 10, padding: 12, fontSize: 14, lineHeight: 21, color: colors.settings.text },
  counter: { textAlign: 'right', fontSize: 11, color: colors.settings.muted },
  note: { color: colors.settings.muted, fontSize: 12, lineHeight: 18 },
  button: { minHeight: 48, borderRadius: 12, backgroundColor: colors.language.button, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: colors.onAccent, fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.5 },
})

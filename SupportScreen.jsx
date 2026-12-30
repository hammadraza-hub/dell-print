import { useEffect, useRef, useState } from 'react'
import { Alert, BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import colors from './colors'

const topics = [
  ['Printing a document', 'Open Documents on Home, choose a PDF, then open Print. Select a printer or Save as PDF in the system print dialog.'],
  ['Scanning a page', 'Open Scanner and tap Document or the blue scan button. Allow camera access, fit the page in the frame and tap the shutter. You can also choose a photo from Gallery.'],
  ['Finding print history', 'Open Files to see print requests made in this app. A history entry means the print dialog opened; it does not confirm a completed print.'],
  ['Changing your language', 'Open Settings, tap Language, choose a country and tap Continue to save your choice.'],
]

export default function SupportScreen({ onBack }) {
  const [expanded, setExpanded] = useState(null)
  const [category, setCategory] = useState('Printing')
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
      await Share.share({ title: 'Dell Print support', message: `Dell Print — Support request\nTopic: ${category}\n\n${message.trim()}` })
    } catch { Alert.alert('Support', 'Could not open the share menu. Your message is still here; please try again.') }
    finally { sharing.current = false; setBusy(false) }
  }

  return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={s.header}>
      <Pressable accessibilityLabel="Back to settings" accessibilityRole="button" onPress={onBack} style={s.back}>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none"><Path d="m14 5-7 7 7 7" stroke={colors.settings.text} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </Pressable>
      <Text accessibilityRole="header" style={s.heading}>Support</Text><View style={s.back} />
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
      <View style={s.intro}>
        <View style={s.icon}><Svg width={30} height={30} viewBox="0 0 24 24" fill="none"><Path d="M3 13v-2a9 9 0 0 1 18 0v6q0 4-5 4h-4M3 12h3v6H3ZM18 12h3v6h-3Z" stroke={colors.settings.icon} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></Svg></View>
        <Text style={s.introTitle}>How can we help?</Text>
        <Text style={s.subtitle}>Find a quick answer or tell us about an issue.</Text>
      </View>
      <Text style={s.section}>Quick help</Text>
      <View style={s.card}>{topics.map(([title, answer], index) => <View key={title}>
        <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ expanded: expanded === index }}
          onPress={() => setExpanded(expanded === index ? null : index)} style={[s.topic, index > 0 && s.divider]}>
          <Text style={s.topicTitle}>{title}</Text><Text style={s.plus}>{expanded === index ? '−' : '+'}</Text>
        </Pressable>
        {expanded === index && <Text style={s.answer}>{answer}</Text>}
      </View>)}</View>
      <Text style={s.section}>Report an issue</Text>
      <View style={[s.card, s.form]}>
        <Text style={s.label}>What do you need help with?</Text>
        <View style={s.chips}>{['Printing', 'Scanner', 'App', 'Other'].map(name => <Pressable key={name}
          accessibilityRole="radio" accessibilityLabel={name} accessibilityState={{ checked: category === name }}
          onPress={() => setCategory(name)} style={[s.chip, category === name && s.selected]}>
          <Text style={[s.chipText, category === name && s.selectedText]}>{name}</Text>
        </Pressable>)}</View>
        <Text style={s.label}>Describe your issue</Text>
        <TextInput accessibilityLabel="Describe your issue" multiline textAlignVertical="top" maxLength={2000}
          value={message} onChangeText={setMessage} placeholder="What happened, and what were you trying to do?"
          placeholderTextColor={colors.settings.muted} style={s.input} />
        <Text style={s.counter}>{message.length}/2000</Text>
        <Text style={s.note}>Choose an app and recipient in the share menu. Sharing does not automatically submit a support ticket.</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Share issue" disabled={!message.trim() || busy}
          onPress={shareIssue} style={[s.button, (!message.trim() || busy) && s.disabled]}>
          <Text style={s.buttonText}>{busy ? 'Opening…' : 'Share issue'}</Text>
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

import { useTranslation } from './localization'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import colors from './colors'
import { openPrivacyPolicy } from './settingsLinks'

const sections = [
  ['using', ['useRules']],
  ['sign', ['signRules']],
  ['print', ['printRules', 'historyHint']],
  ['files', ['tempFiles', 'keepFilesRule']],
  ['services', ['serviceRules']],
  ['premium', ['previewOnly']],
]

export default function TermsScreen({ onClose }) {
  const t = useTranslation()
  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[s.screen, { direction: t.direction }]}>
        <View style={s.header}>
          <Pressable accessibilityLabel={t('back')} accessibilityRole="button" onPress={onClose}
            style={({ pressed }) => [s.back, t.mirror, pressed && s.pressed]}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Path d="m14 5-7 7 7 7" stroke={colors.settings.text} strokeWidth={2}
                strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
          <Text accessibilityRole="header" style={s.heading}>{t('terms')}</Text>
          <View style={[s.back, t.mirror]} />
        </View>
        <ScrollView contentContainerStyle={s.content}>
          <View style={s.card}>
            {sections.map(([title, body], index) => (
              <View key={title} style={[s.section, index > 0 && s.divider]}>
                <Text style={s.title} accessibilityRole="header">{t(title)}</Text>
                <Text style={s.body} selectable>{body.map(key => t(key)).join(' ')}</Text>
              </View>
            ))}
          </View>
          <Pressable accessibilityRole="link" accessibilityHint={t('openLink')}
            onPress={() => openPrivacyPolicy(t)} style={({ pressed }) => [s.link, pressed && s.pressed]}>
            <Text style={s.linkText}>{t('privacy')}</Text>
            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
              <Path d="M14 4h6v6M20 4 9 15M10 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5"
                stroke={colors.settings.icon} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  header: { minHeight: 53, flexDirection: 'row', alignItems: 'center' },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  heading: { flex: 1, textAlign: 'center', fontSize: 19, fontWeight: '700', color: colors.settings.text },
  content: { backgroundColor: colors.settings.background, flexGrow: 1, padding: 16, gap: 12 },
  card: { maxWidth: 660, width: '100%', alignSelf: 'center', paddingHorizontal: 18,
    borderWidth: 1, borderColor: colors.settings.border, borderRadius: 14, backgroundColor: colors.surface },
  section: { paddingVertical: 17, gap: 6 },
  divider: { borderTopWidth: 1, borderColor: colors.settings.border },
  title: { fontSize: 16, fontWeight: '700', color: colors.settings.text },
  body: { fontSize: 14, lineHeight: 22, color: colors.files.body },
  link: { minHeight: 48, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: colors.settings.icon, fontWeight: '600', fontSize: 15 },
  pressed: { opacity: 0.65 },
})

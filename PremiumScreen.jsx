import { useTranslation } from './localization'
import colors from './colors'
import { useEffect, useState } from 'react'
import { Alert, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { FeatureIcon, Mark, Medal } from './PremiumIcons'
import { openPrivacyPolicy } from './settingsLinks'
import TermsScreen from './TermsScreen'

const features = [
  { icon: 'printer', title: 'unlimitedPrint' },
  { icon: 'scan', title: 'unlimitedScan' },
  { icon: 'pdf', title: 'allPdf', basic: true },
  { icon: 'grid', title: 'library', basic: true },
  { icon: 'ads', title: 'noAds' },
]

const plans = [
  { name: 'weekly', price: 'Rs 850', detail: 'flexible' },
  { name: 'monthly', price: 'Rs 1,950', detail: 'cancelAny', badge: 'popular' },
  { name: 'yearly', price: 'Rs 3,900', detail: 'discount', badge: 'value' },
]

function Gradient({ style, children }) {
  return (
    <LinearGradient colors={colors.premium.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={style}>
      {children}
    </LinearGradient>
  )
}

function Comparison() {
  const t = useTranslation()
  return (
    <View style={styles.comparison}>
      <View style={styles.row}>
        <View style={styles.spacer} />
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.columnTitle}>{t('premium')}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.columnTitle}>{t('basic')}</Text>
      </View>
      {features.map(({ icon, title, basic }) => (
        <View key={icon} style={[styles.row, styles.feature]} accessible
          accessibilityLabel={[t(title), t('premium'), basic && t('basic')].filter(Boolean).join(', ')}>
          <View style={styles.icon}><FeatureIcon name={icon} /></View>
          <Text style={styles.featureName}>{t(title)}</Text>
          <View style={styles.column}><Mark /></View>
          <View style={styles.column}><Mark type={basic ? 'check' : 'dash'} /></View>
        </View>
      ))}
    </View>
  )
}

function PlanOption({ plan, checked, onSelect }) {
  const t = useTranslation()
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      accessibilityLabel={[t(plan.name), plan.price, t(plan.detail), plan.badge && t(plan.badge)].filter(Boolean).join(', ')}
      onPress={onSelect}
      style={({ pressed }) => [styles.plan, checked && styles.selected, pressed && styles.pressed]}
    >
      {checked ? (
        <Gradient style={styles.radio}><Mark size={10} color={colors.onAccent} /></Gradient>
      ) : (
        <View style={[styles.radio, styles.empty]} />
      )}
      <View style={styles.spacer}>
        <View style={[styles.row, styles.nameRow]}>
          <Text style={styles.planName}>{t(plan.name)}</Text>
          {plan.badge && <Gradient style={styles.badge}><Text style={styles.badgeText}>{t(plan.badge)}</Text></Gradient>}
        </View>
        <Text style={[styles.detail, plan.name === 'yearly' && styles.discount]}>{t(plan.detail)}</Text>
      </View>
      <Text style={styles.price}>{plan.price}</Text>
    </Pressable>
  )
}

export default function PremiumScreen({ onSkip, visible = true }) {
  const t = useTranslation()
  const [plan, setPlan] = useState(plans[1])
  const [canSkip, setCanSkip] = useState(false)
  const [termsOpen, setTermsOpen] = useState(false)

  useEffect(() => {
    if (!visible) return
    const timer = setTimeout(() => setCanSkip(true), 3000)
    return () => clearTimeout(timer)
  }, [visible])

  function previewPlan() {
    Alert.alert(t(plan.name) + ' · ' + plan.price,
      t('previewOnly'))
  }

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle={colors.statusBar} />
      <View style={styles.spacer}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.heading}>
            <Medal />
            <Text accessibilityRole="header" style={styles.title}>{t('proTitle')}</Text>
            <Text style={styles.subtitle}>{t('proHint')}</Text>
          </View>
          <Comparison />
          <View style={styles.plans}>
            {plans.map(item => (
              <PlanOption key={item.name} plan={item} checked={plan === item} onSelect={() => setPlan(item)} />
            ))}
          </View>
          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('continue') + ' · ' + plan.price}
              onPress={previewPlan}
              style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
            >
              <Gradient style={styles.ctaFill}>
                <Text style={styles.ctaText}>{t('continue')}  ·  {plan.price}</Text>
              </Gradient>
            </Pressable>
            <Text style={styles.notice}>
              {t('previewOnly')}
            </Text>
            <View style={styles.links}>
              <Pressable accessibilityRole="link" onPress={() => openPrivacyPolicy(t)} style={styles.linkButton}>
                <Text style={styles.link}>{t('privacy')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" style={styles.linkButton}
                onPress={() => Alert.alert(t('restore'), t('unavailable'))}>
                <Text style={styles.link}>{t('restore')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => setTermsOpen(true)} style={styles.linkButton}>
                <Text style={styles.link}>{t('terms')}</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
        {canSkip && (
          <Pressable accessibilityRole="button" accessibilityLabel={t('close')}
            onPress={onSkip} style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
            <Mark type="close" size={22} color={colors.premium.close} />
          </Pressable>
        )}
      </View>
      {termsOpen && <TermsScreen onClose={() => setTermsOpen(false)} />}
    </SafeAreaView>
  )
}

const ink = colors.premium.text
const muted = colors.premium.muted
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.premium.background },
  spacer: { flex: 1 },
  content: {
    flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center',
    paddingHorizontal: 15, paddingTop: 36, paddingBottom: 11,
    justifyContent: 'space-between', gap: 20,
  },
  heading: { alignItems: 'center' },
  title: { marginTop: 5, fontSize: 20, lineHeight: 24, fontWeight: '700', color: ink, textAlign: 'center' },
  subtitle: { color: muted, fontSize: 13, fontWeight: '500', lineHeight: 18, textAlign: 'center', letterSpacing: 0.15 },
  comparison: { paddingLeft: 2, marginRight: -4 },
  row: { flexDirection: 'row', alignItems: 'center' },
  column: { width: '17%', alignItems: 'center' },
  columnTitle: { width: '17%', color: ink, fontSize: 10, fontWeight: '700', lineHeight: 17, textAlign: 'center' },
  feature: { minHeight: 25.75, paddingVertical: 2 },
  icon: { width: 25 },
  featureName: { flex: 1, color: ink, fontWeight: '600', fontSize: 12.5, letterSpacing: 0.1 },
  plans: { gap: 19 },
  plan: {
    flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 60.5,
    paddingHorizontal: 12.5, paddingVertical: 9, borderRadius: 10,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.premium.border,
  },
  selected: { borderColor: colors.premium.selectedBorder, borderWidth: 1.5, paddingHorizontal: 12, backgroundColor: colors.premium.selectedBackground },
  radio: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  empty: { borderWidth: 1.25, borderColor: colors.premium.emptyRadio },
  nameRow: { flexWrap: 'wrap', columnGap: 6, rowGap: 2 },
  planName: { color: ink, fontWeight: '700', fontSize: 13, lineHeight: 18 },
  badge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontSize: 8, fontWeight: '700', letterSpacing: 0.15, lineHeight: 10, color: colors.onAccent },
  detail: { color: muted, fontSize: 10.5, fontWeight: '500', lineHeight: 15, marginTop: 1, letterSpacing: 0.15 },
  discount: { color: colors.premium.discount, fontWeight: '700' },
  price: { color: ink, fontWeight: '700', fontSize: 14 },
  footer: { alignItems: 'center' },
  cta: { width: '89.5%', borderRadius: 10, boxShadow: '0px 5px 12px ' + colors.premium.shadow },
  ctaFill: { alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: 10, padding: 8 },
  ctaText: { color: colors.onAccent, fontWeight: '700', fontSize: 14, textAlign: 'center' },
  notice: { color: muted, fontSize: 9.5, lineHeight: 12.5, textAlign: 'center', paddingHorizontal: 6, marginTop: 5 },
  links: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 10, marginTop: 2 },
  linkButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 2 },
  link: { color: muted, fontSize: 11, fontWeight: '500', textDecorationLine: 'underline' },
  close: {
    position: 'absolute', end: 6, top: 0, width: 44, height: 44,
    alignItems: 'center', justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
})

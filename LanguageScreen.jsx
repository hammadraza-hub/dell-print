import colors from './colors'
import { useRef, useState } from 'react'
import {
  Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFonts } from 'expo-font'
import { searchLanguages } from './languages'
import { useTranslation } from './localization'
import Svg, { Path } from 'react-native-svg'

export default function LanguageScreen({ selected, onSelect, onContinue, sheet = false, onClose }) {
  const t = useTranslation()
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const [loaded] = useFonts({
    SpaceBold: require('@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf'),
  })
  const list = useRef(null)
  const input = useRef(null)
  const { height, width } = useWindowDimensions()
  const compact = height < 410 || (focused && height < 560)
  const matches = searchLanguages(query, t('system'))
  const canContinue = matches.some(item => item.id === selected)

  function search(value) {
    setQuery(value)
    list.current?.scrollTo({ y: 0, animated: false })
  }

  function choose(id) {
    onSelect(id)
    Keyboard.dismiss()
  }

  return (
    <SafeAreaView style={styles.page} edges={sheet ? ['bottom'] : ['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle={colors.statusBar} />
      <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.column}>
          {sheet && <View style={styles.grabber} />}
          <View style={[styles.header, compact && styles.compact]}>
            {sheet && <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={onClose} style={styles.close}><Text style={styles.closeText}>×</Text></Pressable>}
            {!compact && (
              <>
                <Text accessibilityRole="header" style={[
                  styles.heading, loaded && !t.rtl ? styles.customFont : styles.fallback,
                  { fontSize: Math.min(26, width / 15) }, sheet && styles.sheetHeading,
                ]}>
                  {t('chooseLanguage')}
                </Text>
                <Text style={styles.hint}>{t('languageHint')}</Text>
              </>
            )}
            <View style={styles.searchBox}>
              <View style={styles.searchIcon} accessible={false}>
                <View style={styles.lens} />
                <View style={styles.handle} />
              </View>
              <TextInput
                ref={input}
                accessibilityLabel={t('searchLanguage')}
                style={[styles.input, { textAlign: t.rtl ? 'right' : 'left' }]}
                placeholder={t('searchLanguage')}
                placeholderTextColor={colors.language.placeholder}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                value={query}
                onChangeText={search}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onSubmitEditing={() => {
                  if (matches.length === 1) choose(matches[0].id)
                }}
              />
              {query.length > 0 && (
                <Pressable
                  accessibilityLabel={t('clear')}
                  accessibilityRole="button"
                  style={styles.clear}
                  onPress={() => { search(''); input.current?.focus() }}
                >
                  <Text style={styles.clearText}>×</Text>
                </Pressable>
              )}
            </View>
          </View>
          <ScrollView
            ref={list}
            style={styles.list}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            {matches.map(({ id, name, flag }) => {
              const checked = selected === id
              return (
                <Pressable
                  key={id}
                  accessibilityLabel={name}
                  accessibilityRole="radio"
                  accessibilityState={{ checked, selected: checked }}
                  onPress={() => choose(id)}
                  style={({ pressed }) => [
                    styles.row, checked && styles.selected, pressed && styles.touch,
                  ]}
                >
                  {flag ? <Text style={styles.flag} accessible={false} allowFontScaling={false}>{flag}</Text> :
                    <View style={styles.flag}><Svg width={22} height={22} viewBox="0 0 24 24">
                      <Path d="M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 18h4"
                        fill="none" stroke={colors.language.title} strokeWidth={1.7} strokeLinecap="round" />
                    </Svg></View>}
                  <Text style={[styles.country, { textAlign: t.rtl ? 'right' : 'left' }]}>{name}</Text>
                  {checked && <View style={styles.check} />}
                </Pressable>
              )
            })}
            {!matches.length && (
              <Text accessibilityLiveRegion="polite" style={styles.empty}>{t('noMatch')}</Text>
            )}
          </ScrollView>
          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              disabled={!canContinue}
              style={({ pressed }) => [styles.button, pressed && styles.pressed, !canContinue && styles.disabled]}
              onPress={() => { Keyboard.dismiss(); onContinue() }}
            >
              <Text style={styles.buttonLabel}>{t('continue')}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surface },
  grabber: { width: 33, height: 4, borderRadius: 2, alignSelf: 'center', backgroundColor: colors.language.grabber, marginTop: 8, marginBottom: 10 },
  close: { position: 'absolute', end: 8, top: 4, width: 44, height: 44, justifyContent: 'center', alignItems: 'center', zIndex: 1 },
  closeText: { fontSize: 28, color: colors.language.title },
  sheetHeading: { paddingEnd: 28 },
  column: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  header: { paddingHorizontal: 18, paddingTop: 13, paddingBottom: 7.5 },
  compact: { paddingTop: 5 },
  heading: { color: colors.language.title, lineHeight: 30, letterSpacing: -0.5, includeFontPadding: false },
  customFont: { fontFamily: 'SpaceBold' },
  fallback: { fontWeight: '700' },
  hint: {
    fontSize: 13, lineHeight: 18, fontWeight: '500', letterSpacing: 0.22,
    marginTop: 4, marginBottom: 14, color: colors.language.hint,
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.language.searchBackground,
    paddingStart: 14, minHeight: 46, borderRadius: 11,
  },
  searchIcon: { width: 14, height: 14, marginEnd: 11 },
  lens: { width: 10.8, height: 10.8, borderWidth: 1.25, borderColor: colors.language.placeholder, borderRadius: 6 },
  handle: {
    position: 'absolute', left: 8.1, top: 10.4, width: 5.5, height: 1.25,
    backgroundColor: colors.language.placeholder, borderRadius: 1, transform: [{ rotate: '45deg' }],
  },
  input: {
    flex: 1, paddingHorizontal: 0, paddingVertical: 9, minHeight: 46,
    color: colors.language.input, fontSize: 13.5, fontWeight: '500', letterSpacing: 0.45,
  },
  clear: { width: 44, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  clearText: { fontSize: 22, color: colors.language.clear },
  list: { flex: 1 },
  row: {
    flexDirection: 'row', paddingHorizontal: 18, alignItems: 'center',
    minHeight: 52.25, paddingVertical: 9,
  },
  selected: { backgroundColor: colors.language.selected },
  touch: { backgroundColor: colors.language.pressedRow },
  flag: { width: 38.5, fontSize: 20, includeFontPadding: false },
  country: { color: colors.language.country, fontSize: 15, fontWeight: '600', flex: 1 },
  check: {
    width: 13.5, height: 6.5, borderLeftWidth: 1.6, borderBottomWidth: 1.6,
    borderColor: colors.language.check, transform: [{ rotate: '-45deg' }], marginRight: 4, marginBottom: 3,
  },
  empty: { textAlign: 'center', color: colors.language.empty, padding: 24, fontSize: 15 },
  footer: { paddingHorizontal: 18, paddingTop: 7, paddingBottom: 14.5 },
  button: {
    backgroundColor: colors.language.button, minHeight: 48, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center', paddingVertical: 10,
  },
  pressed: { backgroundColor: colors.language.pressedButton },
  disabled: { opacity: 0.5 },
  buttonLabel: { color: colors.onAccent, fontWeight: '700', fontSize: 15 },
})

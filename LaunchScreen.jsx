import { useTranslation } from './localization'
import colors from './colors'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import BrandLogo from './BrandLogo'
import * as SplashScreen from 'expo-splash-screen'

SplashScreen.preventAutoHideAsync().catch(() => {})

export default function LaunchScreen({ ready, onFinish }) {
  const t = useTranslation()
  const { width, height } = useWindowDimensions()
  const unit = Math.min(width / 360, height / 650, 1.22)
  const slide = useRef(new Animated.Value(0)).current
  const opacity = useRef(new Animated.Value(1)).current
  const [delayElapsed, setDelayElapsed] = useState(false)

  useEffect(() => {
    const sweep = Animated.loop(Animated.sequence([1, 0].map(toValue =>
      Animated.timing(slide, {
        toValue, duration: 850, easing: Easing.inOut(Easing.sin), useNativeDriver: true,
      })
    )))
    sweep.start()
    const timer = setTimeout(() => setDelayElapsed(true), 1850)
    return () => {
      clearTimeout(timer)
      sweep.stop()
    }
  }, [slide])

  useEffect(() => {
    if (!ready || !delayElapsed) return
    const exit = Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true })
    exit.start(({ finished }) => {
      if (finished) onFinish()
    })
    return () => exit.stop()
  }, [ready, delayElapsed, onFinish, opacity])

  return (
    <Animated.View style={[styles.screen, { opacity }]} onLayout={() => SplashScreen.hide()}>
      <StatusBar barStyle={colors.statusBar} />
      <View style={[styles.brand, { marginTop: -91 * unit }]}>
        <View style={[styles.tile, { width: 150 * unit, height: 150 * unit, borderRadius: 34 * unit }]}>
          <BrandLogo size={118 * unit} style={{ marginTop: 3 * unit }} />
          <Text allowFontScaling={false} style={[styles.name, { fontSize: 14 * unit, lineHeight: 18 * unit, marginTop: 0 }]}>
            Dell Print
          </Text>
        </View>
        <Text allowFontScaling={false} style={[styles.tagline, { fontSize: 13.3 * unit, lineHeight: 18 * unit, marginTop: 18 * unit }]}>
          {ready ? t('tagline') : ''}
        </Text>
      </View>
      <View style={[styles.footer, { bottom: Math.max(height * 0.086, 24) }]}>
        <Text allowFontScaling={false} style={[styles.loading, { fontSize: 12 * unit, lineHeight: 16 * unit, marginBottom: 24 * unit }]}>
          {ready ? t('loading') : ''}
        </Text>
        <View accessibilityRole="progressbar" style={[styles.track, { width: 136 * unit, height: 3.8 * unit }]}>
          <Animated.View style={[styles.bar, {
            width: 49 * unit,
            transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, 87 * unit] }) }],
          }]} />
        </View>
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, backgroundColor: colors.splash.background, alignItems: 'center' },
  brand: { position: 'absolute', top: '44.75%', alignItems: 'center' },
  tile: {
    backgroundColor: colors.splash.tile, borderWidth: 0.75, borderColor: colors.splash.border, alignItems: 'center',
    boxShadow: '0px 1px 2px ' + colors.splash.shadow,
  },
  name: { color: colors.splash.name, fontWeight: '700', includeFontPadding: false },
  tagline: { color: colors.splash.tagline, fontWeight: '500', letterSpacing: 0.18, includeFontPadding: false },
  footer: { position: 'absolute', alignItems: 'center' },
  loading: { color: colors.splash.loading, fontWeight: '500', letterSpacing: 0.18, includeFontPadding: false },
  track: { backgroundColor: colors.splash.track, borderRadius: 10, overflow: 'hidden' },
  bar: { backgroundColor: colors.splash.bar, borderRadius: 10, height: '100%' },
})

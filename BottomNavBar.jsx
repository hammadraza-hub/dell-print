import { Pressable, StyleSheet, Text, View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'

/**
 * Controlled React Native tab bar. No app-specific imports or navigation library.
 * tabs: [{ key, label, accessibilityLabel?, disabled? }]
 * theme: { background, surface, active, inactive, container? }
 * renderIcon: ({ tab, active, color, size }) => ReactNode
 * Pass the device's bottom safe-area inset through bottomInset.
 */
export default function BottomNavBar({
  tabs, activeKey, onTabPress, theme, renderIcon,
  bottomInset = 0, labelStyle, activeLabelStyle, style,
}) {
  return (
    <View style={[
      styles.background,
      { backgroundColor: theme.container, paddingBottom: Math.max(bottomInset, 5) },
      style,
    ]}>
      <View style={[styles.bar, { backgroundColor: theme.surface }]}>
        {tabs.map(tab => {
          const active = tab.key === activeKey
          const color = active ? theme.active : theme.inactive
          return (
            <Pressable key={tab.key} accessibilityRole="tab"
              accessibilityState={{ selected: active, disabled: Boolean(tab.disabled) }}
              accessibilityLabel={tab.accessibilityLabel ?? tab.label}
              disabled={tab.disabled} onPress={() => onTabPress(tab.key)}
              style={({ pressed }) => [styles.tab, (pressed || tab.disabled) && styles.dimmed]}>
              {active && <View pointerEvents="none" accessible={false} style={styles.notch}>
                <Svg width={54} height={27} viewBox="0 0 54 27">
                  <Path d="M0 8C14 8 15 0 27 0S40 8 54 8C40 8 39 24 27 24S14 8 0 8Z" fill={theme.background} />
                  <Circle cx={27} cy={12} r={4} fill={theme.surface} />
                </Svg>
              </View>}
              {renderIcon?.({ tab, active, color, size: 24 })}
              <Text numberOfLines={1} adjustsFontSizeToFit style={[
                styles.label, labelStyle, active && styles.activeLabel,
                active && activeLabelStyle, { color },
              ]}>{tab.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  background: { paddingTop: 8, paddingHorizontal: 5 },
  bar: { flexDirection: 'row', minHeight: 76, borderRadius: 25, overflow: 'visible' },
  tab: { flex: 1, minWidth: 0, paddingTop: 20, paddingBottom: 9, justifyContent: 'center', alignItems: 'center', gap: 4 },
  notch: { position: 'absolute', top: -8, left: '50%', marginLeft: -27, width: 54, height: 27 },
  label: { fontSize: 9.5, lineHeight: 13, includeFontPadding: false },
  activeLabel: { fontWeight: '600' },
  dimmed: { opacity: 0.65 },
})

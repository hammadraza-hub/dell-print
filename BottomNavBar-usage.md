# Reusable bottom navbar

Copy `BottomNavBar.jsx` into your React Native project. It does not depend on Dell Print files, fonts, or a navigation library. Requires `react-native-svg` (`npx expo install react-native-svg` in Expo).

Keep colors in your project's theme file. The example uses text icons so you can run it without an icon package; replace `renderIcon` with your own icon component.

```jsx
import { useState } from 'react'
import { Text, View } from 'react-native'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import BottomNavBar from './BottomNavBar'

// Move this palette to your project's theme file.
const primary = '#0178BB'
const navigationTheme = {
  background: primary, surface: '#ffffff',
  active: primary, inactive: '#45494a', container: '#f5f7fc',
}
const tabs = [
  { key: 'home', label: 'Home', symbol: '⌂' },
  { key: 'search', label: 'Search', symbol: '⌕' },
  { key: 'likes', label: 'Likes', symbol: '♡' },
  { key: 'notifications', label: 'Notifications', symbol: '♧' },
  { key: 'profile', label: 'Profile', symbol: '○' },
]

function Screen() {
  const [activeKey, setActiveKey] = useState('home')
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <Text>{activeKey}</Text>
        {/* Render your selected screen here. */}
      </View>
      <BottomNavBar
        tabs={tabs}
        activeKey={activeKey}
        onTabPress={setActiveKey}
        theme={navigationTheme}
        bottomInset={insets.bottom}
        renderIcon={({ tab, color, size }) => (
          <Text style={{ color, fontSize: size }}>{tab.symbol}</Text>
        )}
      />
    </View>
  )
}
export default function App() {
  return <SafeAreaProvider><Screen /></SafeAreaProvider>
}
```

Install `react-native-safe-area-context` for this example if your project does not already use it. The navbar itself only needs a numeric `bottomInset`; do not add the bottom safe area twice.

Use unique tab `key` values. `onTabPress` receives the key; navigation and selected-screen state stay in the parent. `renderIcon` receives `{ tab, active, color, size }`. `labelStyle`, `activeLabelStyle`, and outer `style` are optional. Set `disabled: true` on a tab to disable it. The active notch/dot follows `activeKey`.

The outer container uses optional `theme.container` (otherwise transparent), allowing the rounded bar corners to remain visible. There is no blue top border. `theme.background` colors only the selected indicator, with an 8-point upper bump and a 16-point lower curve; its dot stays `theme.surface`.

In Dell Print, `HomeScreen.jsx` supplies the existing icons, fonts, translated Settings label, safe-area inset, and `colors.navigation` palette.

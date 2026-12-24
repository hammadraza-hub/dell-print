# Home card and navigation icons

Copy `HomeIcons.jsx` and `colors.js` together. Install `react-native-svg` (Expo: `npx expo install react-native-svg`). These are the exact SVG icons used in Dell Print.

```jsx
import { ToolIcon, NavIcon } from './HomeIcons'

// Place on a colored card: ToolIcon uses colors.onAccent (white).
<ToolIcon name="documents" size={52} />
<ToolIcon name="camera" size={52} />

// Navbar icons accept a color and optional filled active state.
<NavIcon name="Home" color="#0178BB" size={24} active={false} />
```

For home cards, `ToolIcon` supports these names:

| Card | name |
| --- | --- |
| Documents | documents |
| Photo Print | photo |
| Image to PDF | imagePdf |
| PDF to Image | pdfImage |
| Sign | sign |
| Contacts | contacts |
| Printables | printables |
| Email | email |
| Web Print | web |
| Doc Scanner | scanner |
| Camera | camera |
| Smart Text | text |
| Page Layout | layout |
| Split PDF | split |
| Merge PDF | merge |
| Drive | drive |
| OCR Image | ocr |
| Delete Pages | delete |
| Lock PDF | lock |
| Unlock PDF | unlock |

`NavIcon` names: `Home`, `Scanner`, `Printables`, `Files`, `Settings`, `crown`, `help`, `arrow`. Names are case-sensitive.

To use with the included `BottomNavBar.jsx`, pass:

```jsx
theme={colors.navigation}
renderIcon={({ tab, color, size }) => (
  <NavIcon name={tab.key} color={color} size={size} active={false} />
)}
```

Use matching keys such as `Home` and `Scanner`. See `BottomNavBar-usage.md` for the full controlled-state and safe-area example. `colors.navigation` includes the blue indicator and rounded bar palette; `colors.onAccent` controls the card icons. The navbar includes the latest upper bump, lower curve and white dot, with no blue top border.

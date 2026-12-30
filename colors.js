// Shared by React Native, Expo configuration and the logo generator.
// Use six-digit hex values for gradients so their shadows can follow them.
const primary = '#0178BB'
const surface = '#ffffff'
const onAccent = '#ffffff'
const printInk = '#112441'

const gradients = {
  documents: [primary, primary],
  photo: ['#ff8d20', '#ff5700'],
  imagePdf: ['#e94bf6', '#ff508a'],
  pdfImage: ['#32c65c', primary],
  sign: ['#6266ee', '#895cf5'],
  contacts: ['#ffb321', '#ff8000'],
  printables: ['#ffd43e', '#ffae00'],
  email: [primary, primary],
  web: [primary, primary],
  scanner: [primary, primary],
  camera: ['#ff7d40', '#ff4e70'],
  text: ['#7962fd', '#5c49ff'],
  layout: ['#fc60a0', '#ff805e'],
  split: ['#1ec0c2', primary],
  merge: ['#6c5de5', '#9080ff'],
  drive: [primary, primary],
  ocr: [primary, primary],
  delete: ['#fc706f', '#ff9051'],
  lock: ['#13756d', '#13b5a4'],
  unlock: [primary, primary],
}

const colors = {
  primary,
  surface,
  onAccent,
  statusBar: 'dark-content',
  nativePrimary: primary,
  navigation: { background: primary, surface: '#fcfffd', container: '#f5f7fc', active: primary, inactive: '#45494a' },
  settings: { background: '#f4f7fc', text: '#2e3b4e', icon: primary, iconBackground: primary + '10', muted: '#7d8898', border: '#e5e8ef', chevron: '#8e9bac' },
  history: { header: '#f8f9fb', heading: '#2c3b55', icon: '#e0e0e0', emptyTitle: '#626262', muted: '#a1a1a1', toastIcon: '#4d5b73' },
  gallery: { text: '#141414', link: primary, placeholder: '#e5e5e5', bannerBorder: '#a2a2a2', muted: '#737780' },
  camera: { background: '#000000', foreground: '#ffffff', control: '#20292de0',
    bottom: '#101010db', accent: primary, muted: '#aaaaaa' },
  scanner: {
    background: '#f5f6fc',
    tile: '#f7f8fa',
    text: '#141719',
    muted: '#a5aab5',
    icon: primary,
    action: primary,
    shadow: 'rgba(100, 110, 150, 0.08)',
  },

  home: {
    gradients,
    shadow: id => gradients[id][1] + '29',
    background: '#f5f7fc',
    heading: '#101216',
    help: '#111418',
    crown: '#f3aa45',
    arrowBackground: onAccent + '38',
    description: onAccent + 'f2',
    activeTab: primary,
    inactiveTab: '#adb4be',
  },

  files: {
    signature: '#0f2659',
    title: '#192d4b',
    body: '#475875',
    action: primary,
    secondaryBackground: primary + '10',
    secondaryLabel: primary,
    input: '#18345c',
    border: '#d9e0ee',
    placeholder: '#8191a9',
  },

  splash: {
    background: surface,
    tile: surface,
    border: '#dedfe2',
    shadow: 'rgba(15, 37, 75, 0.04)',
    name: primary,
    tagline: '#6d7a94',
    loading: '#8c9db6',
    track: '#cfd8e7',
    bar: primary,
  },

  language: {
    backdrop: '#00000088',
    grabber: '#e5e7eb',
    title: '#111111',
    hint: '#696f79',
    searchBackground: '#f4f5f7',
    placeholder: '#9ca2ae',
    input: '#121316',
    clear: '#697487',
    selected: primary + '08',
    pressedRow: primary + '12',
    country: '#101010',
    check: '#16A34A',
    empty: '#656d7b',
    button: primary,
    pressedButton: primary,
  },

  premium: {
    gradient: [primary, primary],
    background: '#f4f7fc',
    text: '#2b394f',
    muted: '#677489',
    icon: primary,
    close: '#485d7b',
    border: '#e5e9f0',
    selectedBorder: primary,
    selectedBackground: primary + '0A',
    emptyRadio: '#e1e7ee',
    discount: primary,
    shadow: primary + '1F',
  },

  printables: {
    background: '#f6f9ff',
    ink: printInk,
    subtitle: '#51647d',
    button: primary,
    printer: primary,
    paper: '#ffffff',
    light: '#70ffcf',
    swatches: ['#00bde7', '#fd4992', '#ffd334', printInk],
  },

  // Independent of the UI theme so the physical print test stays consistent.
  testPage: { cyan: '#00ffff', magenta: '#ff00ff', yellow: '#ffff00', black: '#000000' },

  // Run npm run theme:assets after changing logo colors.
  logo: {
    iconBackground: surface,
    blue: primary,
    paper: '#ffffff',
    fold: primary + '40',
    strip: primary + '33',
  },
}

module.exports = colors


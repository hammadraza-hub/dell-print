import Svg, { Path, Rect, Circle } from 'react-native-svg'
import colors from './colors'

export default function ScannerIcon({ name, size = 26, color = colors.scanner.icon }) {
  const art = {
    Document: <><Path d="M8 3h11l6 6v20H8ZM19 3v7h6M12 16h9m-9 5h9m-9 4h9" /></>,
    Gallery: <><Rect x={4} y={4} width={24} height={24} rx={1} /><Path d="m7 25 6-7 4 4 5-9 4 12Z" fill={color} stroke="none" /></>,
    'ID Card': <><Rect x={3} y={10} width={26} height={19} rx={2}/><Rect x={13} y={3} width={6} height={10} rx={1}/><Circle cx={10} cy={18} r={2}/><Path d="M6 25q4-6 8 0m6-8h5m-5 6h5" /></>,
    Passport: <><Path d="M16 8q-7-5-14-2v22q7-3 14 1 7-4 14-1V6q-7-3-14 2Zm0 0v21M20 11h6m-6 5h6m-6 5h6" /><Path d="M2 6q7-3 14 2v21q-7-4-14-1Z" fill={color}/></>,
    Book: <><Path d="M16 9Q9 4 2 8v20q7-4 14 1 7-5 14-1V8M16 9v20l8-10V2Z"/></>,
    'QR Code': <><Path d="M3 3h8v8H3Zm18 0h8v8h-8ZM3 21h8v8H3ZM6 6h2v2H6m18-2h2v2h-2M6 24h2v2H6M15 3v5m0 5h7v5h7m-14 0v6h5v5m4-6v5h5M3 15h5m3 0v3m18-3v-1" /></>,
    scan: <><Path d="M10 3H3v7m19-7h7v7M3 22v7h7m12 0h7v-7"/><Rect x={8} y={7} width={16} height={19} rx={1}/><Path d="M12 12h8m-8 4h8m-8 4h8"/></>,
  }
  return <Svg width={size} height={size} viewBox="0 0 32 32" stroke={color} fill="none" strokeWidth={2.3} strokeLinejoin="round">{art[name]}</Svg>
}

import colors from './colors'
import Svg, { Circle, Path, Rect } from 'react-native-svg'

const iconColor = colors.premium.icon

export function Medal() {
  return (
    <Svg width={42} height={58} viewBox="0 0 42 58" fill="none"
      stroke={iconColor} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
      <Path d="M17.6 34 4.5 56.5 16 50.8 21 41l5 9.8 11.5 5.7L24.4 34" />
      <Circle cx={21} cy={20} r={18.5} />
      <Circle cx={21} cy={20} r={14.6} strokeWidth={1.4} />
      <Path d="m21 12 2.3 4.9 5.4.8-3.9 3.8.9 5.3-4.7-2.5-4.7 2.5.9-5.3-3.9-3.8 5.4-.8Z" />
    </Svg>
  )
}

export function FeatureIcon({ name }) {
  const artwork = {
    printer: <>
      <Rect x={5} y={2} width={14} height={4.5} rx={1} fill={iconColor} />
      <Path fill={iconColor} d="M4 8h16q3 0 3 3v7h-4v4H5v-4H1v-7q0-3 3-3Z" />
      <Path fill={colors.onAccent} d="M7 14h10v6H7z" />
      <Circle cx={19} cy={11} r={1.1} fill={colors.onAccent} />
    </>,
    scan: <Path stroke={iconColor} strokeWidth={1.9} d="M2 7V1h5m10 0h5v6M2 17v6h5m10 0h5v-6M6 5h12v14H6zM9 9h6m-6 3h6m-6 3h6" />,
    pdf: <>
      <Path stroke={iconColor} strokeWidth={1.8} d="M6 2h16v16H6zM2 6v16h16" />
      <Path stroke={iconColor} strokeWidth={1.05} d="M9 12V8h2v2H9m4 2V8q3 0 2 3l-1 1Zm4 0V8h2m-2 2h1.5" />
    </>,
    grid: [3, 13].flatMap(x => [3, 13].map(y =>
      <Rect key={x + '-' + y} x={x} y={y} width={8.6} height={8.6} rx={2} fill={iconColor} />
    )),
    ads: <>
      <Circle cx={12} cy={12} r={9.8} stroke={iconColor} strokeWidth={2} />
      <Path stroke={iconColor} strokeWidth={2} d="M5 19 19 5" />
    </>,
  }

  return <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">{artwork[name]}</Svg>
}

export function Mark({ type = 'check', color = iconColor, size = 18 }) {
  const paths = {
    check: 'M2 13.5 8 19.5 22 5',
    dash: 'M4 12H20',
    close: 'M5 5 19 19M19 5 5 19',
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={paths[type]} stroke={color} strokeWidth={type === 'dash' ? 3.6 : 2.4}
        strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

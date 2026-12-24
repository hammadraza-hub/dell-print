import colors from './colors'
import Svg, { Circle, Path, Rect } from 'react-native-svg'

function Squares() {
  return [8, 28].flatMap(x => [8, 28].map(y =>
    <Rect key={x + '-' + y} x={x} y={y} width={14} height={14} rx={2.4} />
  ))
}

function Photo({ stacked }) {
  const x = stacked ? 12 : 2
  const y = stacked ? 17 : 8
  const width = stacked ? 35 : 44
  const height = stacked ? 27 : 34
  return (
    <>
      {stacked && <Path d="M12 35H6q-3 0-3-3V11q0-3 3-3h29q3 0 3 3v6" />}
      <Rect x={x} y={y} width={width} height={height} rx={3} />
      <Circle cx={x + width * 0.29} cy={y + height * 0.35} r={4.4} fill={colors.onAccent} stroke="none" />
      <Path fill={colors.onAccent} stroke="none" d={stacked
        ? 'M12 40l6-6q2-2 4 0l4 3 7-7q2-2 4 0l10 8v6H12Z'
        : 'M2 38l8-7q2-2 4 0l5 4 10-10q2-2 4 0l13 11v6H2Z'} />
    </>
  )
}

export function ToolIcon({ name, size = 52 }) {
  const art = {
    documents: <>
      <Path d="M13 5h12q2 0 4 2l10 10q1 1 1 4v20q0 4-4 4H13q-4 0-4-4V9q0-4 4-4Z" />
      <Path d="M25 6v13q0 2 2 2h12M17 29h15M17 36h15" strokeWidth={2.5} />
    </>,
    photo: <Photo stacked />,
    imagePdf: <Photo />,
    pdfImage: <Photo stacked />,
    sign: <Path strokeWidth={2.2} d="M1 37h46M2 26l5 6m0-6-5 6m15-1C-6 8 27 1 26 26c-1 22-21 24-10 8 4-6 15-10 16-7l-1 5c4 2 12-12 12-4q0 4 4 3" />,
    contacts: <>
      <Rect x={3} y={8} width={44} height={34} rx={3} />
      <Circle cx={25} cy={22} r={6.5} fill={colors.onAccent} stroke="none" />
      <Path fill={colors.onAccent} stroke="none" d="M11 42c2-13 26-13 28 0Z" />
    </>,
    printables: <Path d="m25 4 19 11-19 11L6 15Zm-19 21 19 11 19-11M6 34l19 11 19-11" />,
    email: <>
      <Rect x={4} y={9} width={42} height={32} rx={4} />
      <Path d="m6 11 16 16q3 3 6 0l16-16M6 39l13-13m12 0 13 13" />
    </>,
    web: <>
      <Circle cx={25} cy={25} r={18.5} />
      <Path strokeWidth={2.1} d="M7 25h36M25 7v36M11 13q14 7 28 0M11 37q14-7 28 0M25 7C13 7 13 43 25 43S37 7 25 7Z" />
    </>,
    scanner: <>
      <Path d="M18 8h-6q-4 0-4 4v6M32 8h6q4 0 4 4v6M8 32v6q0 4 4 4h6m14 0h6q4 0 4-4v-6" />
      <Rect x={16} y={15} width={18} height={20} rx={1} strokeWidth={2.5} />
      <Path d="M21 20h9m-9 5h5" strokeWidth={2} />
    </>,
    camera: <>
      <Path d="M2 16q0-4 4-4h6q2 0 4-3 1-2 4-2h10q3 0 4 2 2 3 4 3h5q4 0 4 4v24q0 3-4 3H6q-4 0-4-3Z" />
      <Circle cx={24.5} cy={27} r={9.5} />
      <Circle cx={39} cy={19} r={2.2} fill={colors.onAccent} stroke="none" />
    </>,
    text: <Path d="M4 39 14 12h1l10 27M8 30h13M32 23c1-6 14-6 14 2v14m0-10c-9 0-15 0-15 6s13 6 15-4" />,
    layout: <Squares />,
    split: <>
      <Rect x={8} y={8} width={34} height={34} rx={4} />
      <Path d="M25 8v34" />
    </>,
    merge: <>
      <Path d="M15 40q10-7 10-15V16m10 24q-10-7-10-15" />
      <Path d="M20 17 25 10l5 7Z" fill={colors.onAccent} strokeWidth={2} />
    </>,
    drive: <Path d="M11 39a7 7 0 0 1-.7-14A13 13 0 0 1 35 20a9.5 9.5 0 1 1 3 19Z" />,
    ocr: <>
      <Path d="M20 43H11a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h24a3 3 0 0 1 3 3v18" />
      <Path d="M15 12h16M15 19h16" strokeWidth={2.2} />
      <Circle cx={31} cy={35} r={8} strokeWidth={2.5} />
      <Path d="m37 41 6 6" />
    </>,
    delete: <>
      <Path d="M7 12h36M12 12l1.5 31a3 3 0 0 0 3 3h17a3 3 0 0 0 3-3L38 12M18 12V7q0-3 3-3h8q3 0 3 3v5" />
      <Path d="m19 18 1 22m5-22v22m6-22-1 22" strokeWidth={2.2} />
    </>,
    lock: <>
      <Rect x={12} y={23} width={26} height={21} rx={2.5} />
      <Path d="M16 23v-8a9 9 0 0 1 18 0v8" />
    </>,
    unlock: <>
      <Rect x={5} y={24} width={25} height={21} rx={2.5} />
      <Path d="M26 24V15a9.5 9.5 0 0 1 19 0v6" />
    </>,
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 50 50" fill="none" stroke={colors.onAccent}
      strokeLinejoin="round" strokeLinecap="round" strokeWidth={3}>
      {art[name]}
    </Svg>
  )
}

export function NavIcon({ name, color = colors.home.help, size = 22, active }) {
  const art = {
    Home: <>
      <Path d="M1 12 12 2l11 10M18 7V3h2v6" />
      <Path d="M4 12l8-7 8 7v10h-6v-7h-4v7H4Z" fill={active ? color : 'none'} />
    </>,
    Scanner: <><Path d="M8 3H5q-2 0-2 2v3m13-5h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3" /><Rect x={7} y={6} width={10} height={12} rx={1}/><Path d="M10 9h4m-4 3h4m-4 3h4"/></>,
    Printables: [3, 13.5].flatMap(x => [3, 13.5].map(y =>
      <Rect key={x + '-' + y} x={x} y={y} width={7.5} height={7.5} rx={1.3} fill={active ? color : 'none'} />
    )),
    Files: <Path fill={active ? color : 'none'} d="M1.5 6q0-2.5 2.5-2.5h5l3 2.5h8q2.5 0 2.5 2v10q0 2-2 2h-17q-2 0-2-2ZM2 9h20" />,
    Settings: <>
      <Path d="M10 2h4l.6 2.5 2.2.9L19 4.1l2.8 2.8-1.3 2.2.9 2.2 2 .6v3.4l-2.5.6-.9 2.2 1 2-2.7 2.4-2.1-1.2-2 .7-.5 2.2h-3.5L9.6 22l-2-.7-2.1 1.2L3 20l1-2-.9-2.2-2.5-.6v-3.4l2.5-.6L4 9 2.7 6.8 5.5 4l2.2 1.3L9.4 4.5Z" transform="translate(1 0) scale(.91)" />
      <Circle cx={12} cy={12} r={3.6} />
    </>,
    crown: <>
      <Path d="m2 7 5.5 3L12 4l4.5 6L22 7l-2.5 10h-15ZM5 21h14" strokeWidth={2.2} />
      {[2, 12, 22].map(x => <Circle key={x} cx={x} cy={x === 12 ? 3 : 7} r={1.6} fill={color} stroke="none" />)}
    </>,
    help: <>
      <Circle cx={12} cy={12} r={10.5} strokeWidth={1.15} />
      <Path d="M9.5 10a2.5 2.2 0 1 1 3.2 2.1q-.7.2-.7 1.4" />
      <Circle cx={12} cy={16} r={0.9} fill={color} stroke="none" />
    </>,
    arrow: <Path d="m8 4 8 8-8 8" />,
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      {art[name]}
    </Svg>
  )
}

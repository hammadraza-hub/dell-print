import { SvgXml } from 'react-native-svg'
import colors from './colors'
import { createLogoSvg } from './brandArtwork'

export default function BrandLogo({ size = 120, style }) {
  return <SvgXml xml={createLogoSvg(colors.logo)} width={size} height={size} style={style} accessible={false} />
}

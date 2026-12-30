const fs = require('node:fs')
const path = require('node:path')
const { Resvg } = require('@resvg/resvg-js')
const { logo, nativePrimary } = require('../colors')
const { createLogoSvg } = require('../brandArtwork')
const root = path.join(__dirname, '..')
const assets = path.join(root, 'assets')
const svg = createLogoSvg(logo)
const icon = createLogoSvg(logo, true)
const render = (source, width) => new Resvg(source, { fitTo: { mode: 'width', value: width } }).render().asPng()
fs.writeFileSync(path.join(assets, 'printer.svg'), svg)
fs.writeFileSync(path.join(assets, 'printer.png'), render(svg, 512))
fs.writeFileSync(path.join(assets, 'icon.png'), render(icon, 1024))
// Refresh existing native resources without building an APK.
const res = path.join(root, 'android', 'app', 'src', 'main', 'res')
if (fs.existsSync(res)) {
  const nativeColors = path.join(res, 'values', 'colors.xml')
  if (fs.existsSync(nativeColors)) {
    const xml = fs.readFileSync(nativeColors, 'utf8')
    fs.writeFileSync(nativeColors, xml.replace(/(<color name="colorPrimary">)[^<]*(<\/color>)/, `$1${nativePrimary}$2`))
  }
  for (const [density, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
    const drawable = path.join(res, 'drawable-' + density)
    const mipmap = path.join(res, 'mipmap-' + density)
    fs.mkdirSync(drawable, { recursive: true })
    fs.mkdirSync(mipmap, { recursive: true })
    fs.writeFileSync(path.join(drawable, 'splashscreen_logo.png'), render(svg, Math.round(90 * scale)))
    for (const name of ['ic_launcher', 'ic_launcher_foreground']) {
      const oldWebp = path.join(mipmap, name + '.webp')
      if (fs.existsSync(oldWebp)) fs.unlinkSync(oldWebp)
      fs.writeFileSync(path.join(mipmap, name + '.png'), render(icon, Math.round((name.endsWith('foreground') ? 108 : 48) * scale)))
    }
  }
}
console.log('Updated logo SVG, app icon and native splash assets.')

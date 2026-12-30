import colors from './colors'
import { createLogoSvg } from './brandArtwork'
export const testPage = t => `<!doctype html>
<html lang="${t.locale}" dir="${t.direction}">
  <head>
    <meta charset="utf-8">
    <style>
      body { margin: 10%; font-family: sans-serif; }
      svg { width: 100%; }
      p { margin-top: 24pt; }
    </style>
  </head>
  <body>
    <div style="width:100px;height:100px">${createLogoSvg(colors.logo).replace('width="1024" height="1024"', 'width="100" height="100"')}</div>
    <h1>Dell Print</h1>
    <h2>${t('testPage')}</h2>
    <svg viewBox="0 0 400 72" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="72" fill="${colors.testPage.cyan}" />
      <rect x="100" width="100" height="72" fill="${colors.testPage.magenta}" />
      <rect x="200" width="100" height="72" fill="${colors.testPage.yellow}" />
      <rect x="300" width="100" height="72" fill="${colors.testPage.black}" />
    </svg>
    ${[10, 14, 20].map(size =>
      `<p style="font-size:${size}pt">${size} pt — ${t.locale === 'en' ? 'The quick brown fox jumps over the lazy dog.' : t('testHint')} 0123456789</p>`
    ).join('')}
  </body>
</html>`

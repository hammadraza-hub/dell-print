const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const catalogs = require('../localization/catalogs')
const root = path.resolve(__dirname, '..')
const placeholders = value => (value.match(/{{\w+}}/g) || []).sort()

async function check() {
  const { languages, resolveLocale, searchLanguages, localeKey, readPreference } = await import('../languages.js')
  const { translator } = await import('../localization/translator.js')
  const config = require('../app.config')({ config: require('../app.json').expo })
  const en = catalogs.en()
  const keys = Object.keys(en).sort()
  const ids = languages.map(language => language.id)
  assert.equal(new Set(ids).size, 31)
  assert.deepEqual(Object.keys(catalogs).sort(), [...ids].sort())
  assert.deepEqual(Object.keys(config.locales).sort(), [...ids].sort())
  for (const { id, name } of languages) {
    const messages = catalogs[id]()
    const t = translator(id)
    assert.equal(t.locale, id)
    assert.equal(t.rtl, ['ar', 'ur', 'fa'].includes(id))
    assert.equal(resolveLocale([id]), id)
    assert.equal(searchLanguages(id, t('system'))[0].id, id)
    assert.ok(searchLanguages(name, t('system')).some(row => row.id === id))
    assert.deepEqual(Object.keys(messages).sort(), keys, id)
    for (const key of keys) {
      const value = messages[key]
      assert.ok(typeof value === 'string' && value.trim(), id + ' missing ' + key)
      assert.deepEqual(placeholders(value), placeholders(en[key]), id + ' placeholder ' + key)
      assert.equal(t(key), value)
    }
    assert.ok(t('connect', { service: 'Gmail' }).includes('Gmail'))
    assert.ok(t.date(new Date(2027, 0, 1), { year: 'numeric', month: 'long' }))
    assert.ok(t.number(123))
    assert.equal(config.locales[id].ios.NSCameraUsageDescription, t('cameraPermission'))
    assert.equal(config.locales[id].ios.NSContactsUsageDescription, t('contactPermission'))
  }
  for (const file of fs.readdirSync(root).filter(name => /\.jsx?$/.test(name))) {
    const source = fs.readFileSync(path.join(root, file), 'utf8')
    for (const [, key] of source.matchAll(/\bt\(['"]([^'"]+)['"]/g)) {
      assert.ok(Object.hasOwn(en, key), file + ' unknown translation ' + key)
    }
  }
  const source = fs.readFileSync(path.join(root, 'HomeScreen.jsx'), 'utf8')
  for (const [, title, hint] of source.matchAll(/title: '(\w+)', detail: '(\w+)'/g)) {
    assert.ok(en[title] && en[hint], title)
  }
  for (const group of ['birthday', 'kids', 'planners', 'games', 'nature', 'flowers', 'animals', 'school', 'food', 'travel', 'holidays']) {
    for (let i = 0; i < 10; ++i) assert.ok(en[group + i], group + i)
  }
  assert.equal(resolveLocale(['zh_Hant_TW', 'vi-VN']), 'zh-Hant')
  for (const [tag, expected] of Object.entries({
    'tl-PH': 'fil', 'fil-PH': 'fil', 'ms-MY': 'ms', 'it-IT': 'it', 'ko-KR': 'ko',
    'th-TH': 'th', 'fa-IR': 'fa', 'nl-NL': 'nl', 'pl-PL': 'pl', 'uk-UA': 'uk',
    'zh-HK': 'zh-Hant', 'zh-MO': 'zh-Hant', 'zh-TW': 'zh-Hant', 'zh_TW_#Hans': 'zh-Hans',
    'zh-Hant-CN': 'zh-Hant', 'ta-IN': 'ta', 'te-IN': 'te', 'mr-IN': 'mr', 'ha-NG': 'ha', 'sw-KE': 'sw',
  })) assert.equal(resolveLocale(['xx', tag]), expected, tag)
  assert.equal(searchLanguages('zh-hant', 'System')[0].id, 'zh-Hant')
  assert.equal(searchLanguages('zh_TW', 'System')[0].id, 'zh-Hant')
  assert.equal(searchLanguages('zh-Hant-TW', 'System')[0].id, 'zh-Hant')
  assert.equal(searchLanguages('tl-PH', 'System')[0].id, 'fil')
  assert.equal(searchLanguages('uk-UA', 'System')[0].id, 'uk')
  assert.deepEqual(searchLanguages('xx-XX', 'System'), [])
  assert.equal(resolveLocale(['zh-CN']), 'zh-Hans')
  assert.equal(resolveLocale(['zh-Hans-TW']), 'zh-Hans')
  assert.equal(resolveLocale(['xx', 'pt-BR']), 'pt')
  assert.equal(resolveLocale(['in-ID']), 'id')
  assert.equal(resolveLocale(['fr-CA']), 'fr')
  assert.equal(translator('xx')('settings'), en.settings)
  assert.equal(searchLanguages('espanol', 'System')[0].id, 'es')
  const data = new Map()
  const storage = { getItem: async key => data.get(key), setItem: async (key, value) => data.set(key, value) }
  assert.equal(await readPreference(storage), null)
  for (const [country, expected] of Object.entries({ PK: 'ur', MY: 'ms', PH: 'fil' })) {
    data.delete(localeKey)
    data.set('dellPrint.country', country)
    assert.equal(await readPreference(storage), expected)
    assert.equal(data.get(localeKey), expected)
  }
  for (const choice of ['system', ...ids]) {
    data.set(localeKey, choice)
    assert.equal(await readPreference(storage), choice)
  }
  console.log(ids.length + ' locales, ' + keys.length + ' messages each. Localization checks passed.')
}
check().catch(error => { console.error(error); process.exitCode = 1 })

import { errorMessage } from './errors.js'
import { languageFor } from '../languages.js'
import catalogs from './catalogs.js'

const english = catalogs.en()
export function translator(locale) {
  const language = languageFor(locale) ?? languageFor('en')
  const messages = catalogs[language.id]()
  const formatLocale = { 'pt': 'pt-BR', 'es': 'es-ES', 'pcm': 'pcm-NG' }[language.id] || language.id
  const formats = new Map()
  function date(value, options = {}) {
    const key = JSON.stringify(options)
    if (!formats.has(key)) formats.set(key, new Intl.DateTimeFormat(formatLocale, { calendar: 'gregory', ...options }))
    const time = new Date(value)
    return Number.isFinite(time.getTime()) ? formats.get(key).format(time) : ''
  }
  const numbers = new Intl.NumberFormat(formatLocale, { useGrouping: false })
  function t(key, params) {
    const template = messages[key] ?? english[key] ?? key
    if (!params) return template
    return template.replace(/{{(\w+)}}/g, (_, name) => {
      const value = params[name]
      return typeof value === 'number' ? numbers.format(value) : String(value ?? '')
    })
  }
  const rtl = Boolean(language.rtl)
  return Object.assign(t, {
    locale: language.id, rtl, direction: rtl ? 'rtl' : 'ltr', date,
    has: key => Object.prototype.hasOwnProperty.call(english, key),
    error: (error, fallback) => errorMessage(t, error, fallback),
    number: value => numbers.format(value),
    mirror: rtl ? { transform: [{ scaleX: -1 }] } : null,
  })
}

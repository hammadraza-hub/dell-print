// Language IDs are independent of the illustrative flags and legacy country choices.
export const languages = [
  { id: 'en', name: 'English', flag: '🇺🇸', aliases: 'English US USA United States UK' },
  { id: 'zh-Hans', name: '简体中文', flag: '🇨🇳', aliases: 'Mandarin Simplified Chinese China CN 中文 普通话' },
  { id: 'hi', name: 'हिन्दी', flag: '🇮🇳', aliases: 'Hindi हिंदी India भारत IN' },
  { id: 'es', name: 'Español', flag: '🇪🇸', aliases: 'Spanish Spain España ES' },
  { id: 'ar', name: 'العربية', flag: '🇸🇦', aliases: 'Arabic Saudi Arabia السعودية SA', rtl: true },
  { id: 'fr', name: 'Français', flag: '🇫🇷', aliases: 'French France FR' },
  { id: 'bn', name: 'বাংলা', flag: '🇧🇩', aliases: 'Bengali Bangla Bangladesh বাংলাদেশ BD' },
  { id: 'pt', name: 'Português', flag: '🇧🇷', aliases: 'Portuguese Portugal Brazil Brasil BR' },
  { id: 'id', name: 'Bahasa Indonesia', flag: '🇮🇩', aliases: 'Indonesian Indonesia ID' },
  { id: 'ur', name: 'اردو', flag: '🇵🇰', aliases: 'Urdu Pakistan پاکستان PK', rtl: true },
  { id: 'ru', name: 'Русский', flag: '🇷🇺', aliases: 'Russian Russia Россия RU' },
  { id: 'de', name: 'Deutsch', flag: '🇩🇪', aliases: 'German Germany Deutschland DE' },
  { id: 'ja', name: '日本語', flag: '🇯🇵', aliases: 'Japanese Japan 日本 JP' },
  { id: 'pcm', name: 'Naijá', flag: '🇳🇬', aliases: 'Nigerian Pidgin Nigeria NG' },
  { id: 'vi', name: 'Tiếng Việt', flag: '🇻🇳', aliases: 'Vietnamese Vietnam Việt Nam VN' },
  { id: 'tr', name: 'Türkçe', flag: '🇹🇷', aliases: 'Turkish Türkiye Turkey TR' },
  { id: 'fil', name: 'Filipino', flag: '🇵🇭', aliases: 'Philippines Pilipinas Tagalog TL PH' },
  { id: 'ms', name: 'Bahasa Melayu', flag: '🇲🇾', aliases: 'Malay Malaysia MY' },
  { id: 'it', name: 'Italiano', flag: '🇮🇹', aliases: 'Italian Italy Italia IT' },
  { id: 'ko', name: '한국어', flag: '🇰🇷', aliases: 'Korean South Korea 대한민국 KR' },
  { id: 'th', name: 'ไทย', flag: '🇹🇭', aliases: 'Thai Thailand ภาษาไทย ประเทศไทย TH' },
  { id: 'fa', name: 'فارسی', flag: '🇮🇷', aliases: 'Persian Farsi Iran ایران IR', rtl: true },
  { id: 'nl', name: 'Nederlands', flag: '🇳🇱', aliases: 'Dutch Netherlands Nederland Holland NL' },
  { id: 'pl', name: 'Polski', flag: '🇵🇱', aliases: 'Polish Poland Polska PL' },
  { id: 'uk', name: 'Українська', flag: '🇺🇦', aliases: 'Ukrainian Ukraine Україна UA' },
  { id: 'zh-Hant', name: '繁體中文', flag: '🇹🇼', aliases: 'Traditional Chinese Taiwan Hong Kong Macao 中文 台灣 臺灣 香港 澳門 TW HK MO' },
  { id: 'ta', name: 'தமிழ்', flag: '🇮🇳', aliases: 'Tamil India Tamil Nadu தமிழ்நாடு IN' },
  { id: 'te', name: 'తెలుగు', flag: '🇮🇳', aliases: 'Telugu India Andhra Pradesh Telangana IN' },
  { id: 'mr', name: 'मराठी', flag: '🇮🇳', aliases: 'Marathi India Maharashtra महाराष्ट्र IN' },
  { id: 'ha', name: 'Hausa', flag: '🇳🇬', aliases: 'Hausa Harshen Hausa Nigeria Niger NG' },
  { id: 'sw', name: 'Kiswahili', flag: '🇰🇪', aliases: 'Swahili Kenya Tanzania KE' },
]

export const languageFor = id => languages.find(language => language.id === id)

function localeFromTag(tag) {
  const [base, ...parts] = tag.trim().toLowerCase().split(/[-_#]/)
  if (base === 'zh') {
    // A specified script takes precedence over the region (including Android zh_TW_#Hans).
    if (parts.includes('hant')) return 'zh-Hant'
    if (parts.includes('hans')) return 'zh-Hans'
    return parts.some(part => ['tw', 'hk', 'mo'].includes(part)) ? 'zh-Hant' : 'zh-Hans'
  }
  if (base === 'in') return 'id'
  if (base === 'tl') return 'fil'
  return languageFor(base)?.id
}

export function resolveLocale(tags) {
  for (const tag of tags) {
    if (typeof tag !== 'string') continue
    const locale = localeFromTag(tag)
    if (locale) return locale
  }
  return 'en'
}

const legacy = { US: 'en', IN: 'hi', ZA: 'en', PH: 'fil', MY: 'ms', SA: 'ar', DE: 'de', FR: 'fr', JP: 'ja', SG: 'en', NG: 'pcm', PK: 'ur' }
export const localeKey = 'dellPrint.locale'
export async function readPreference(storage) {
  const id = await storage.getItem(localeKey)
  if (id === 'system' || languageFor(id)) return id
  const code = await storage.getItem('dellPrint.country')
  if (!Object.prototype.hasOwnProperty.call(legacy, code)) return null
  const locale = legacy[code]
  await storage.setItem(localeKey, locale).catch(() => {})
  return locale
}

const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function searchLanguages(query, systemLabel) {
  const term = normalize(query.trim())
  const exact = /^[a-z]{2,3}[-_]([a-z]{4}[-_])?([a-z]{2}|[a-z]{4})$/.test(term) ? localeFromTag(term) : null
  if (exact) return [languageFor(exact)]
  return [{ id: 'system', name: systemLabel, aliases: 'System default' }, ...languages]
    .filter(({ id, name, aliases }) => id.toLowerCase() === term || normalize(name + ' ' + aliases).includes(term))
    .sort((a, b) => Number(b.id.toLowerCase() === term) - Number(a.id.toLowerCase() === term))
}

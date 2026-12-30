export const countries = [
  { code: 'US', flag: '🇺🇸', name: 'United States', language: 'en', aliases: 'USA English' },
  { code: 'IN', flag: '🇮🇳', name: 'India', language: 'hi', aliases: 'Hindi हिन्दी हिंदी भारत' },
  { code: 'ZA', flag: '🇿🇦', name: 'South Africa', language: 'en', aliases: 'English' },
  { code: 'PH', flag: '🇵🇭', name: 'Philippines', language: 'fil', aliases: 'Filipino Tagalog Pilipinas' },
  { code: 'MY', flag: '🇲🇾', name: 'Malaysia', language: 'ms', aliases: 'Malay Bahasa Melayu' },
  { code: 'SA', flag: '🇸🇦', name: 'Saudi Arabia', language: 'ar', aliases: 'Arabic العربية السعودية' },
  { code: 'DE', flag: '🇩🇪', name: 'Germany', language: 'de', aliases: 'German Deutsch Deutschland' },
  { code: 'FR', flag: '🇫🇷', name: 'France', language: 'fr', aliases: 'French Français' },
  { code: 'JP', flag: '🇯🇵', name: 'Japan', language: 'ja', aliases: 'Japanese 日本語' },
  { code: 'SG', flag: '🇸🇬', name: 'Singapore', language: 'en', aliases: 'English' },
  { code: 'NG', flag: '🇳🇬', name: 'Nigeria', language: 'en', aliases: 'English' },
  { code: 'PK', flag: '🇵🇰', name: 'Pakistan', language: 'ur', aliases: 'Urdu اردو پاکستان' },
]

const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function searchCountries(query) {
  const term = normalize(query.trim())
  return countries.filter(({ code, name, aliases }) =>
    code.toLowerCase() === term || normalize(name + ' ' + aliases).includes(term)
  )
}

export function countryFor(code) {
  return countries.find(country => country.code === code) ?? countries[0]
}

export const messages = {
  en: { description: 'Check your printer’s colors and text clarity.', print: 'Print test page', opening: 'Opening…', settings: 'Settings', error: 'Could not open print options' },
  hi: { description: 'प्रिंटर के रंग और अक्षरों की स्पष्टता जाँचें।', print: 'टेस्ट पेज प्रिंट करें', opening: 'खुल रहा है…', settings: 'सेटिंग्स', error: 'प्रिंट विकल्प नहीं खुल सके' },
  fil: { description: 'Suriin ang kulay at linaw ng teksto sa print.', print: 'Mag-print ng test page', opening: 'Binubuksan…', settings: 'Mga setting', error: 'Hindi mabuksan ang mga opsyon sa pag-print' },
  ms: { description: 'Semak warna dan kejelasan teks cetakan anda.', print: 'Cetak halaman ujian', opening: 'Membuka…', settings: 'Tetapan', error: 'Pilihan cetakan tidak dapat dibuka' },
  ar: { description: 'تحقق من ألوان الطباعة ووضوح النص.', print: 'طباعة صفحة اختبار', opening: 'جارٍ الفتح…', settings: 'الإعدادات', error: 'تعذر فتح خيارات الطباعة' },
  de: { description: 'Prüfe die Farben und die Lesbarkeit des Ausdrucks.', print: 'Testseite drucken', opening: 'Wird geöffnet…', settings: 'Einstellungen', error: 'Druckoptionen konnten nicht geöffnet werden' },
  fr: { description: 'Vérifiez les couleurs et la netteté du texte.', print: 'Imprimer une page de test', opening: 'Ouverture…', settings: 'Paramètres', error: 'Impossible d’ouvrir les options d’impression' },
  ja: { description: '印刷の色と文字の鮮明さを確認します。', print: 'テストページを印刷', opening: '開いています…', settings: '設定', error: '印刷オプションを開けませんでした' },
  ur: { description: 'پرنٹر کے رنگ اور تحریر کی وضاحت چیک کریں۔', print: 'ٹیسٹ صفحہ پرنٹ کریں', opening: 'کھل رہا ہے…', settings: 'ترتیبات', error: 'پرنٹ کے اختیارات نہیں کھل سکے' },
}

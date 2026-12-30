import { useTranslation } from './localization'
import { useEffect, useRef, useState } from 'react'
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import colors from './colors'
import { clearHistory, readHistory, subscribeHistory } from './printHistory'

function Icon({ name, size = 24, color = colors.history.heading }) {
  const paths = {
    refresh: 'M20 8a9 9 0 1 0 1 7M20 3v6h-6',
    delete: 'M3 5h13M6 5V3h7v2M5 8v12h9V8M18 9h4m-4 5h3m-3 5h2',
    history: 'M4 12a8 8 0 1 1 3 6M1 12l3 3 3-3M12 7v6l4 2',
    check: 'm5 12 4 4 10-10',
  }
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d={paths[name]} stroke={color} strokeWidth={name === 'history' ? 2.5 : 2}
      strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
}

export default function HistoryScreen({ onOpenFiles, hasFiles }) {
  const t = useTranslation()
  const [items, setItems] = useState([])
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState(null)
  const [deleted, setDeleted] = useState(false)
  const timer = useRef(null)
  const alive = useRef(true)

  async function refresh() {
    setBusy(true)
    try {
      const next = await readHistory()
      if (alive.current) { setItems(next); setError(null) }
    } catch { if (alive.current) setError('retry') }
    finally { if (alive.current) setBusy(false) }
  }
  useEffect(() => {
    alive.current = true
    refresh()
    const unsubscribe = subscribeHistory(next => { if (alive.current) setItems(next) })
    return () => { alive.current = false; unsubscribe(); clearTimeout(timer.current) }
  }, [])

  async function remove() {
    setBusy(true)
    try {
      await clearHistory()
      if (!alive.current) return
      setItems([])
      setDeleted(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setDeleted(false), 2500)
    } catch { Alert.alert(t('history'), t('retry')) }
    finally { if (alive.current) setBusy(false) }
  }
  function confirmDelete() {
    if (!items.length) return
    Alert.alert(t('deleteHistory'), t('keepFiles'), [
      { text: t('cancel'), style: 'cancel' }, { text: t('delete'), style: 'destructive', onPress: remove },
    ])
  }
  return (
    <View style={s.screen}>
      <View style={s.header}>
        <Text accessibilityRole="header" style={s.title}>{t('history')}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t('refresh')} disabled={busy} onPress={refresh} style={s.action}><Icon name="refresh" /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t('deleteHistory')} disabled={busy || !items.length} onPress={confirmDelete} style={s.action}><Icon name="delete" /></Pressable>
      </View>
      {hasFiles && <Pressable accessibilityRole="button" onPress={onOpenFiles} style={s.filesButton}><Text style={s.filesText}>{t('current')}</Text></Pressable>}
      {items.length ? (
        <ScrollView contentContainerStyle={s.list}>
          <Text style={s.note}>{t('historyHint')}</Text>
          {items.map(item => <View style={s.item} key={item.id}>
            <Icon name="history" color={colors.history.icon} />
            <View style={s.itemText}><Text style={s.fileName}>{item.titleKey && t.has(item.titleKey) ? t(item.titleKey) : item.title}</Text>
              <Text style={s.date}>{t.date(item.created, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · {item.transport === 'usb' ? t('usbSent') : t('dialog')}</Text>
            </View>
          </View>)}
        </ScrollView>
      ) : (
        <View style={s.empty}>
          <Icon name="history" size={53} color={colors.history.icon} />
          <Text style={s.emptyTitle}>{busy ? t('loading') : error ? t('unavailable') : t('emptyHistory')}</Text>
          <Text style={s.subtitle}>{t(error || 'historyHint')}</Text>
        </View>
      )}
      {deleted && <View accessibilityLiveRegion="polite" style={s.toast}>
        <View style={s.check}><Icon name="check" color={colors.onAccent} /></View>
        <Text style={s.toastText}>{t('deleted')}</Text>
      </View>}
    </View>
  )
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 59, paddingHorizontal: 14, backgroundColor: colors.history.header },
  title: { color: colors.history.heading, fontWeight: '700', fontSize: 21, flex: 1 },
  action: { width: 42, height: 48, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.history.emptyTitle, marginTop: 22, marginBottom: 8 },
  subtitle: { fontSize: 13, color: colors.history.muted, textAlign: 'center', lineHeight: 20 },
  toast: { position: 'absolute', bottom: 15, left: 15, right: 15, minHeight: 50, borderRadius: 13,
    backgroundColor: colors.history.heading, flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  check: { borderRadius: 8, backgroundColor: colors.history.toastIcon, padding: 3 },
  toastText: { color: colors.onAccent, fontSize: 15, fontWeight: '700' },
  filesButton: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' },
  filesText: { color: colors.files.action, fontWeight: '600' },
  list: { padding: 16, gap: 14, paddingBottom: 80 },
  note: { color: colors.history.muted, fontSize: 12, lineHeight: 18 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.history.icon },
  itemText: { flex: 1, gap: 5 },
  fileName: { color: colors.history.heading, fontSize: 15, fontWeight: '600' },
  date: { color: colors.history.muted, fontSize: 12 },
})

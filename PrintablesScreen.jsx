import { useTranslation } from './localization'
import { memo, useRef, useState } from 'react'
import { Alert, FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Print from './printHistory'
import colors from './colors'
import { adjacentCalendar, calendarGroup, calendarSheets, calendarYears, printableCategories } from './printableCatalog'
import { printableHtml } from './printableImage'

function printableTitle(t, item) {
  if (item.year) return t.date(new Date(item.year, item.month, 1), { year: 'numeric', month: 'long' })
  if (item.id.startsWith('year-')) return t.number(Number(item.title))
  if (item.titleKey) return t(item.titleKey)
  return t('preview') + ' · ' + (item.id === 'all-years' ? '2027–2035' : '2027')
}

const Card = memo(function Card({ item, size, onSelect }) {
  const t = useTranslation()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('preview') + ' · ' + printableTitle(t, item)}
      onPress={() => onSelect(item)} style={({ pressed }) => [{ width: size }, pressed && s.pressed]}>
      <Image source={item.image} resizeMethod="resize" resizeMode={item.photo ? 'cover' : 'contain'}
        style={[s.thumbnail, { height: size * (item.photo ? 1 : 1.414) }]} />
      <Text style={s.itemName} numberOfLines={2}>{printableTitle(t, item)}</Text>
    </Pressable>
  )
})

export default function PrintablesScreen({ testPage }) {
  const t = useTranslation()
  const [category, setCategory] = useState(null)
  const [selected, setSelected] = useState(null)
  const [year, setYear] = useState(null)
  const [caption, setCaption] = useState('')
  const [busy, setBusy] = useState(false)
  const printing = useRef(false)
  const { width } = useWindowDimensions()
  const cardWidth = (Math.min(width, 640) - 52) / 3
  const previous = adjacentCalendar(selected, -1)
  const next = adjacentCalendar(selected, 1)

  function close() {
    if (busy) return
    if (selected) {
      setCaption('')
      setYear(category === calendarGroup ? selected.year || null : null)
      setSelected(null)
    } else {
      setYear(null)
      setCategory(null)
    }
  }

  async function printImage() {
    if (printing.current) return
    printing.current = true
    setBusy(true)
    try {
      const html = await printableHtml(selected, caption)
      await Print.printAsync({ html }, selected.titleKey ? { key: selected.titleKey } : printableTitle(t, selected))
    } catch (error) {
      if (!/cancel|did not complete/i.test(error.message)) Alert.alert(t('printables'), t('printError'))
    } finally { printing.current = false; setBusy(false) }
  }

  return (
    <View style={[s.screen, { direction: t.direction }]}>
      <FlatList data={printableCategories} keyExtractor={group => group.id}
        initialNumToRender={4} windowSize={3} maxToRenderPerBatch={3}
        contentContainerStyle={s.content} showsVerticalScrollIndicator={false}
        renderItem={({ item: group }) => (
          <View style={s.category} key={group.id}>
            <View style={s.headingRow}>
              <Text accessibilityRole="header" style={s.heading}>{t(group.id)}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('seeAll') + ' · ' + t(group.id)}
                onPress={() => setCategory(group)} style={s.seeButton}>
                <Text style={s.seeAll}>{t('seeAll')} ({t.number(group.items.length)})</Text>
              </Pressable>
            </View>
            <View style={s.row}>{(group.highlights || group.items.slice(0, 3)).map(item =>
              <Card key={item.id} item={item} size={cardWidth} onSelect={setSelected} />)}</View>
          </View>
        )}
        ListFooterComponent={
          <Pressable accessibilityRole="button" style={s.testButton} onPress={() => setCategory({ id: 'testPage', test: true })}>
            <Text style={s.seeAll}>{t('testPage')}</Text>
          </Pressable>
        } />
      <Modal visible={!!category || !!selected} animationType="slide" onRequestClose={close}>
        <SafeAreaView style={[s.screen, { direction: t.direction }]}>
          <View style={s.modalHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('back')} disabled={busy}
              onPress={close} style={s.back}>
              <Text style={[s.backText, t.mirror]}>‹</Text>
            </Pressable>
            <Text numberOfLines={2} style={s.modalTitle}>{selected ? printableTitle(t, selected) : category && t(category.id)}</Text>
          </View>
          {selected ? (
            <>
              {(previous || next) && (
                <View style={s.monthBar}>
                  <Pressable accessibilityRole="button" disabled={busy || !previous} onPress={() => setSelected(previous)}>
                    <Text style={[s.dateButton, !previous && s.pressed]}>{t('previous')}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" disabled={busy || !next} onPress={() => setSelected(next)}>
                    <Text style={[s.dateButton, !next && s.pressed]}>{t('next')}</Text>
                  </Pressable>
                </View>
              )}
              {selected.personalize && <TextInput accessibilityLabel={t('caption')} style={s.caption} editable={!busy}
                placeholder={t('caption')} placeholderTextColor={c.muted} maxLength={42} value={caption} onChangeText={setCaption} />}
              <Image key={selected.id} source={selected.image} accessibilityLabel={printableTitle(t, selected)}
                resizeMode="contain" resizeMethod="resize" style={s.preview} />
              {!!caption.trim() && <Text style={s.message}>{caption.trim()}</Text>}
              <Pressable accessibilityRole="button" disabled={busy} onPress={printImage} style={[s.printButton, busy && s.pressed]}>
                <Text style={s.printText}>{busy ? t('opening') : t('printSave')}</Text>
              </Pressable>
            </>
          ) : category?.test ? testPage : (
            <>
              {category === calendarGroup && (
                <View style={s.years}>
                  {[null, ...calendarYears].map(option => (
                    <Pressable key={option || 'yearly'} accessibilityRole="button" accessibilityState={{ selected: option === year }}
                      onPress={() => setYear(option)} style={[s.filter, option === year && s.activeFilter]}>
                      <Text style={[s.filterLabel, option === year && s.activeLabel]}>{option ? t.number(option) : t('yearly')}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              <ScrollView key={year || 'all'} contentContainerStyle={s.allGrid}>
                {(category === calendarGroup ? calendarSheets(year) : category?.items || []).map(item =>
                  <Card key={item.id} item={item} size={cardWidth} onSelect={setSelected} />)}
              </ScrollView>
            </>
          )}
        </SafeAreaView>
      </Modal>
    </View>
  )
}
const c = colors.gallery
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  monthBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18 },
  dateButton: { fontSize: 15, color: c.link, fontWeight: '600', paddingVertical: 12 },
  caption: { marginHorizontal: 18, padding: 12, fontSize: 16, color: c.text, borderWidth: 1, borderColor: c.placeholder, borderRadius: 12 },
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingTop: 8, paddingBottom: 24 },
  category: { marginBottom: 9 },
  headingRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14.5, paddingRight: 14, minHeight: 42 },
  heading: { flex: 1, color: c.text, fontSize: 18, fontWeight: '700', letterSpacing: -0.5 },
  seeButton: { minHeight: 44, justifyContent: 'center', paddingLeft: 8 },
  seeAll: { color: c.link, fontSize: 12.5, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 10.5, paddingHorizontal: 15 },
  thumbnail: { width: '100%', borderRadius: 7, borderColor: c.placeholder, borderWidth: 1, overflow: 'hidden' },
  pressed: { opacity: 0.6 },
  message: { color: c.text, textAlign: 'center', fontSize: 16, marginHorizontal: 16 },
  years: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', maxWidth: 640, alignSelf: 'center',
    justifyContent: 'space-between', paddingHorizontal: 15, rowGap: 8, paddingVertical: 4 },
  filter: { width: '19%', minHeight: 42, justifyContent: 'center', alignItems: 'center', borderColor: c.placeholder, borderWidth: 1, borderRadius: 21 },
  activeFilter: { backgroundColor: c.link, borderColor: c.link },
  filterLabel: { color: c.text, fontSize: 15, fontWeight: '600' },
  activeLabel: { color: colors.onAccent },
  testButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingRight: 18 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  backText: { color: c.text, fontSize: 36 },
  modalTitle: { color: c.text, fontSize: 20, fontWeight: '700', flex: 1 },
  allGrid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 10.5, padding: 15, maxWidth: 640, alignSelf: 'center' },
  itemName: { color: c.text, paddingVertical: 8, fontSize: 12 },
  preview: { flex: 1, width: '100%' },
  printButton: { margin: 20, borderRadius: 12, padding: 16, alignItems: 'center', backgroundColor: c.link },
  printText: { color: colors.onAccent, fontWeight: '600', fontSize: 16 },
})


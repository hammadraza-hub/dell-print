import { useRef, useState } from 'react'
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Asset } from 'expo-asset'
import { File } from 'expo-file-system'
import * as Print from './printHistory'
import colors from './colors'
import { printableCategories } from './printableCatalog'

export default function PrintablesScreen({ testPage }) {
  const [category, setCategory] = useState(null)
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const printing = useRef(false)
  const { width } = useWindowDimensions()
  const cardWidth = (Math.min(width, 640) - 38) / 3

  async function printImage() {
    if (printing.current) return
    printing.current = true
    setBusy(true)
    try {
      const asset = await Asset.fromModule(selected.image).downloadAsync()
      const base64 = await new File(asset.localUri || asset.uri).base64()
      await Print.printAsync({ html: `<!doctype html><html><body style="margin:0">
        <img style="width:100%;height:96vh;object-fit:contain" src="data:image/jpeg;base64,${base64}" />
        </body></html>` }, selected.title)
    } catch (error) {
      if (!/cancel|did not complete/i.test(error.message)) Alert.alert('Printables', 'Could not open this image for printing. Please try again.')
    } finally { printing.current = false; setBusy(false) }
  }

  function Card({ item, size = cardWidth }) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={'Preview ' + item.title}
        onPress={() => setSelected(item)} style={({ pressed }) => [{ width: size }, pressed && s.pressed]}>
        <Image source={item.image} resizeMode="cover" style={[s.thumbnail, { height: size * 1.43 }]} />
      </Pressable>
    )
  }

  return (
    <View style={s.screen}>
      <View style={s.banner} accessible accessibilityLabel="Promotional space">
        <View style={s.placeholderIcon} />
        <View style={s.placeholderLine} />
        <View style={s.placeholderButton} />
      </View>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {printableCategories.map(group => (
          <View style={s.category} key={group.id}>
            <View style={s.headingRow}>
              <Text accessibilityRole="header" style={s.heading}>{group.title}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={'See all ' + group.title}
                onPress={() => setCategory(group)} style={s.seeButton}>
                <Text style={s.seeAll}>See all({group.items.length})</Text>
              </Pressable>
            </View>
            <View style={s.row}>{group.items.slice(0, 3).map(item => <Card key={item.id} item={item} />)}</View>
          </View>
        ))}
        <Text style={s.credit}>Sample photos from Unsplash</Text>
        <Pressable accessibilityRole="button" style={s.testButton} onPress={() => setCategory({ title: 'Printer test page', test: true })}>
          <Text style={s.seeAll}>Printer test page</Text>
        </Pressable>
      </ScrollView>
      <Modal visible={!!category || !!selected} animationType="slide" onRequestClose={() => {
        if (!busy) selected ? setSelected(null) : setCategory(null)
      }}>
        <SafeAreaView style={s.screen}>
          <View style={s.modalHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back to printables" disabled={busy}
              onPress={() => selected ? setSelected(null) : setCategory(null)} style={s.back}>
              <Text style={s.backText}>‹</Text>
            </Pressable>
            <Text numberOfLines={2} style={s.modalTitle}>{selected?.title || category?.title}</Text>
          </View>
          {selected ? (
            <>
              <Image source={selected.image} resizeMode="contain" style={s.preview} />
              <Pressable accessibilityRole="button" disabled={busy} onPress={printImage} style={[s.printButton, busy && s.pressed]}>
                <Text style={s.printText}>{busy ? 'Opening…' : 'Print / Save as PDF'}</Text>
              </Pressable>
            </>
          ) : category?.test ? testPage : (
            <ScrollView contentContainerStyle={s.allGrid}>
              {category?.items.map(item => <View key={item.id}><Card item={item} /><Text style={[s.itemName, { width: cardWidth }]}>{item.title}</Text></View>)}
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
    </View>
  )
}
const c = colors.gallery
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  banner: { marginHorizontal: 11, height: 49, borderTopWidth: 1.5, borderBottomWidth: 1.5,
    borderColor: c.bannerBorder, flexDirection: 'row', gap: 11, alignItems: 'center', paddingHorizontal: 33 },
  placeholderIcon: { width: 31, height: 22, borderRadius: 6, backgroundColor: c.placeholder },
  placeholderLine: { flex: 1, height: 11, borderRadius: 8, backgroundColor: c.placeholder },
  placeholderButton: { width: 53, height: 26, borderRadius: 17, backgroundColor: c.placeholder },
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingTop: 8, paddingBottom: 24 },
  category: { marginBottom: 9 },
  headingRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14.5, paddingRight: 14, minHeight: 42 },
  heading: { flex: 1, color: c.text, fontSize: 18, fontWeight: '700', letterSpacing: -0.5 },
  seeButton: { minHeight: 44, justifyContent: 'center', paddingLeft: 8 },
  seeAll: { color: c.link, fontSize: 12.5, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 10.5, paddingLeft: 15 },
  thumbnail: { width: '100%', borderRadius: 7, backgroundColor: c.placeholder },
  pressed: { opacity: 0.6 },
  credit: { color: c.muted, textAlign: 'center', marginTop: 15, fontSize: 11 },
  testButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingRight: 18 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  backText: { color: c.text, fontSize: 36 },
  modalTitle: { color: c.text, fontSize: 20, fontWeight: '700', flex: 1 },
  allGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10.5, padding: 15, maxWidth: 640, alignSelf: 'center' },
  itemName: { color: c.text, paddingVertical: 8, fontSize: 12 },
  preview: { flex: 1, width: '100%' },
  printButton: { margin: 20, borderRadius: 12, padding: 16, alignItems: 'center', backgroundColor: c.link },
  printText: { color: colors.onAccent, fontWeight: '600', fontSize: 16 },
})


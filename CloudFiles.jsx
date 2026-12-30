import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { connectGoogle, importCloud, listAttachments, listCloud } from './cloudDocuments'
import colors from './colors'

export default function CloudFiles({ service, Action, busy, run, pick, setProgress, onFiles }) {
  const mail = service === 'email'
  const provider = mail ? 'Gmail' : 'Google Drive'
  const [account, setAccount] = useState(null)
  const [search, setSearch] = useState('')
  const [results, setResults] = useState(null)
  const [message, setMessage] = useState(null)
  const closed = useRef(false)
  useEffect(() => {
    closed.current = false
    return () => { closed.current = true }
  }, [])

  async function browse(user, query, page) {
    setProgress('Loading ' + provider + '…')
    const data = await listCloud(service, user, query, page)
    if (closed.current) return
    setResults({ ...data, query, items: page ? [...results.items, ...data.items] : data.items })
    setMessage(null)
  }

  async function connect() {
    const user = await connectGoogle(service)
    if (!user || closed.current) return
    setAccount(user)
    await browse(user, '')
  }

  async function disconnect() {
    await account.signOut()
    setAccount(null)
    setResults(null)
    setMessage(null)
    setSearch('')
  }

  async function open(item) {
    if (item.isMail) {
      setProgress('Looking for attachments…')
      const items = await listAttachments(account, item.id)
      if (!closed.current) setMessage({ name: item.name, items })
    } else {
      setProgress('Downloading file…')
      const file = await importCloud(account, item)
      if (!closed.current) onFiles([file])
    }
  }

  const list = message || results
  return (
    <>
      {!account ? (
        <>
          <Text style={s.body}>{mail
            ? 'Connect Gmail to find PDF, JPEG and PNG attachments. This asks for read-only access to your mailbox.'
            : 'Connect Google Drive to find PDFs, images and Google documents. This asks for read-only access to your Drive.'}</Text>
          <Action label={'Connect ' + provider} disabled={busy} onPress={() => run(connect)} />
          <Text style={s.body}>You can also share a PDF, JPEG or PNG from {mail ? 'your email app' : 'Drive'} to Print Studio, or choose a file below.</Text>
          <Action label="Choose file" secondary disabled={busy} onPress={() => run(pick)} />
        </>
      ) : (
        <>
          <View style={s.heading}>
            <Text style={s.account} numberOfLines={1}>{account.email}</Text>
            <Action label="Sign out" secondary disabled={busy} onPress={() => run(disconnect)} />
          </View>
          {message ? (
            <>
              <Action label="Back to messages" secondary disabled={busy} onPress={() => setMessage(null)} />
              <Text style={s.title}>{message.name}</Text>
            </>
          ) : (
            <>
              <TextInput style={s.input} value={search} onChangeText={setSearch} editable={!busy}
                placeholder={mail ? 'Sender, subject or filename' : 'File name'} placeholderTextColor={colors.files.placeholder}
                autoCapitalize="none" autoCorrect={false} accessibilityLabel={'Search ' + provider}
                returnKeyType="search" onSubmitEditing={() => run(() => browse(account, search.trim()))} />
              <Action label={search.trim() ? 'Search' : 'Refresh'} disabled={busy} onPress={() => run(() => browse(account, search.trim()))} />
            </>
          )}
          {list?.items.length === 0 && <Text style={s.body}>No matching printable files found.</Text>}
          {list?.items.map(item => (
            <Pressable accessibilityRole="button" disabled={busy} key={item.id} style={s.item}
              onPress={() => run(() => open(item))}>
              <Text style={s.title} numberOfLines={2}>{item.name}</Text>
              <Text style={s.body} numberOfLines={1}>{item.detail || (item.isMail ? 'View attachments' :
                item.mimeType.startsWith('application/vnd.google-apps.') ? 'Import as PDF' : 'Open in Files')}</Text>
            </Pressable>
          ))}
          {list?.next && <Action label="Load more" secondary disabled={busy} onPress={() => run(() => browse(account, results.query, results.next))} />}
        </>
      )}
    </>
  )
}

const s = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  account: { flex: 1, fontSize: 14, color: colors.files.body },
  body: { fontSize: 15, lineHeight: 22, color: colors.files.body },
  title: { color: colors.files.title, fontSize: 16, fontWeight: '600' },
  input: { padding: 12, fontSize: 16, color: colors.files.input, borderWidth: 1, borderColor: colors.files.border, borderRadius: 12 },
  item: { padding: 12, borderRadius: 12, backgroundColor: colors.files.secondaryBackground, gap: 6 },
})

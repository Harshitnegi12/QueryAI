import { useNavigate } from 'react-router'
import { useDashboard } from '../api/dashboard.js'
import { useTables } from '../api/data.js'
import { useHistory } from '../api/history.js'
import { capitalise } from '../data/format.js'
import { pagesFor, PROFILE_PAGE } from '../data/pages.js'
import { useDataset } from '../stores/datasetStore.js'
import { usePanel } from '../stores/panelStore.js'
import { useAskInChat } from './useAskInChat.js'

const PER_GROUP = 4

/**
 * Everything in the app that matches the typed text, in groups.
 * Without text it offers the pages and the example questions.
 */
export function useSearchItems(text, user) {
  const { words, ideas } = useDataset()
  const { data: sales } = useDashboard({})
  const { data: tables = [] } = useTables()
  const { data: history = [] } = useHistory()
  const navigate = useNavigate()
  const ask = useAskInChat()
  const open = usePanel((state) => state.open)

  const details = (kind, rows = []) => rows.map(({ name }) => ({ name, go: () => open({ kind, name }) }))
  const questions = [...new Set([...ideas, ...history].map(({ question }) => question))]
  const groups = [
    { title: 'Pages', icon: 'home', items: [...pagesFor(user), PROFILE_PAGE].map(({ name, path, icon = 'person' }) => ({ name, icon, go: () => navigate(path) })) },
    { title: capitalise(words.product[1]), icon: 'music', items: details('product', sales?.products), needsText: true },
    { title: capitalise(words.category[1]), icon: 'music', items: details('category', sales?.categories), needsText: true },
    { title: capitalise(words.place[1]), icon: 'pin', items: details('place', sales?.places), needsText: true },
    { title: 'Tables', icon: 'database', items: tables.map(({ name }) => ({ name, go: () => navigate(`/explorer?table=${name}`) })), needsText: true },
    { title: 'Questions', icon: 'chat', items: questions.map((question) => ({ name: question, go: () => ask(question) })) },
  ]

  const typed = text.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const matches = ({ name }) => typed.every((word) => name.toLowerCase().includes(word))
  return groups
    .filter(({ needsText }) => typed.length || !needsText)
    .map(({ title, icon, items }) => ({ title, items: items.filter(matches).slice(0, PER_GROUP).map((item) => ({ icon, ...item })) }))
    .filter(({ items }) => items.length)
}

import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { useHistory } from '../../api/history.js'
import Avatar from '../../components/Avatar.jsx'
import QuestionBox from '../../components/chat/QuestionBox.jsx'
import HelpTips from '../../components/HelpTips.jsx'
import Icon from '../../components/Icon.jsx'
import ModeButton from '../../components/ModeButton.jsx'
import TopRight from '../../components/TopRight.jsx'
import WaitingCount from '../../components/WaitingCount.jsx'
import { formatDateTime } from '../../data/format.js'
import { pagesFor } from '../../data/pages.js'
import { useAskInChat } from '../../hooks/useAskInChat.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useSearch } from '../../stores/searchStore.js'
import DeskLogo from './DeskLogo.jsx'

const IDEAS_SHOWN = 3
const QUESTIONS_SHOWN = 4

/** The frame of every page: an icon rail, a column for questions, then the page. */
export default function Shell({ user, page, pageKey, children }) {
  return (
    <div className="desk-shell">
      <Rail user={user} />
      <QuestionColumn />
      <main key={pageKey} className="desk-main animate-page">
        <Header page={page} />
        {children}
      </main>
    </div>
  )
}

function Rail({ user }) {
  return (
    <nav aria-label="Main" className="desk-rail">
      <div className="desk-home"><DeskLogo to="/dashboard" markOnly /></div>
      {pagesFor(user).map(({ path, name, short, icon }) => (
        <NavLink key={path} to={path} title={name} className="desk-link">
          <Icon name={icon} strokeWidth={1.8} />
          {short}
          {path === '/admin/employees' && <WaitingCount user={user} />}
        </NavLink>
      ))}
      <NavLink to="/profile" className="desk-link desk-last">{user.photo_at ? <Avatar user={user} className="size-7" /> : <Icon name="person" strokeWidth={1.8} />}Profile</NavLink>
    </nav>
  )
}

/** Stays on every page, so a question can be asked from anywhere. */
function QuestionColumn() {
  const { ideas } = useDataset()
  const { data: history = [] } = useHistory()
  const ask = useAskInChat()
  const latest = history.filter((row, index) => history.findIndex(({ question }) => question === row.question) === index)
  return (
    <aside className="desk-column" aria-label="Ask">
      <h2 className="mb-2.5 text-base">Ask in plain English</h2>
      <QuestionBox onAsk={ask} className="desk-question" />
      <h3>Try these</h3>
      {ideas.slice(0, IDEAS_SHOWN).map(({ question }) => (
        <button key={question} type="button" className="desk-idea" onClick={() => ask(question)}>{question}</button>
      ))}
      {latest.length > 0 && (
        <>
          <h3>Your last questions</h3>
          {latest.slice(0, QUESTIONS_SHOWN).map(({ id, question, created_at: time }) => (
            <button key={id} type="button" className="desk-idea" onClick={() => ask(question)}>
              {question}
              <small>{formatDateTime(time)}</small>
            </button>
          ))}
          <Link to="/history" className="btn-link">All my questions</Link>
        </>
      )}
    </aside>
  )
}

function Header({ page }) {
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const openSearch = useSearch((state) => state.open)
  return (
    <>
      <header className="desk-header">
        <div className="min-w-0 flex-1">
          <h1 className="text-[19px]">{page.name}</h1>
          <p className="text-quiet">{page.about}</p>
        </div>
        <div className="flex flex-wrap gap-2 max-lg:order-last max-lg:w-full">
          <button type="button" className="btn btn-quiet" data-tour="search" title="Ctrl K" onClick={openSearch}><Icon name="search" size={18} />Search</button>
          <button type="button" className="btn btn-quiet" aria-expanded={isHelpOpen} onClick={() => setIsHelpOpen(!isHelpOpen)}>{isHelpOpen ? 'Close help' : 'Help'}</button>
          <ModeButton />
        </div>
        <TopRight />
      </header>
      {isHelpOpen && <HelpTips tips={page.help} />}
    </>
  )
}

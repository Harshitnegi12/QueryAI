import { useEffect, useRef, useState } from 'react'
import { useSearchItems } from '../hooks/useSearchItems.js'
import { useSearch } from '../stores/searchStore.js'
import Icon from './Icon.jsx'

/** Ctrl+K finds pages, artists, countries, tables and questions. */
export default function QuickSearch({ user }) {
  const { isOpen, open } = useSearch()

  useEffect(() => {
    const onKeyDown = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      open()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return isOpen ? <SearchDialog user={user} /> : null
}

function SearchDialog({ user }) {
  const close = useSearch((state) => state.close)
  const dialog = useRef(null)
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const groups = useSearchItems(text, user)
  const items = groups.flatMap((group) => group.items)

  useEffect(() => {
    dialog.current.showModal()
  }, [])
  useEffect(() => {
    dialog.current.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const choose = (item) => {
    close()
    item?.go()
  }
  const onKeyDown = (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (!step || !items.length) return
    event.preventDefault()
    setActive((active + step + items.length) % items.length)
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Quick search"
      className="search-dialog"
      onClose={close}
      onClick={(event) => event.target === dialog.current && close()}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (items.length) choose(items[active])
        }}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Icon name="search" />
          <input
            autoFocus
            role="combobox"
            aria-label="Search"
            aria-expanded="true"
            aria-controls="search-items"
            aria-activedescendant={items.length ? `search-item-${active}` : undefined}
            autoComplete="off"
            className="min-h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-quiet"
            placeholder="Find a page, artist, country, table or question"
            value={text}
            onKeyDown={onKeyDown}
            onChange={(event) => {
              setText(event.target.value)
              setActive(0)
            }}
          />
          <button type="button" className="btn-link px-1" onClick={close}>Close</button>
        </div>
        <div id="search-items" role="listbox" aria-label="Results" className="max-h-[min(440px,60dvh)] overflow-y-auto p-2">
          {!items.length && <p className="px-3 py-6 text-center text-quiet">Nothing matches "{text}". Try a shorter word.</p>}
          {groups.map((group) => (
            <div key={group.title} role="group" aria-label={group.title}>
              <p className="px-3 pt-2.5 pb-1 text-[13px] text-quiet">{group.title}</p>
              {group.items.map((item) => {
                const index = items.indexOf(item)
                return (
                  <button
                    key={item.name}
                    id={`search-item-${index}`}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={index === active}
                    className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-medium hover:bg-raised aria-selected:bg-raised"
                    onClick={() => choose(item)}
                  >
                    <span className="text-accent"><Icon name={item.icon} size={18} /></span>
                    <span className="truncate">{item.name}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </form>
    </dialog>
  )
}

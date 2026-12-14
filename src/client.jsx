import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { ProjectCover, MiniCover, coverInk, coverColors, coverIcons, folderTitle } from './ProjectCover'
import { ProjectAppearanceDialog } from './project-appearance'
import { automaticProjectColor } from './project-identity'
import {
  buildBooks, chapterList, matchBook, readCover, writeCover, bookActivity, readPrefs, writePrefs,
  currentSessionId, searchableSessions, relativeTime, categoryList, coverText, sortBooks,
} from './library.mjs'
import { createCopy, conversationCount } from './locales'
import { Modal } from './Modal'
import {
  IconSearch, IconPlus, IconFolderPlus, IconGallery, IconBooks, IconClose, IconChevron, IconPen,
  IconNewChat, IconArchive, IconUnarchive, IconPin, IconPinOff, IconPanel, IconFolder, IconArrowLeft,
  IconChevronDown, IconEyeOff,
} from './icons'
import { registerProjectMenus, projectMenuTarget } from './project-menu.mjs'
import { watchNewProjects, chooseProjectDirectory } from './project-flow.mjs'
import css from './shelf.module.css'
import overlay from './overlays.module.css'

const same = value => value
const CHAPTER_LIMIT = 8
const CHANGE_EVENT = 'dsh-project-bookshelf:change'
const errorMessage = error => error instanceof Error ? error.message : String(error)
const normalizePath = value => String(value ?? '').replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase()

function useCopy(actions) {
  const language = useSyncExternalStore(actions.subscribeLocale, actions.language)
  return useMemo(() => createCopy(language), [language])
}

function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

function formatWhen(t, at, now) {
  const bucket = relativeTime(at, now)
  return t('time.' + bucket.unit, { n: bucket.n })
}

function fullDate(at, language) {
  if (typeof at !== 'number' || !Number.isFinite(at)) return ''
  try {
    return new Date(at).toLocaleString(language.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  } catch { return new Date(at).toLocaleString() }
}

/* ------------------------------------------------------------------ */
/* Sidebar building blocks                                             */
/* ------------------------------------------------------------------ */

function Activity({ activity, copy, compact = false }) {
  const { running, waiting } = activity
  if (!running && !waiting) return null
  const label = [
    running ? copy.t('shelf.runningCount', { n: running }) : '',
    waiting ? copy.t('shelf.waitingCount', { n: waiting }) : '',
  ].filter(Boolean).join(' · ')
  return <span className={css.activity} role="status" aria-label={label} title={label} data-project-activity="">
    {running > 0 && <span className={css.activityItem} data-running="">
      <span className={css.spinner} aria-hidden="true" />{compact ? running : copy.t('shelf.runningCount', { n: running })}
    </span>}
    {waiting > 0 && <span className={css.activityItem} data-waiting="">
      <span className={css.waitingDot} aria-hidden="true" />{compact ? waiting : copy.t('shelf.waitingCount', { n: waiting })}
    </span>}
  </span>
}

function CoverSignal({ activity, showUnread, copy }) {
  if (activity.running > 0 || activity.waiting > 0) return <Activity activity={activity} copy={copy} compact />
  if (showUnread && activity.unread > 0) {
    return <span className={css.signalDot} role="status" aria-label={copy.t('shelf.unread')} title={copy.t('shelf.unread')} />
  }
  return null
}

function NewChapter({ book, actions, useWorkspaceAccess, copy }) {
  const allowed = useWorkspaceAccess(book.id, 'session/create')
  if (!allowed) return null
  return <button type="button" className={css.tocTextButton} title={copy.t('shelf.newSession')}
    onClick={() => actions.start(book.id)}>
    <IconNewChat size={14} /><span>{copy.t('shelf.newSession')}</span>
  </button>
}

function Chapter({ session, archived, current, pinned, status, copy, actions, useContextMenu, renderFactorySlot, language, now }) {
  const { getTriggerProps } = useContextMenu()
  const [error, setError] = useState('')
  const title = session.blank ? copy.t('shelf.blank') : (session.title?.trim() || copy.t('shelf.untitled'))
  const target = session.blank ? undefined : { kind: 'session', value: { sessionId: session.id, displayTitle: title } }
  const pending = !archived && Boolean(status?.pendingInteraction)
  const running = !archived && !pending && Boolean(status?.running ?? session.running)
  const unread = !archived && !pending && !running && Boolean(status?.completionUnread)
  const when = formatWhen(copy.t, session.updatedAt, now)
  const stamp = fullDate(session.updatedAt, language)
  return <div className={css.chapter} data-current={current || undefined} data-chapter-current={current || undefined} data-archived={archived || undefined}>
    <button type="button" className={css.chapterOpen} aria-current={current ? 'true' : undefined}
      aria-disabled={archived || undefined} title={stamp ? title + ' · ' + stamp : title}
      {...getTriggerProps(target)}
      onClick={() => { if (!archived) actions.open(session.id) }}>
      <span className={css.chapterTitle}>{title}</span>
      <span className={css.chapterState}>
        {pending && <span className={css.waitingDot} role="img" aria-label={copy.t('shelf.waiting')} title={copy.t('shelf.waiting')} />}
        {running && <span className={css.spinner} role="img" aria-label={copy.t('shelf.running')} title={copy.t('shelf.running')} />}
        {unread && <span className={css.unreadDot} role="img" aria-label={copy.t('shelf.unread')} title={copy.t('shelf.unread')} />}
        {pinned && <span className={css.pinMark} title={copy.t('shelf.pinned')}><IconPin size={11} /></span>}
        {session.updatedAt !== undefined && <time className={css.chapterTime} dateTime={new Date(session.updatedAt).toISOString()}>{when}</time>}
      </span>
    </button>
    <span className={css.chapterActions}>
      {archived && <button type="button" className={css.rowIconButton} title={copy.t('shelf.restore')}
        aria-label={copy.t('shelf.restore')} onClick={() => { actions.restore(session.id).catch(error => { setError(errorMessage(error)) }) }}>
        <IconUnarchive size={14} />
      </button>}
      {target && renderFactorySlot('contextMenu.button', { target, label: copy.t('shelf.sessionMenu'), size: 'row' })}
    </span>
    {error && <span role="alert" className={css.rowError}>{error}</span>}
  </div>
}

function Highlight({ text, query }) {
  const value = typeof text === 'string' ? text : ''
  const needle = query.trim()
  if (!needle) return value
  const lower = value.toLocaleLowerCase()
  const target = needle.toLocaleLowerCase()
  if (!target || !lower.includes(target)) return value
  const parts = []
  let from = 0
  while (from < value.length) {
    const at = lower.indexOf(target, from)
    if (at === -1) { parts.push(value.slice(from)); break }
    if (at > from) parts.push(value.slice(from, at))
    parts.push(<mark key={at} className={overlay.mark}>{value.slice(at, at + target.length)}</mark>)
    from = at + target.length
  }
  return parts
}

function SearchPalette({ books, sessions, archived, statuses, copy, now, onClose, onOpenBook, onOpenSession, onOpenGallery, onAddProject, onOpenNative, canAdd, searchSessions }) {
  const { t, language } = copy
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [remote, setRemote] = useState({ query: '', status: 'idle', items: [], hasMore: false, failed: false })
  const listRef = useRef(null)
  const needle = query.trim().toLocaleLowerCase()
  const all = useMemo(() => searchableSessions(books, archived), [books, archived])
  const projectMatches = useMemo(() => needle ? books.filter(book => matchBook(book, query)).slice(0, 12) : [], [books, needle, query])
  const localSessions = useMemo(() => needle
    ? all.filter(row => (row.session.title?.trim() || '').toLocaleLowerCase().includes(needle)).slice(0, 12)
    : [], [all, needle])
  const recent = useMemo(() => needle ? [] : all.slice(0, 6), [all, needle])
  const commands = useMemo(() => {
    const list = []
    if (canAdd) list.push({
      id: 'add-project', label: t('shelf.add'), hint: t('shelf.addHint'),
      keywords: 'add project folder new 添加 新建 项目 文件夹', Icon: IconFolderPlus, run: onAddProject,
    })
    list.push({
      id: 'open-gallery', label: t('shelf.gallery'), hint: t('shelf.galleryHint'),
      keywords: 'gallery cover wall 封面墙 浏览 封面', Icon: IconGallery, run: onOpenGallery,
    })
    list.push({
      id: 'native-workspace', label: t('shelf.original'), hint: t('shelf.nativeHint'),
      keywords: 'native original workspace 原版 工作区 切换', Icon: IconPanel, run: onOpenNative,
    })
    return list
  }, [t, canAdd, onAddProject, onOpenGallery, onOpenNative])
  const commandMatches = useMemo(() => needle
    ? commands.filter(command => (command.label + ' ' + command.keywords).toLocaleLowerCase().includes(needle))
    : commands, [commands, needle])

  useEffect(() => {
    const q = query.trim()
    if (!q || q.length < 2) {
      setRemote({ query: q, status: 'idle', items: [], hasMore: false, failed: false })
      return
    }
    const controller = new AbortController()
    let alive = true
    const timer = window.setTimeout(() => {
      setRemote({ query: q, status: 'loading', items: [], hasMore: false, failed: false })
      Promise.resolve(searchSessions(q, controller.signal)).then(result => {
        if (!alive || controller.signal.aborted) return
        setRemote({
          query: q, status: 'ready',
          items: Array.isArray(result?.items) ? result.items : [],
          hasMore: Boolean(result?.hasMore),
          failed: Boolean(result?.failed),
        })
      }).catch(() => {
        if (alive && !controller.signal.aborted) setRemote({ query: q, status: 'error', items: [], hasMore: false, failed: true })
      })
    }, 200)
    return () => { alive = false; window.clearTimeout(timer); controller.abort() }
  }, [query, searchSessions])

  const contentRows = useMemo(() => {
    const q = query.trim()
    if (!q || remote.query !== q || remote.items.length === 0) return []
    const results = []
    const seen = new Set(localSessions.map(row => row.session.id))
    for (const item of remote.items) {
      const id = item?.sessionId
      if (typeof id !== 'string' || seen.has(id) || archived.has(id)) continue
      const session = sessions.byId[id]
      if (!session || session.blank || session.origin === 'subagent' || session.origin === 'side') continue
      const book = books.find(row => row.memberIds.includes(id))
      if (!book) continue
      seen.add(id)
      results.push({ session, book, snippet: typeof item.snippet === 'string' ? item.snippet : '' })
      if (results.length >= 8) break
    }
    return results
  }, [query, remote, localSessions, sessions, books, archived])

  const sections = []
  if (!needle) {
    if (recent.length) sections.push({ id: 'recent', title: t('shelf.recent'), items: recent.map(row => ({ kind: 'session', row })) })
    if (commandMatches.length) sections.push({
      id: 'commands', title: t('shelf.commands'),
      items: commandMatches.map(command => ({ kind: 'command', command })),
    })
  } else {
    if (projectMatches.length) sections.push({ id: 'projects', title: t('shelf.searchProject'), items: projectMatches.map(book => ({ kind: 'book', book })) })
    if (localSessions.length) sections.push({ id: 'sessions', title: t('shelf.searchSession'), items: localSessions.map(row => ({ kind: 'session', row })) })
    if (commandMatches.length) sections.push({
      id: 'commands', title: t('shelf.commands'),
      items: commandMatches.map(command => ({ kind: 'command', command })),
    })
    const currentQuery = remote.query === query.trim()
    const searching = currentQuery && remote.status === 'loading'
    const failed = currentQuery && remote.failed
    if (contentRows.length || searching || failed) sections.push({
      id: 'content', title: t('shelf.searchContent'),
      items: contentRows.map(row => ({ kind: 'content', row })),
      searching,
      failed,
      hasMore: currentQuery && remote.status === 'ready' && remote.hasMore && contentRows.length > 0,
    })
  }
  const flat = sections.flatMap(section => section.items)

  useEffect(() => { setActive(0) }, [query])
  useEffect(() => {
    if (active >= flat.length) setActive(flat.length ? flat.length - 1 : 0)
  }, [active, flat.length])
  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active, flat.length, query])

  function activate(item) {
    if (!item) return
    if (item.kind === 'book') onOpenBook(item.book)
    else if (item.kind === 'command') item.command.run()
    else onOpenSession(item.row.session, item.row.book)
  }
  function onInputKeyDown(event) {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (flat.length) setActive(index => (index + 1) % flat.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (flat.length) setActive(index => (index - 1 + flat.length) % flat.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      activate(flat[active])
    }
  }
  function statusOf(session) {
    const status = statuses.get(session.id)
    if (status?.pendingInteraction) return <span className={css.waitingDot} title={t('shelf.waiting')} />
    if (status?.running) return <span className={css.spinner} title={t('shelf.running')} />
    return null
  }
  function sessionRow(item, index) {
    const { session, book } = item.row
    const title = session.title?.trim() || t('shelf.untitled')
    return <button type="button" key={session.id} id={'bookshelf-search-option-' + index} role="option" className={overlay.paletteRow}
      aria-selected={index === active} data-active={index === active || undefined}
      onMouseMove={() => { if (active !== index) setActive(index) }} onClick={() => activate(item)}>
      <span className={overlay.resultMini} style={coverInk(book.color)}><MiniCover icon={book.icon} /></span>
      <span className={overlay.resultText}>
        <span className={overlay.resultTitle}><Highlight text={title} query={query} /></span>
        {item.kind === 'content' && <span className={overlay.resultSnippet}><Highlight text={item.row.snippet} query={query} /></span>}
        <span className={overlay.resultMeta}>
          {book.name} · {formatWhen(t, session.updatedAt, now)}
        </span>
      </span>
      {statusOf(session)}
    </button>
  }

  let runningIndex = 0
  const rendered = sections.map(section => {
    const start = runningIndex
    runningIndex += section.items.length
    return <div key={section.id} className={overlay.paletteSection}>
      <div className={overlay.paletteSectionTitle}>{section.title}</div>
      {section.items.map((item, offset) => {
        const index = start + offset
        if (item.kind === 'book') {
          const book = item.book
          return <button type="button" key={book.key} id={'bookshelf-search-option-' + index} role="option" className={overlay.paletteRow}
            aria-selected={index === active} data-active={index === active || undefined}
            onMouseMove={() => { if (active !== index) setActive(index) }} onClick={() => activate(item)}>
            <span className={overlay.resultMini} style={coverInk(book.color)}><MiniCover icon={book.icon} /></span>
            <span className={overlay.resultText}>
              <span className={overlay.resultTitle}><Highlight text={book.name} query={query} /></span>
              <span className={overlay.resultMeta}>
                {[book.category, conversationCount(t, book.activeCount)].filter(Boolean).join(' · ')}
              </span>
            </span>
          </button>
        }
        if (item.kind === 'command') {
          const command = item.command
          const Icon = command.Icon
          return <button type="button" key={command.id} id={'bookshelf-search-option-' + index} role="option" className={overlay.paletteRow}
            aria-selected={index === active} data-active={index === active || undefined}
            onMouseMove={() => { if (active !== index) setActive(index) }} onClick={() => activate(item)}>
            <span className={overlay.commandIcon}><Icon size={15} /></span>
            <span className={overlay.resultText}>
              <span className={overlay.resultTitle}>{command.label}</span>
              <span className={overlay.resultMeta}>{command.hint}</span>
            </span>
          </button>
        }
        return sessionRow(item, index)
      })}
      {section.searching && <div className={overlay.paletteNote}>{t('shelf.searching')}</div>}
      {section.failed && <div className={overlay.paletteNote}>{t('shelf.searchFailed')}</div>}
      {section.hasMore && <div className={overlay.paletteNote}>{t('shelf.searchMore')}</div>}
    </div>
  })
  const queryFailed = remote.failed && remote.query === query.trim()
  const empty = needle !== '' && flat.length === 0 && remote.status !== 'loading' && !queryFailed
  return <Modal title={t('shelf.search')} onClose={onClose} align="top" className={overlay.paletteDialog}>
    <div className={overlay.paletteInputRow}>
      <IconSearch size={16} />
      <input className={overlay.paletteInput} data-modal-autofocus type="search" autoComplete="off" spellCheck={false}
        role="combobox" aria-expanded="true" aria-controls="bookshelf-search-results" aria-autocomplete="list"
        aria-activedescendant={flat.length ? 'bookshelf-search-option-' + active : undefined}
        aria-label={t('shelf.search')} placeholder={t('shelf.searchHint')}
        value={query} onChange={event => setQuery(event.target.value)} onKeyDown={onInputKeyDown} />
      <button type="button" className={overlay.paletteClose} aria-label={t('shelf.close')} onClick={onClose}>
        <IconClose size={15} />
      </button>
    </div>
    <div className={overlay.paletteResults} id="bookshelf-search-results" role="listbox" aria-label={t('shelf.search')} ref={listRef}>
      {rendered}
      {empty && <p className={overlay.paletteEmpty}>{t('shelf.searchEmpty')}</p>}
    </div>
    <footer className={overlay.paletteFooter}>
      <span className={overlay.paletteHint}>{t('shelf.searchKeys')}</span>
      <button type="button" className={overlay.paletteGallery} onClick={onOpenGallery}>
        <IconGallery size={14} /><span>{t('shelf.openGallery')}</span>
      </button>
    </footer>
  </Modal>
}

function FolderBrowser({ actions, copy, close, choose }) {
  const { t } = copy
  const [listing, setListing] = useState(null)
  const [path, setPath] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)
  const committing = useRef(false)
  async function browse(next) {
    const request = ++generation.current
    setBusy(true); setError('')
    try {
      const result = await actions.listDirectory(next)
      if (request === generation.current) { setListing(result); setPath(result.path) }
    } catch (reason) {
      if (request === generation.current) setError(errorMessage(reason))
    } finally {
      if (request === generation.current) setBusy(false)
    }
  }
  useEffect(() => { void browse(); return () => { generation.current++ } }, [])
  async function submit(event) {
    event.preventDefault()
    if (committing.current || !path.trim()) return
    committing.current = true
    setBusy(true); setError('')
    try {
      await choose(path.trim())
    } catch (reason) {
      setError(errorMessage(reason))
      setBusy(false)
    } finally {
      committing.current = false
    }
  }
  const crumbs = Array.isArray(listing?.crumbs) ? listing.crumbs : []
  const entries = (listing?.entries ?? []).filter(entry => !entry.hidden)
  return <Modal title={t('shelf.browseFolder')} onClose={() => { if (!committing.current) close() }} className={overlay.folderDialog}>
    <form className={overlay.folderForm} onSubmit={submit}>
      <header className={overlay.dialogHeader}>
        <h2>{t('shelf.browseFolder')}</h2>
        <button type="button" className={overlay.closeButton} aria-label={t('shelf.close')} disabled={busy} onClick={close}>
          <IconClose size={16} />
        </button>
      </header>
      <div className={overlay.folderPath}>
        <label className={overlay.fieldLabel} htmlFor="bookshelf-folder-path">{t('shelf.path')}</label>
        <div className={overlay.pathRow}>
          <button type="button" className={overlay.pathButton} title={t('shelf.parent')} aria-label={t('shelf.parent')}
            disabled={busy || crumbs.length < 2} onClick={() => { void browse(crumbs[crumbs.length - 2]?.path) }}>
            <IconArrowLeft size={15} />
          </button>
          <input id="bookshelf-folder-path" className={overlay.input} data-modal-autofocus value={path} required
            disabled={busy} spellCheck={false} onChange={event => setPath(event.target.value)} />
          <button type="button" className={overlay.outlineButton} disabled={busy} onClick={() => { void browse(path || undefined) }}>
            {t('shelf.chooseFolder')}
          </button>
        </div>
      </div>
      {crumbs.length > 0 && <nav className={overlay.crumbs} aria-label={t('shelf.path')}>
        {crumbs.map(crumb => <button type="button" key={crumb.path} className={overlay.crumb} disabled={busy}
          title={crumb.path} onClick={() => { void browse(crumb.path) }}>{crumb.name || crumb.path}</button>)}
      </nav>}
      <div className={overlay.folderList} aria-busy={busy}>
        {entries.map(entry => <button type="button" key={entry.path} className={overlay.folderRow} disabled={busy}
          onClick={() => { void browse(entry.path) }}>
          <IconFolder size={16} /><span>{entry.name}</span><IconChevron size={13} />
        </button>)}
        {!busy && listing && entries.length === 0 && <p className={overlay.folderEmpty}>{t('shelf.foldersEmpty')}</p>}
      </div>
      {error && <p role="alert" className={overlay.error}>{error}</p>}
      <footer className={overlay.dialogFooter}>
        <button type="button" className={overlay.outlineButton} disabled={busy} onClick={close}>{t('shelf.cancel')}</button>
        <button type="submit" className={overlay.primaryButton} disabled={busy || !path.trim()}>{t('shelf.useFolder')}</button>
      </footer>
    </form>
  </Modal>
}

function ProjectActionDialog({ request, actions, copy, onRemoved, close }) {
  const deleting = request.action === 'delete'
  const [name, setName] = useState(request.book.name)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const working = useRef(false)
  const title = deleting ? copy.t('shelf.removeTitle') : copy.t('shelf.renameTitle')
  async function submit(event) {
    event.preventDefault()
    if (working.current) return
    working.current = true
    setBusy(true); setError('')
    try {
      if (deleting) await onRemoved(request.book.id)
      else await actions.rename(request.book.id, name.trim())
      close()
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      working.current = false
      setBusy(false)
    }
  }
  return <Modal title={title} onClose={() => { if (!working.current) close() }} className={overlay.smallDialog}>
    <form className={overlay.smallForm} onSubmit={submit}>
      <header className={overlay.dialogHeader}>
        <h2>{title}</h2>
        <button type="button" className={overlay.closeButton} aria-label={copy.t('shelf.close')} disabled={busy} onClick={close}>
          <IconClose size={16} />
        </button>
      </header>
      <div className={overlay.smallBody}>
        {deleting
          ? <>
            <p className={overlay.confirmText}>{copy.t('shelf.removeConfirm', { name: request.book.name })}</p>
            <p className={overlay.note}>{copy.t('shelf.removeNote')}</p>
          </>
          : <label className={overlay.field}>
            <span className={overlay.fieldLabel}>{copy.t('shelf.renameLabel')}</span>
            <input className={overlay.input} data-modal-autofocus value={name} disabled={busy} maxLength={120}
              onFocus={event => { event.currentTarget.select() }}
              onChange={event => { setName(event.target.value); setError('') }} />
          </label>}
        {error && <p role="alert" className={overlay.error}>{error}</p>}
      </div>
      <footer className={overlay.dialogFooter}>
        <button type="button" className={overlay.outlineButton} disabled={busy} onClick={close}>{copy.t('shelf.cancel')}</button>
        <button type="submit" className={deleting ? overlay.dangerButton : overlay.primaryButton}
          disabled={busy || (!deleting && !name.trim())}>
          {deleting ? copy.t('shelf.confirmRemove') : copy.t('shelf.rename')}
        </button>
      </footer>
    </form>
  </Modal>
}

/* ------------------------------------------------------------------ */
/* Sidebar shelf                                                       */
/* ------------------------------------------------------------------ */

function Shelf({ wide, expandSidebar, useWorkspaces, useSessions, useSessionStatus, useWorkspaceAccess, useRemoteAccess, useSectionScroller, useContextMenu, renderFactorySlot, actions }) {
  const workspaces = useWorkspaces(same)
  const sessions = useSessions(same)
  const statuses = useSessionStatus(same)
  const copy = useCopy(actions)
  const { t, language } = copy
  const { bindScrollerRef } = useSectionScroller()
  const { getTriggerProps } = useContextMenu()
  const now = useNow()
  const rootRef = useRef(null)
  const [catalog, setCatalog] = useState(false)
  const [catalogQuery, setCatalogQuery] = useState('')
  const [catalogCategory, setCatalogCategory] = useState('')
  const [catalogSort, setCatalogSort] = useState('default')
  const [catalogHidden, setCatalogHidden] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [expandedKey, setExpandedKey] = useState(undefined)
  const [archives, setArchives] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [showHidden, setShowHidden] = useState(false)
  const [edit, setEdit] = useState(null)
  const [projectAction, setProjectAction] = useState(null)
  const [picking, setPicking] = useState(false)
  const [creating, setCreating] = useState(null)
  const [prefs, setPrefs] = useState(() => readPrefs(window.localStorage))
  const [version, refresh] = useState(0)
  const [error, setError] = useState('')
  const adding = useRef(false)
  const togglePinRef = useRef(null)
  const toggleHiddenRef = useRef(null)

  useEffect(() => {
    const reload = () => { refresh(value => value + 1); setPrefs(readPrefs(window.localStorage)) }
    const onStorage = event => { if (!event.key || event.key.startsWith('dsh.project-bookshelf.')) reload() }
    window.addEventListener('storage', onStorage)
    window.addEventListener(CHANGE_EVENT, reload)
    return () => { window.removeEventListener('storage', onStorage); window.removeEventListener(CHANGE_EVENT, reload) }
  }, [])

  const books = useMemo(() => buildBooks(workspaces, sessions, id => readCover(window.localStorage, id), t('shelf.ungrouped'), {
    pinnedProjects: prefs.pinnedProjects,
    hiddenProjects: prefs.hiddenProjects,
  }).map(book => ({
    ...book,
    color: coverColors.includes(book.color) ? book.color : automaticProjectColor(book.key),
    icon: coverIcons.includes(book.icon) ? book.icon : 'folder',
  })), [workspaces, sessions, version, t, prefs])
  const visibleBooks = useMemo(() => books.filter(book => !book.hidden), [books])
  const hiddenBooks = useMemo(() => books.filter(book => book.hidden), [books])

  const archivedSet = useMemo(() => new Set(workspaces.archivedSessionIds ?? []), [workspaces.archivedSessionIds])
  const pinnedSessionSet = useMemo(() => new Set(workspaces.pinnedSessionIds ?? []), [workspaces.pinnedSessionIds])
  const current = useMemo(() => currentSessionId(sessions), [sessions])
  const ownerKey = useMemo(() => current ? books.find(book => book.memberIds.includes(current))?.key : undefined, [current, books])
  const categories = useMemo(() => categoryList(books), [books])
  const expanded = expandedKey === undefined ? (ownerKey ?? books[0]?.key ?? null) : (expandedKey === '' ? null : expandedKey)
  const expandedBook = expanded ? books.find(book => book.key === expanded) : undefined
  const expandedRef = useRef(expanded)
  expandedRef.current = expanded

  useEffect(() => {
    if (!ownerKey) return
    // A book already opened from the shelf keeps its own view (for example the
    // archived list) while its new blank conversation becomes current.
    if (expandedRef.current === ownerKey) return
    setExpandedKey(ownerKey)
    setShowAll(false)
    const book = books.find(item => item.key === ownerKey)
    setArchives(Boolean(book && book.activeCount === 0 && book.archivedCount > 0))
  }, [ownerKey])
  useEffect(() => {
    if (expandedKey && expandedKey !== '' && books.length > 0 && !books.some(book => book.key === expandedKey)) {
      setExpandedKey(undefined); setArchives(false); setShowAll(false)
    }
  }, [books, expandedKey])
  useEffect(() => {
    // After the last archived conversation is restored, return to the
    // conversation list instead of stranding the reader in an empty archive.
    if (archives && expandedBook && expandedBook.archivedCount === 0) setArchives(false)
  }, [archives, expandedBook])
  useEffect(() => {
    if (!expanded) return
    // Bring the active chapter into view when a book opens or the conversation changes.
    const row = [...(rootRef.current?.querySelectorAll('[data-chapter-current]') ?? [])]
      .find(node => node.closest('[data-book]')?.getAttribute('data-book') === expanded)
    row?.scrollIntoView({ block: 'nearest' })
  }, [expanded, current, archives])

  useEffect(() => {
    const onKeyDown = event => {
      if (event.key !== '/' || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return
      const target = event.target
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"], [role="textbox"], [role="combobox"]')) return
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
      event.preventDefault()
      setSearchOpen(true)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => actions.projectMenu.subscribe(request => {
    setCatalog(false); setSearchOpen(false)
    if (request.action === 'settings') setEdit(request.book)
    else if (request.action === 'pin' || request.action === 'unpin') togglePinRef.current?.(request.book.id)
    else if (request.action === 'hide' || request.action === 'unhide') toggleHiddenRef.current?.(request.book.id, request.action === 'hide')
    else setProjectAction(request)
  }), [])

  const canCreate = useRemoteAccess('workspace/create')
  const canAdd = canCreate
  const canRemove = useWorkspaceAccess(edit?.id || '', 'workspace/delete')
  const activityOf = book => bookActivity(book, statuses)
  const totalActivity = bookActivity({ memberIds: books.flatMap(book => book.memberIds) }, statuses)

  function reveal(book) {
    if (!book) return
    if (current && book.memberIds.includes(current)) return
    // Like Codex: entering another project lands on its blank conversation.
    // Older chapters stay one click away in the open table of contents.
    if (book.id) {
      actions.start(book.id)
      return
    }
    const latest = book.chapters.filter(session => !session.blank)
      .reduce((latest, session) => !latest || (session.updatedAt ?? 0) > (latest.updatedAt ?? 0) ? session : latest, undefined)
    if (latest) actions.open(latest.id)
  }
  function prefersArchive(book) {
    return Boolean(book && book.activeCount === 0 && book.archivedCount > 0)
  }
  function expandBook(book) {
    setExpandedKey(book.key)
    setShowAll(false)
    setArchives(prefersArchive(book))
    reveal(book)
  }
  function choose(book) {
    setCatalog(false); setCatalogQuery(''); setCatalogCategory('')
    setSearchOpen(false)
    expandBook(book)
  }
  function toggleBook(book) {
    if (expanded === book.key) {
      setExpandedKey(''); setArchives(false); setShowAll(false)
      return
    }
    expandBook(book)
  }
  function closeCatalog() {
    setCatalog(false); setCatalogQuery(''); setCatalogCategory(''); setCatalogSort('default'); setCatalogHidden(false)
  }
  function openCatalog() {
    setCatalogQuery(''); setCatalogCategory(''); setCatalogSort('default'); setCatalogHidden(false); setCatalog(true)
  }
  function openSearch() {
    setSearchOpen(true)
  }
  function beginCreate(path) {
    setPicking(false)
    if (!path) return
    setCatalog(false); setSearchOpen(false)
    const target = normalizePath(path)
    const existing = books.find(book => book.id && book.path && normalizePath(book.path) === target)
    if (existing) {
      if (existing.hidden) setHidden(existing.id, false)
      setExpandedKey(existing.key); setShowAll(false); setArchives(prefersArchive(existing))
      reveal(existing)
      return
    }
    setCreating({ path, folder: folderTitle(path) || path })
  }
  async function beginAdd() {
    if (adding.current) return
    adding.current = true
    setError(''); setCatalog(false); setSearchOpen(false)
    try {
      const picked = await actions.pickFolder()
      if (picked.kind === 'browse') setPicking(true)
      else if (picked.path) beginCreate(picked.path)
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      adding.current = false
    }
  }
  function togglePin(id) {
    if (!id) return
    const pinned = prefs.pinnedProjects.includes(id)
      ? prefs.pinnedProjects.filter(value => value !== id)
      : [id, ...prefs.pinnedProjects]
    const next = writePrefs(window.localStorage, { ...prefs, pinnedProjects: pinned })
    setPrefs(next)
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }
  togglePinRef.current = togglePin
  function setHidden(id, hidden) {
    if (!id) return
    const current = readPrefs(window.localStorage).hiddenProjects
    const hiddenProjects = hidden
      ? [...new Set([...current, id])]
      : current.filter(value => value !== id)
    const next = writePrefs(window.localStorage, { ...readPrefs(window.localStorage), hiddenProjects })
    setPrefs(next)
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }
  toggleHiddenRef.current = setHidden

  async function save(value) {
    const id = edit.id
    await actions.save(id, value)
    setExpandedKey(id)
    if (edit) reveal(edit)
  }
  async function removeProject(id) {
    await actions.remove(id)
    setExpandedKey(undefined)
    setArchives(false); setShowAll(false)
    if (prefs.pinnedProjects.includes(id) || prefs.hiddenProjects.includes(id)) {
      const next = writePrefs(window.localStorage, {
        ...prefs,
        pinnedProjects: prefs.pinnedProjects.filter(value => value !== id),
        hiddenProjects: prefs.hiddenProjects.filter(value => value !== id),
      })
      setPrefs(next)
      window.dispatchEvent(new Event(CHANGE_EVENT))
    }
    refresh(value => value + 1)
  }
  function toNative() {
    try { actions.mode.set(true) } catch { setError(t('shelf.storageError')) }
  }

  function cover(book) {
    const activity = activityOf(book)
    const showUnread = book.notifications === 'all'
    const preview = coverText(t, {
      category: book.category, status: book.status, hasProject: Boolean(book.id),
      activeCount: book.activeCount, archivedCount: book.archivedCount,
    })
    return <ProjectCover name={book.name} folder={book.folder} color={book.color} icon={book.icon}
      imprint={preview.imprint} caption={preview.caption}
      signal={<CoverSignal activity={activity} showUnread={showUnread} copy={copy} />} />
  }

  function renderBook(book) {
    const open = expanded === book.key
    const isOwner = Boolean(current && book.memberIds.includes(current))
    const activity = activityOf(book)
    const showUnread = book.notifications === 'all'
    const meta = [
      book.category,
      t(book.activeCount === 1 ? 'shelf.countCompactOne' : 'shelf.countCompact', { n: book.activeCount }),
      book.archivedCount > 0 ? t('shelf.archivedCompact', { n: book.archivedCount }) : '',
    ].filter(Boolean).join(' · ')
    const archivedChapters = open ? chapterList(book.memberIds, sessions.byId, archivedSet, {
      archives: true, current, pinned: workspaces.pinnedSessionIds ?? [],
    }) : []
    const allChapters = archives ? archivedChapters : (book.chapters ?? [])
    const visible = allChapters.slice(0, showAll ? allChapters.length : CHAPTER_LIMIT)
    return <section key={book.key} className={css.bookSection} style={coverInk(book.color)}
      data-book={book.key} data-expanded={open || undefined} data-current={isOwner || undefined} data-hidden={book.hidden || undefined}>
      <div className={css.bookRow} data-quick={book.id ? 'true' : undefined}>
        <button type="button" className={css.bookToggle} aria-expanded={open}
          title={book.path ? `${book.name} — ${book.path}` : book.name}
          {...getTriggerProps(projectMenuTarget(book))} onClick={() => { toggleBook(book) }}>
          <span className={css.miniSlot}><MiniCover icon={book.icon} /></span>
          <span className={css.bookText}>
            <span className={css.bookLine}>
              <strong className={css.bookName}>{book.name}</strong>
              {book.pinned && <span className={css.pinMark} title={t('shelf.pinned')} role="img" aria-label={t('shelf.pinned')}><IconPin size={11} /></span>}
            </span>
            <small className={css.bookMeta}>{meta}</small>
          </span>
          <Activity activity={activity} copy={copy} compact />
          {showUnread && activity.unread > 0 && activity.running === 0 && activity.waiting === 0
            && <span className={css.unreadDot} title={t('shelf.unread')} role="img" aria-label={t('shelf.unread')} />}
          {book.lastActiveAt > 0 && <time className={css.bookTime}
            dateTime={new Date(book.lastActiveAt).toISOString()}>{formatWhen(t, book.lastActiveAt, now)}</time>}
        </button>
        {book.id && <button type="button" className={css.bookQuick} title={t('shelf.newSessionIn', { name: book.name })}
          aria-label={t('shelf.newSessionIn', { name: book.name })}
          onClick={() => { void Promise.resolve(actions.start(book.id)).catch(reason => { setError(errorMessage(reason)) }) }}>
          <IconNewChat size={14} />
        </button>}
        {book.id && <span className={css.bookMenu}>
          {renderFactorySlot('contextMenu.button', { target: projectMenuTarget(book), label: t('shelf.menu'), size: 'row' })}
        </span>}
        <span className={css.chevron} data-open={open || undefined} aria-hidden="true"><IconChevron size={14} /></span>
      </div>
      {open && <div className={css.bookBody}>
        <div className={css.tocHead}>
          <span className={css.tocTitle}>{archives ? t('shelf.archived') : t('shelf.chapters')}</span>
          <div className={css.tocActions}>
            {book.id && !archives && <NewChapter book={book} actions={actions} useWorkspaceAccess={useWorkspaceAccess} copy={copy} />}
            {book.id && <button type="button" className={css.tocIconButton} title={t('shelf.projectSettings')}
              aria-label={t('shelf.projectSettings')} onClick={() => { setEdit(book) }}>
              <IconPen size={15} />
            </button>}
          </div>
        </div>
        <div className={css.chapters}>
          {visible.map(session => <Chapter key={session.id} session={session} archived={archives}
            current={session.id === current} pinned={pinnedSessionSet.has(session.id)}
            status={statuses.get(session.id)} copy={copy} actions={actions} useContextMenu={useContextMenu}
            renderFactorySlot={renderFactorySlot} language={language} now={now} />)}
        </div>
        {allChapters.length === 0 && <p className={css.message}>{archives ? t('shelf.noArchived') : t('shelf.noChapters')}</p>}
        {(book.archivedCount > 0 || archives || allChapters.length > CHAPTER_LIMIT)
          && <div className={css.bookFoot}>
            {(book.archivedCount > 0 || archives) && <button type="button" className={css.footButton}
              aria-pressed={archives} onClick={() => { setArchives(!archives); setShowAll(false) }}>
              {archives ? <IconUnarchive size={13} /> : <IconArchive size={13} />}
              <span>{archives ? t('shelf.unarchiveView') : t('shelf.archivedCount', { n: book.archivedCount })}</span>
            </button>}
            {allChapters.length > CHAPTER_LIMIT && <button type="button" className={css.footButton}
              onClick={() => { setShowAll(!showAll) }}>
              <span>{showAll ? t('shelf.less') : t('shelf.more', { n: allChapters.length - CHAPTER_LIMIT })}</span>
            </button>}
          </div>}
      </div>}
    </section>
  }

  const rail = <section ref={rootRef} className={css.shelf} data-bookshelf="" data-wide="false">
    <button type="button" className={css.railButton} title={t('shelf.rail')} aria-label={t('shelf.rail')}
      onClick={() => { expandSidebar() }}><IconBooks size={18} /></button>
    <button type="button" className={css.railButton} title={t('shelf.search')} aria-label={t('shelf.search')}
      aria-keyshortcuts="/"
      onClick={() => { expandSidebar(); openSearch() }}><IconSearch size={18} /></button>
    {canAdd && <button type="button" className={css.railButton} title={t('shelf.add')} aria-label={t('shelf.add')}
      onClick={() => { expandSidebar(); void beginAdd() }}><IconFolderPlus size={18} /></button>}
  </section>

  const catalogSource = catalogHidden ? books : visibleBooks
  const catalogBooks = sortBooks(catalogSource.filter(book => (!catalogCategory || book.category === catalogCategory) && matchBook(book, catalogQuery)), catalogSort)
  const catalogFiltered = catalogQuery.trim() !== '' || catalogCategory !== ''
  const categoryCounts = new Map()
  for (const book of catalogSource) if (book.category) categoryCounts.set(book.category, (categoryCounts.get(book.category) ?? 0) + 1)
  const hasActivity = totalActivity.running > 0 || totalActivity.waiting > 0
  function onCatalogGridKeyDown(event) {
    const target = event.target instanceof HTMLElement ? event.target.closest('[data-cover-focus]') : null
    if (!target) return
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End']
    if (!keys.includes(event.key)) return
    const grid = event.currentTarget
    const items = [...grid.querySelectorAll('[data-cover-focus]')]
    const index = items.indexOf(target)
    if (index < 0) return
    let next = index
    if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = items.length - 1
    else {
      const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length || 1
      if (event.key === 'ArrowLeft' && index % columns === 0) return
      if (event.key === 'ArrowRight' && (index % columns === columns - 1 || index === items.length - 1)) return
      next = index + (event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowDown' ? columns : -columns)
      if (next < 0 || next >= items.length) return
    }
    event.preventDefault()
    items[next]?.focus()
  }

  return <>
    {!wide ? rail : <section ref={rootRef} className={css.shelf} data-bookshelf="" data-wide="true">
      <header className={css.header}>
        <button type="button" className={css.searchTrigger} title={t('shelf.search') + ' (/)'} aria-label={t('shelf.search')}
          aria-keyshortcuts="/" onClick={openSearch}>
          <IconSearch size={15} />
          <span className={css.searchTriggerText}>{t('shelf.searchField')}</span>
          <kbd className={css.kbd} aria-hidden="true">/</kbd>
        </button>
        <div className={css.headerActions}>
          <button type="button" className={css.iconButton} title={t('shelf.gallery')} aria-label={t('shelf.gallery')}
            onClick={openCatalog}><IconGallery size={16} /></button>
          {canAdd && <button type="button" className={css.iconButton} title={t('shelf.add')} aria-label={t('shelf.add')}
            onClick={beginAdd}><IconFolderPlus size={16} /></button>}
          <button type="button" className={css.iconButton} title={t('shelf.original')} aria-label={t('shelf.original')}
            onClick={toNative}><IconPanel size={16} /></button>
        </div>
      </header>
      {hasActivity && <div className={css.statusStrip}><Activity activity={totalActivity} copy={copy} /></div>}
      <div ref={bindScrollerRef} className={css.scroll}>
        {books.length === 0
          ? <div className={css.empty}>
            {workspaces.phase === 'pending'
              ? <p className={css.message}>{t('shelf.loading')}</p>
              : <>
                <p className={css.message}>{t('shelf.empty')}</p>
                {canAdd && <button type="button" className={css.emptyAction} onClick={beginAdd}>
                  <IconPlus size={14} />{t('shelf.emptyAdd')}
                </button>}
              </>}
          </div>
          : <>
            {visibleBooks.length === 0
              ? <p className={css.message}>{t('shelf.allHidden')}</p>
              : visibleBooks.map(renderBook)}
            {hiddenBooks.length > 0 && <div className={css.hiddenGroup}>
              <button type="button" className={css.hiddenToggle} aria-expanded={showHidden}
                title={t('shelf.hiddenHint')} onClick={() => setShowHidden(value => !value)}>
                <IconEyeOff size={14} />
                <span className={css.hiddenToggleLabel}>{showHidden ? t('shelf.hideHidden') : t('shelf.hiddenCount', { n: hiddenBooks.length })}</span>
                <span className={css.hiddenChevron} data-open={showHidden || undefined} aria-hidden="true"><IconChevron size={13} /></span>
              </button>
              {showHidden && <div className={css.hiddenList}>{hiddenBooks.map(renderBook)}</div>}
            </div>}
          </>}
        {error && <p role="alert" className={css.error}>{error}</p>}
      </div>
    </section>}

    {searchOpen && <SearchPalette books={visibleBooks} sessions={sessions} archived={archivedSet} statuses={statuses}
      copy={copy} now={now} searchSessions={actions.searchSessions}
      onClose={() => setSearchOpen(false)}
      onOpenBook={book => { choose(book) }}
      onOpenSession={(session, book) => {
        actions.open(session.id)
        setExpandedKey(book.key)
        setShowAll(false)
        setArchives(prefersArchive(book))
        setSearchOpen(false)
      }}
      onOpenGallery={() => { setSearchOpen(false); openCatalog() }}
      onAddProject={() => { setSearchOpen(false); void beginAdd() }}
      onOpenNative={() => { setSearchOpen(false); toNative() }}
      canAdd={canAdd} />}

    {catalog && <Modal title={t('shelf.gallery')} onClose={closeCatalog} className={overlay.catalogDialog}>
      <header className={overlay.dialogHeader}>
        <h2>{t('shelf.gallery')}<small>{catalogFiltered ? `${catalogBooks.length} / ${catalogSource.length}` : catalogSource.length}</small></h2>
        <button type="button" className={overlay.closeButton} aria-label={t('shelf.close')} onClick={closeCatalog}>
          <IconClose size={18} />
        </button>
      </header>
      <div className={overlay.catalogTools}>
        <div className={overlay.catalogToolRow}>
          <div className={overlay.searchBox}>
            <IconSearch size={15} />
            <input data-modal-autofocus type="search" aria-label={t('shelf.search')} placeholder={t('shelf.gallerySearch')}
              value={catalogQuery} onChange={event => setCatalogQuery(event.target.value)}
              onKeyDown={event => {
                if (event.key !== 'Enter' || event.nativeEvent.isComposing || !catalogBooks[0]) return
                // Stop the default Enter activation after the dialog returns focus to the cover-wall button.
                event.preventDefault()
                choose(catalogBooks[0])
              }} />
            {catalogQuery !== '' && <button type="button" className={overlay.clearSearch} aria-label={t('shelf.clearSearch')}
              title={t('shelf.clearSearch')} onClick={() => setCatalogQuery('')}><IconClose size={13} /></button>}
          </div>
          <span className={overlay.sortWrap}>
            <select className={overlay.sortSelect} aria-label={t('shelf.sortLabel')} value={catalogSort}
              onChange={event => setCatalogSort(event.target.value)}>
              <option value="default">{t('shelf.sortDefault')}</option>
              <option value="recent">{t('shelf.sortRecent')}</option>
              <option value="name">{t('shelf.sortName')}</option>
            </select>
            <IconChevronDown size={13} className={overlay.sortChevron} />
          </span>
          {hiddenBooks.length > 0 && <button type="button" className={overlay.hiddenChip} aria-pressed={catalogHidden}
            title={t('shelf.hiddenHint')} onClick={() => setCatalogHidden(value => !value)}>
            <IconEyeOff size={14} /><span>{t('shelf.hiddenCount', { n: hiddenBooks.length })}</span>
          </button>}
        </div>
        {categories.length > 0 && <div className={overlay.chipRow} role="group" aria-label={t('shelf.filterCategory')}>
          <button type="button" className={overlay.chip} aria-label={t('shelf.categoryAll')} aria-pressed={catalogCategory === ''}
            onClick={() => setCatalogCategory('')}>{t('shelf.categoryAll')}
            <span className={overlay.chipCount} aria-hidden="true">{catalogSource.length}</span></button>
          {categories.map(category => <button type="button" key={category} className={overlay.chip}
            aria-label={category} aria-pressed={catalogCategory === category} onClick={() => setCatalogCategory(category)}>{category}
            <span className={overlay.chipCount} aria-hidden="true">{categoryCounts.get(category) ?? 0}</span></button>)}
        </div>}
      </div>
      <div className={overlay.catalogScroll}>
        <div className={overlay.coverGrid} onKeyDown={onCatalogGridKeyDown}>
          {catalogBooks.map(book => <div key={book.key} className={overlay.coverItem}
            data-cover-key={book.key} data-current={book.key === ownerKey || undefined} data-hidden={book.hidden || undefined}>
            <button type="button" className={overlay.coverOpen} data-cover-focus="" aria-label={book.name}
              aria-current={book.key === ownerKey ? 'true' : undefined}
              {...getTriggerProps(projectMenuTarget(book))} onClick={() => choose(book)}>
              {cover(book)}
            </button>
            <span className={overlay.coverBadges} style={coverInk(book.color)}>
              {book.hidden && <span className={overlay.coverHiddenTag}>{t('shelf.hidden')}</span>}
              {book.pinned && <span className={overlay.coverPin} title={t('shelf.pinned')} aria-hidden="true"><IconPin size={12} /></span>}
              {book.id && <span className={overlay.coverMenu}>
                {renderFactorySlot('contextMenu.button', { target: projectMenuTarget(book), label: t('shelf.menu'), size: 'row' })}
              </span>}
            </span>
          </div>)}
          {canAdd && !catalogFiltered && <button type="button" className={overlay.addBook} data-cover-focus="" aria-label={t('shelf.add')} onClick={beginAdd}>
            <span className={overlay.addBookMark} aria-hidden="true"><IconPlus size={26} /></span>
            <strong>{t('shelf.add')}</strong>
            <span className={overlay.addBookHint}>{t('shelf.addHint')}</span>
          </button>}
        </div>
        {catalogBooks.length === 0 && (catalogFiltered
          ? <div className={overlay.catalogEmpty}>
            <p className={overlay.empty}>{t('shelf.galleryEmpty')}</p>
            <button type="button" className={overlay.clearFilters}
              onClick={() => { setCatalogQuery(''); setCatalogCategory('') }}>{t('shelf.clearFilters')}</button>
          </div>
          : books.length > 0 ? <p className={overlay.empty}>{t('shelf.allHidden')}</p>
          : !canAdd ? <p className={overlay.empty}>{t('shelf.galleryEmpty')}</p> : null)}
      </div>
    </Modal>}

    {projectAction && <ProjectActionDialog key={projectAction.book.id + projectAction.action} request={projectAction}
      actions={actions} copy={copy} onRemoved={removeProject} close={() => setProjectAction(null)} />}
    {picking && <FolderBrowser actions={actions} copy={copy} close={() => setPicking(false)} choose={path => { beginCreate(path) }} />}
    {creating && <ProjectAppearanceDialog key={creating.path} open mode="create" language={language}
      path={creating.path} defaultName={creating.folder} categories={categories} activeCount={0} archivedCount={0}
      initialValue={{ name: creating.folder, color: automaticProjectColor(creating.path), icon: 'folder', category: '', notifications: 'all', status: 'developing' }}
      onClose={() => setCreating(null)}
      onSubmit={async value => {
        const project = await actions.create(creating.path, { managed: true })
        await actions.save(project.workspaceId, value)
        setCreating(null)
        setExpandedKey(project.workspaceId)
        actions.start(project.workspaceId)
      }} />}
    {edit && <ProjectAppearanceDialog open mode="edit" language={language} path={edit.path}
      defaultName={edit.folder || folderTitle(edit.path)} initialValue={edit} categories={categories}
      activeCount={edit.activeCount} archivedCount={edit.archivedCount}
      onClose={() => setEdit(null)} onSubmit={save}
      onRemove={edit.id && canRemove ? () => removeProject(edit.id) : undefined} />}
  </>
}

/* ------------------------------------------------------------------ */
/* Overlay flows                                                       */
/* ------------------------------------------------------------------ */

function NewProjectSetup({ actions }) {
  const queue = useSyncExternalStore(actions.setup.subscribe, actions.setup.getSnapshot)
  const copy = useCopy(actions)
  const project = queue[0]
  if (!project) return null
  const saved = readCover(window.localStorage, project.workspaceId)
  const folder = folderTitle(project.path) || project.title || ''
  const initial = {
    name: project.title || folder,
    color: saved.color && coverColors.includes(saved.color) ? saved.color : automaticProjectColor(project.workspaceId),
    icon: saved.icon && coverIcons.includes(saved.icon) ? saved.icon : 'folder',
    category: typeof saved.category === 'string' ? saved.category : '',
    notifications: saved.notifications === 'all' ? 'all' : 'none',
    status: saved.status === 'completed' ? 'completed' : 'developing',
  }
  const categories = actions.workspaceSource.getSnapshot().items
    .map(row => readCover(window.localStorage, row.workspaceId).category)
    .filter(category => typeof category === 'string' && category.trim())
  return <ProjectAppearanceDialog key={project.workspaceId} open mode="create" setup language={copy.language}
    path={project.path} defaultName={folder} initialValue={initial} categories={categories} activeCount={0} archivedCount={0}
    onClose={() => actions.setup.dismiss(project.workspaceId)}
    onSubmit={value => actions.save(project.workspaceId, value)} />
}

function ModeButton({ children, wide, actions }) {
  const native = useSyncExternalStore(actions.mode.subscribe, actions.mode.get)
  const copy = useCopy(actions)
  return <>{children}{native && <button type="button" className={css.modeButton} title={copy.t('shelf.mode')}
    aria-label={copy.t('shelf.mode')} onClick={() => { try { actions.mode.set(false) } catch {} }}>
    <IconBooks size={16} />{wide && <span>{copy.t('shelf.mode')}</span>}
  </button>}</>
}

/* ------------------------------------------------------------------ */
/* Client plugin entry                                                 */
/* ------------------------------------------------------------------ */

// The native picker namespace lives in another plugin; keep it out of the mount gate.
export const inject = ['slots', 'uiWorkspace', 'workspaces', 'sessions', 'locale', 'contextMenus', 'remoteAccess']

const safeGet = key => { try { return window.localStorage.getItem(key) } catch { return null } }
const safeSet = (key, value) => {
  try { window.localStorage.setItem(key, value); return true } catch { return false }
}

export function apply(ctx) {
  // Mount markers: a missing shelf can be told apart from a stale bundle by reading these.
  safeSet('dsh.project-bookshelf.mount', String(Date.now()))
  let native = safeGet('dsh.project-bookshelf.native') === 'true'
  const listeners = new Set()
  const mode = {
    get: () => native,
    subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener) },
    set: value => {
      if (!safeSet('dsh.project-bookshelf.native', String(value))) throw new Error('storage unavailable')
      native = value
      for (const listener of [...listeners]) listener()
    },
  }
  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.projectBookshelf = ''
    style.textContent = BOOKSHELF_STYLES
    document.head.append(style)
    const change = event => {
      if (event.key === 'dsh.project-bookshelf.native' || event.key === null) {
        native = event.newValue === 'true'
        for (const listener of [...listeners]) listener()
      }
    }
    window.addEventListener('storage', change)
    return () => { style.remove(); window.removeEventListener('storage', change) }
  })
  let pendingProjects = []
  const setupListeners = new Set()
  const notifySetup = () => { for (const listener of setupListeners) listener() }
  const setup = {
    getSnapshot: () => pendingProjects,
    subscribe: listener => { setupListeners.add(listener); return () => setupListeners.delete(listener) },
    dismiss: id => { pendingProjects = pendingProjects.filter(row => row.workspaceId !== id); notifySetup() },
  }
  const workspaceSource = ctx.workspaces.list
  // A project created from the shelf's own bindery dialog is already set up on
  // submit; suppress the "new workspace" setup queue for that single creation.
  const managedCreates = new Map()
  const rememberManagedCreate = path => {
    const key = normalizePath(path)
    managedCreates.set(key, (managedCreates.get(key) ?? 0) + 1)
  }
  const consumeManagedCreate = path => {
    const key = normalizePath(path)
    const count = managedCreates.get(key)
    if (!count) return false
    if (count <= 1) managedCreates.delete(key)
    else managedCreates.set(key, count - 1)
    return true
  }
  ctx.effect(() => watchNewProjects(workspaceSource, row => {
    if (row.path && consumeManagedCreate(row.path)) return
    pendingProjects = [...pendingProjects, row]
    notifySetup()
  }))
  const projectMenuListeners = new Set()
  const projectMenu = { subscribe: listener => { projectMenuListeners.add(listener); return () => projectMenuListeners.delete(listener) } }
  for (const [key, Icon] of [
    ['project-bookshelf.settings', IconPen], ['project-bookshelf.pin', IconPin], ['project-bookshelf.unpin', IconPinOff],
  ]) {
    ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({ name: 'contextMenu.icon', key }, Icon))
  }
  registerProjectMenus(ctx, request => { for (const listener of [...projectMenuListeners]) listener(request) })
  const actions = {
    mode, setup, workspaceSource, projectMenu,
    rename: async (id, name) => {
      const clean = String(name ?? '').trim()
      if (!clean) throw new Error('Project name cannot be empty')
      await ctx.workspaces.rename(id, clean)
      writeCover(window.localStorage, id, { ...readCover(window.localStorage, id), name: clean })
      window.dispatchEvent(new Event(CHANGE_EVENT))
    },
    pickFolder: () => chooseProjectDirectory({
      desktop: globalThis.__DSH_DIRECTORY_PICKER__,
      uiWorkspace: ctx.uiWorkspace,
    }),
    listDirectory: path => ctx.uiWorkspace.listDirectory(path),
    create: async (path, { managed = false } = {}) => {
      if (managed) rememberManagedCreate(path)
      try {
        return await ctx.workspaces.create({ path })
      } finally {
        if (managed) window.setTimeout(() => consumeManagedCreate(path), 10_000)
      }
    },
    subscribeLocale: listener => ctx.locale.subscribe(listener),
    language: () => ctx.locale.getLocale().active,
    open: id => ctx.uiWorkspace.openSession(id),
    start: id => ctx.uiWorkspace.startSession(id),
    restore: id => ctx.uiWorkspace.unarchiveSession(id),
    remove: id => ctx.workspaces.delete(id),
    save: async (id, value) => {
      const clean = typeof value.name === 'string' ? value.name.trim() : ''
      const row = workspaceSource.getSnapshot().items.find(item => item.workspaceId === id)
      if (clean && row && row.title !== clean) await ctx.workspaces.rename(id, clean)
      writeCover(window.localStorage, id, {
        name: clean, color: value.color, icon: value.icon, category: value.category,
        status: value.status, notifications: value.notifications,
      })
      window.dispatchEvent(new Event(CHANGE_EVENT))
    },
    searchSessions: async (query, signal) => {
      try {
        const result = await ctx.sessions.search(query, signal)
        return result?.ok
          ? { items: result.value?.items ?? [], hasMore: Boolean(result.value?.hasMore), failed: false }
          : { items: [], hasMore: false, failed: true }
      } catch {
        return { items: [], hasMore: false, failed: true }
      }
    },
  }
  ctx.slots.inject('sidebar.workspaces', () => {
    let release
    const sync = () => {
      if (native) { release?.(); release = undefined }
      else if (!release) release = ctx.slots.register({ name: 'sidebar.workspaces', priority: -100, inject: () => ({ actions }) }, Shelf)
      try { localStorage.setItem('dsh.project-bookshelf.state', native ? 'native' : 'shelf') } catch {}
    }
    sync()
    const unsubscribe = mode.subscribe(sync)
    return () => { unsubscribe(); release?.() }
  })
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: 'project-bookshelf.new-project', inject: () => ({ actions }) }, NewProjectSetup))
  ctx.slots.inject('sidebar.session.action', () => ctx.slots.register({ name: 'sidebar.session.action', id: 'project-bookshelf.mode', order: 120, inject: () => ({ actions }) }, ModeButton))
}

/** Pure projections and storage helpers behind the bookshelf UI. */
const prefix = 'dsh.project-bookshelf.v1.'
export const PREFS_KEY = 'dsh.project-bookshelf.prefs.v2'

export function readCover(storage, id) {
  try {
    const value = JSON.parse(storage.getItem(prefix + id))
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch { return {} }
}

export function writeCover(storage, id, value) {
  storage.setItem(prefix + id, JSON.stringify(value))
}

/** Bookshelf view preferences, kept apart from each project's cover. */
export function readPrefs(storage) {
  try {
    const value = JSON.parse(storage.getItem(PREFS_KEY))
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { pinnedProjects: [], hiddenProjects: [] }
    const ids = list => Array.isArray(list)
      ? [...new Set(list.filter(id => typeof id === 'string' && id))]
      : []
    return { pinnedProjects: ids(value.pinnedProjects), hiddenProjects: ids(value.hiddenProjects) }
  } catch { return { pinnedProjects: [], hiddenProjects: [] } }
}

export function writePrefs(storage, value) {
  const ids = list => Array.isArray(list)
    ? [...new Set(list.filter(id => typeof id === 'string' && id))]
    : []
  const next = { pinnedProjects: ids(value?.pinnedProjects), hiddenProjects: ids(value?.hiddenProjects) }
  try { storage.setItem(PREFS_KEY, JSON.stringify(next)) } catch {}
  return next
}

/**
 * The conversation the main view currently shows. Mirrors the host browser:
 * a side or subagent conversation highlights its ancestor.
 */
export function currentSessionId(sessions) {
  const byId = sessions?.byId ?? {}
  let session = Object.values(byId).find(row => (row?.retainedBy?.mainView ?? 0) > 0)
  const seen = new Set()
  while ((session?.origin === 'subagent' || session?.origin === 'side') && session.parentId !== undefined && !seen.has(session.id)) {
    seen.add(session.id)
    const parent = byId[session.parentId]
    if (parent === undefined) break
    session = parent
  }
  return session?.id
}

export function chapterList(ids, byId, archived, { archives = false, current, pinned = [] } = {}) {
  const pins = new Set(pinned)
  return ids
    .filter(id => archived.has(id) === archives)
    .map(id => byId[id])
    .filter(session => session
      && (!session.blank || (current !== undefined && session.id === current))
      && session.origin !== 'subagent' && session.origin !== 'side')
    .sort((a, b) => Number(b.id === current && b.blank === true) - Number(a.id === current && a.blank === true)
      || Number(pins.has(b.id)) - Number(pins.has(a.id))
      || (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
}

function basename(path) {
  return path?.split(/[\\/]/).filter(Boolean).at(-1) || ''
}

export function buildBooks(workspaces, sessions, saved, ungroupedName, options = {}) {
  const archived = new Set(workspaces.archivedSessionIds ?? [])
  const pinnedSessions = workspaces.pinnedSessionIds ?? []
  const pinnedProjects = new Set(options.pinnedProjects ?? [])
  const hiddenProjects = new Set(options.hiddenProjects ?? [])
  const current = options.current ?? currentSessionId(sessions)
  const grouped = new Set((workspaces.items ?? []).flatMap(row => row.sessionIds ?? []))
  const loose = (sessions.ids ?? []).filter(id => {
    if (grouped.has(id)) return false
    const session = sessions.byId?.[id]
    return session !== undefined && session.origin !== 'subagent' && session.origin !== 'side'
  })
  const rows = [...(workspaces.items ?? [])]
  if (loose.length) rows.push({ path: '', title: ungroupedName, sessionIds: loose })
  const books = rows.map(row => {
    const key = row.workspaceId || 'ungrouped'
    const value = saved(key) ?? {}
    const folder = basename(row.path)
    const hostTitle = typeof row.title === 'string' ? row.title.trim() : ''
    const savedName = typeof value.name === 'string' ? value.name.trim() : ''
    const name = hostTitle || savedName || folder || ungroupedName
    const memberIds = (row.sessionIds ?? []).filter(id => typeof id === 'string')
    let activeCount = 0, archivedCount = 0, lastActiveAt = 0
    const counted = new Set()
    for (const id of memberIds) {
      if (counted.has(id)) continue
      counted.add(id)
      const session = sessions.byId?.[id]
      if (!session || session.origin === 'subagent' || session.origin === 'side') continue
      if (typeof session.updatedAt === 'number' && session.updatedAt > lastActiveAt) lastActiveAt = session.updatedAt
      if (session.blank) continue
      if (archived.has(id)) archivedCount++
      else activeCount++
    }
    if (lastActiveAt === 0) {
      const parsed = Date.parse(row.updatedAt ?? '')
      if (Number.isFinite(parsed)) lastActiveAt = parsed
    }
    return {
      key,
      id: row.workspaceId,
      path: row.path || '',
      folder: folder || name,
      name,
      category: typeof value.category === 'string' ? value.category.trim() : '',
      color: typeof value.color === 'string' ? value.color : '',
      icon: typeof value.icon === 'string' ? value.icon : 'folder',
      status: value.status === 'completed' ? 'completed' : 'developing',
      // Older builds offered three levels; only "show the dot" and "hide it" differed in effect.
      notifications: value.notifications === 'all' ? 'all' : 'none',
      pinned: row.workspaceId !== undefined && pinnedProjects.has(row.workspaceId),
      hidden: row.workspaceId !== undefined && hiddenProjects.has(row.workspaceId),
      memberIds,
      activeCount,
      archivedCount,
      lastActiveAt,
      allSessions: memberIds.map(id => sessions.byId?.[id]).filter(Boolean),
      chapters: chapterList(memberIds, sessions.byId ?? {}, archived, { current, pinned: pinnedSessions }),
      current,
    }
  })
  // Pinned books keep their host order at the top; the rest keep the host order too.
  return [...books.filter(book => book.pinned), ...books.filter(book => !book.pinned)]
}

/**
 * One copy formula for shelf covers, the cover wall and the live editor preview,
 * so the same book can never describe its counts or status two different ways.
 */
export function coverText(t, { category = '', status = 'developing', hasProject = true, activeCount = 0, archivedCount = 0 } = {}) {
  const categoryText = typeof category === 'string' ? category.trim() : ''
  const statusText = t(status === 'completed' ? 'project.status.completed' : 'project.status.developing')
  const imprint = categoryText || (hasProject ? statusText : t('shelf.ungrouped'))
  const parts = []
  if (categoryText) parts.push(statusText)
  parts.push(t(activeCount === 1 ? 'shelf.countOne' : 'shelf.count', { n: activeCount }))
  if (archivedCount > 0) parts.push(t('shelf.archivedCount', { n: archivedCount }))
  return { imprint, caption: parts.join(' · ') }
}

export function categoryList(books) {
  return [...new Set(books.map(book => book.category).filter(Boolean))]
}

/** Order the cover wall without losing the pinned books that lead the shelf. */
export function sortBooks(books, mode = 'default') {
  if (mode !== 'recent' && mode !== 'name') return books
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
  const compare = mode === 'recent'
    ? (a, b) => (b.lastActiveAt ?? 0) - (a.lastActiveAt ?? 0) || collator.compare(a.name, b.name)
    : (a, b) => collator.compare(a.name, b.name)
  return [
    ...books.filter(book => book.pinned).sort(compare),
    ...books.filter(book => !book.pinned).sort(compare),
  ]
}

export function matchBook(book, query) {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) return true
  return [book.name, book.folder, book.category, book.path].some(value =>
    typeof value === 'string' && value.toLocaleLowerCase().includes(needle))
}

/** Every ordinary conversation across the shelf, newest first. */
export function searchableSessions(books, archived) {
  const seen = new Set()
  const rows = []
  for (const book of books) {
    for (const id of book.memberIds) {
      if (seen.has(id) || archived.has(id)) continue
      seen.add(id)
      const session = book.allSessions.find(row => row.id === id)
      if (!session || session.blank || session.origin === 'subagent' || session.origin === 'side') continue
      rows.push({ session, book })
    }
  }
  return rows.sort((a, b) => (b.session.updatedAt ?? 0) - (a.session.updatedAt ?? 0))
}

/** Running and waiting are separate facts; a pending confirmation pauses the spinner. */
export function bookActivity(book, statuses) {
  let running = 0, waiting = 0, unread = 0
  for (const id of new Set(book.memberIds ?? [])) {
    const status = statuses.get(id)
    if (status?.pendingInteraction) waiting++
    else if (status?.running) running++
    if (status?.completionUnread) unread++
  }
  return { running, waiting, unread }
}

/** Compact relative-time bucket shared by book rows and the editor preview. */
export function relativeTime(at, now) {
  if (typeof at !== 'number' || !Number.isFinite(at)) return { unit: 'now', n: 0 }
  const MIN = 60_000, HOUR = 3_600_000, DAY = 86_400_000
  const diff = Math.max(0, now - at)
  if (diff < MIN) return { unit: 'now', n: 0 }
  if (diff < HOUR) return { unit: 'minutes', n: Math.floor(diff / MIN) }
  if (diff < DAY) return { unit: 'hours', n: Math.floor(diff / HOUR) }
  if (diff < 30 * DAY) return { unit: 'days', n: Math.floor(diff / DAY) }
  if (diff < 365 * DAY) return { unit: 'months', n: Math.floor(diff / (30 * DAY)) }
  return { unit: 'years', n: Math.floor(diff / (365 * DAY)) }
}

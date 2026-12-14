import assert from 'node:assert/strict'
import test from 'node:test'
import {
  readCover, writeCover, chapterList, matchBook, buildBooks, bookActivity, readPrefs, writePrefs,
  currentSessionId, categoryList, searchableSessions, relativeTime, PREFS_KEY, coverText,
  sortBooks,
} from '../src/library.mjs'

test('damaged settings fall back and editing one cover preserves the others', () => {
  const data = new Map()
  const storage = { setItem: (k, v) => data.set(k, v), getItem: k => data.get(k) ?? null }
  writeCover(storage, 'first', { color: 'rose' })
  writeCover(storage, 'second', { color: 'amber' })
  assert.deepEqual(readCover(storage, 'first'), { color: 'rose' })
  assert.deepEqual(readCover({ getItem: () => '{' }, 'first'), {})
  assert.deepEqual(readCover(storage, 'second'), { color: 'amber' })
})

test('view preferences survive damage and deduplicate pinned projects', () => {
  const data = new Map()
  const storage = { setItem: (k, v) => data.set(k, v), getItem: k => data.get(k) ?? null }
  assert.deepEqual(readPrefs(storage), { pinnedProjects: [], hiddenProjects: [] })
  storage.setItem(PREFS_KEY, '{')
  assert.deepEqual(readPrefs(storage), { pinnedProjects: [], hiddenProjects: [] })
  assert.deepEqual(writePrefs(storage, { pinnedProjects: ['a', '', 'a', 3, 'b'], hiddenProjects: ['b', 'b', '', 3, 'c'] }), { pinnedProjects: ['a', 'b'], hiddenProjects: ['b', 'c'] })
  assert.deepEqual(readPrefs(storage), { pinnedProjects: ['a', 'b'], hiddenProjects: ['b', 'c'] })
  assert.deepEqual(writePrefs(storage, null), { pinnedProjects: [], hiddenProjects: [] })
  storage.setItem(PREFS_KEY, JSON.stringify({ pinnedProjects: ['legacy'] }))
  assert.deepEqual(readPrefs(storage), { pinnedProjects: ['legacy'], hiddenProjects: [] })
})

test('recent chapters exclude missing, archived, blank, side and nested sessions', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
  const rows = {
    a: { id: 'a', updatedAt: 1 }, b: { id: 'b', updatedAt: 2 }, c: { blank: true },
    d: { origin: 'subagent' }, e: {}, f: { origin: 'side' }, g: { id: 'g', updatedAt: 3 },
  }
  assert.deepEqual(chapterList(ids, rows, new Set(['e'])).map(item => item.id), ['g', 'b', 'a'])
})

test('catalog matches the project name, folder, category and path', () => {
  const book = { folder: 'PaperAtlas', name: '星图', category: '旅行', path: '/work/PaperAtlas' }
  for (const q of ['ATLAS', ' 星图 ', '旅行', '/work', '']) assert.ok(matchBook(book, q))
  assert.equal(matchBook(book, '电台'), false)
})

test('existing memberships and loose conversations survive the bookshelf projection', () => {
  const a = { id: 'a', title: 'Chapter A', updatedAt: 1 }
  const b = { id: 'b', title: 'Loose', updatedAt: 2 }
  const workspace = { workspaceId: 'p', path: '/work/FolderTitle', title: 'Project alias', sessionIds: ['a', 'archived', 'blank', 'child', 'side'] }
  const snapshot = { items: [workspace], archivedSessionIds: ['archived'], pinnedSessionIds: [] }
  const sessions = {
    ids: ['a', 'b', 'archived', 'blank', 'child', 'side'],
    byId: {
      a, b, archived: { id: 'archived' }, blank: { id: 'blank', blank: true },
      child: { id: 'child', origin: 'subagent' }, side: { id: 'side', origin: 'side' },
    },
  }
  const before = JSON.stringify({ snapshot, sessions })
  const books = buildBooks(snapshot, sessions, () => ({}), 'Ungrouped')
  assert.deepEqual(books.map(book => book.key), ['p', 'ungrouped'])
  assert.equal(books[0].folder, 'FolderTitle')
  // The host title is the single display name; the folder remains available for the cover subtitle.
  assert.equal(books[0].name, 'Project alias')
  assert.deepEqual(books[0].chapters.map(session => session.id), ['a'])
  assert.deepEqual(books[1].chapters.map(session => session.id), ['b'])
  assert.equal(JSON.stringify({ snapshot, sessions }), before)
})

test('host titles win over stale saved names, while saved appearance and legacy notification modes normalize', () => {
  const snapshot = { items: [{ workspaceId: 'w', path: '/x/Cloth', title: 'Fresh name', sessionIds: [] }], archivedSessionIds: [], pinnedSessionIds: [] }
  const books = buildBooks(snapshot, { ids: [], byId: {} }, () => ({
    name: 'Stale name', color: 'teal', icon: 'globe', category: ' 工作 ', status: 'completed', notifications: 'mentions',
  }), 'Ungrouped')
  assert.equal(books[0].name, 'Fresh name')
  assert.equal(books[0].folder, 'Cloth')
  assert.equal(books[0].category, '工作')
  assert.equal(books[0].status, 'completed')
  assert.equal(books[0].notifications, 'none')
  const legacy = buildBooks(snapshot, { ids: [], byId: {} }, () => ({ notifications: 'all', status: 'weird' }), 'Ungrouped')
  assert.equal(legacy[0].notifications, 'all')
  assert.equal(legacy[0].status, 'developing')
})

test('pinned books lead in host order and the active blank conversation stays available', () => {
  const rows = { a: { id: 'a', updatedAt: 5 }, pin: { id: 'pin', updatedAt: 1 }, blank: { id: 'blank', blank: true, updatedAt: 2 }, old: { id: 'old', updatedAt: 0 } }
  const ids = Object.keys(rows), archived = new Set(['old'])
  assert.deepEqual(chapterList(ids, rows, archived, { current: 'blank', pinned: ['pin'] }).map(session => session.id), ['blank', 'pin', 'a'])
  assert.deepEqual(chapterList(ids, rows, archived, { archives: true }).map(session => session.id), ['old'])
  const snapshot = {
    items: [
      { workspaceId: 'one', path: '/one', title: 'One', sessionIds: [] },
      { workspaceId: 'two', path: '/two', title: 'Two', sessionIds: [] },
    ],
    archivedSessionIds: [], pinnedSessionIds: [],
  }
  const books = buildBooks(snapshot, { ids: [], byId: {} }, () => ({}), 'Ungrouped', { pinnedProjects: ['two'] })
  assert.deepEqual(books.map(book => book.key), ['two', 'one'])
  assert.equal(books[0].pinned, true)
  assert.equal(books[0].hidden, false)
  const hidden = buildBooks(snapshot, { ids: [], byId: {} }, () => ({}), 'Ungrouped', { hiddenProjects: ['one'] })
  assert.equal(hidden.find(book => book.key === 'one').hidden, true)
  assert.equal(hidden.find(book => book.key === 'two').hidden, false)
})

test('the current conversation resolves side and subagent rows to their ancestor', () => {
  const sessions = {
    byId: {
      root: { id: 'root', retainedBy: {} },
      child: { id: 'child', origin: 'subagent', parentId: 'root', retainedBy: { mainView: 1 } },
      side: { id: 'side', origin: 'side', parentId: 'root', retainedBy: {} },
    },
  }
  assert.equal(currentSessionId(sessions), 'root')
  assert.equal(currentSessionId({ byId: { a: { id: 'a', retainedBy: { mainView: 0 } } } }), undefined)
  assert.equal(currentSessionId({ byId: { s: { id: 's', origin: 'side', parentId: 'missing', retainedBy: { mainView: 2 } } } }), 's')
})

test('search index keeps ordinary conversations across books, newest first, and hides archived rows', () => {
  const a = { id: 'a', title: 'Alpha', updatedAt: 10 }
  const b = { id: 'b', title: 'Beta', updatedAt: 20 }
  const blank = { id: 'blank', blank: true, updatedAt: 30 }
  const sub = { id: 'sub', origin: 'subagent', updatedAt: 40 }
  const books = [
    { key: 'x', memberIds: ['a', 'blank', 'missing'], allSessions: [a, blank] },
    { key: 'y', memberIds: ['b', 'sub'], allSessions: [b, sub] },
  ]
  const rows = searchableSessions(books, new Set(['empty']))
  assert.deepEqual(rows.map(row => row.session.id), ['b', 'a'])
  assert.deepEqual(rows.map(row => row.book.key), ['y', 'x'])
  assert.deepEqual(searchableSessions(books, new Set(['a'])).map(row => row.session.id), ['b'])
  assert.deepEqual(categoryList([{ category: 'A' }, { category: '' }, { category: 'A' }, { category: 'B' }]), ['A', 'B'])
})

test('project activity counts live conversations once, tracks unread, and treats confirmations as waiting', () => {
  const book = { memberIds: ['run', 'run', 'wait', 'idle', 'missing'] }
  const statuses = new Map([
    ['run', { running: true }],
    ['wait', { running: true, pendingInteraction: { kind: 'approval' }, completionUnread: true }],
    ['idle', { running: false, completionUnread: true }],
  ])
  assert.deepEqual(bookActivity(book, statuses), { running: 1, waiting: 1, unread: 2 })
  assert.deepEqual(bookActivity(book, new Map()), { running: 0, waiting: 0, unread: 0 })
})

test('books carry consistent active/archived counts and last activity for rows, covers and the editor', () => {
  const snapshot = {
    items: [{ workspaceId: 'w', path: '/x/Cloth', title: 'Cloth', sessionIds: ['a', 'arch', 'blank', 'sub', 'side'] }],
    archivedSessionIds: ['arch'], pinnedSessionIds: [],
  }
  const sessions = {
    ids: ['a', 'arch', 'blank', 'sub', 'side'],
    byId: {
      a: { id: 'a', updatedAt: 5 }, arch: { id: 'arch', updatedAt: 9 }, blank: { id: 'blank', blank: true, updatedAt: 7 },
      sub: { id: 'sub', origin: 'subagent', updatedAt: 99 }, side: { id: 'side', origin: 'side', updatedAt: 99 },
    },
  }
  const [book] = buildBooks(snapshot, sessions, () => ({}), 'Ungrouped')
  assert.equal(book.activeCount, 1)
  assert.equal(book.archivedCount, 1)
  assert.equal(book.lastActiveAt, 9)
  assert.equal(book.chapters.map(session => session.id).join(','), 'a')
})

test('one cover copy builder explains active and archived counts identically everywhere', () => {
  const dict = {
    'project.status.completed': '已完成', 'project.status.developing': '进行中', 'shelf.count': '{n} 个会话',
    'shelf.countOne': '{n} 个会话', 'shelf.archivedCount': '已归档 {n}', 'shelf.ungrouped': '未分组',
  }
  const t = (key, vars) => (dict[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => String(vars?.[name] ?? ''))
  assert.deepEqual(coverText(t, { category: '写作', activeCount: 1, archivedCount: 1 }), { imprint: '写作', caption: '进行中 · 1 个会话 · 已归档 1' })
  assert.deepEqual(coverText(t, { category: '观星', status: 'completed', activeCount: 2 }), { imprint: '观星', caption: '已完成 · 2 个会话' })
  assert.deepEqual(coverText(t, { category: '', status: 'developing', activeCount: 0, archivedCount: 0 }), { imprint: '进行中', caption: '0 个会话' })
  assert.deepEqual(coverText(t, { category: '', hasProject: false, activeCount: 0 }), { imprint: '未分组', caption: '0 个会话' })
})

test('relative time buckets align across minutes, hours, days, months and years', () => {
  const now = 1_000_000_000_000
  const MIN = 60_000, HOUR = 3_600_000, DAY = 86_400_000
  assert.deepEqual(relativeTime(now - 10_000, now), { unit: 'now', n: 0 })
  assert.deepEqual(relativeTime(now - 5 * MIN, now), { unit: 'minutes', n: 5 })
  assert.deepEqual(relativeTime(now - 3 * HOUR, now), { unit: 'hours', n: 3 })
  assert.deepEqual(relativeTime(now - 2 * DAY, now), { unit: 'days', n: 2 })
  assert.deepEqual(relativeTime(now - 61 * DAY, now), { unit: 'months', n: 2 })
  assert.deepEqual(relativeTime(now - 400 * DAY, now), { unit: 'years', n: 1 })
  assert.deepEqual(relativeTime(undefined, now), { unit: 'now', n: 0 })
})

test('the cover wall can sort by activity or name while keeping pinned books on top', () => {
  const books = [
    { key: 'a', name: 'Bravo', lastActiveAt: 10, pinned: true },
    { key: 'b', name: 'Alpha', lastActiveAt: 30, pinned: false },
    { key: 'c', name: 'Charlie', lastActiveAt: 20, pinned: false },
    { key: 'd', name: 'Delta', lastActiveAt: 40, pinned: true },
  ]
  assert.deepEqual(sortBooks(books, 'default'), books)
  assert.deepEqual(sortBooks(books, 'recent').map(book => book.key), ['d', 'a', 'b', 'c'])
  assert.deepEqual(sortBooks(books, 'name').map(book => book.key), ['a', 'd', 'b', 'c'])
  assert.deepEqual(sortBooks(books, 'unexpected').map(book => book.key), ['a', 'b', 'c', 'd'])
  assert.deepEqual(books.map(book => book.key), ['a', 'b', 'c', 'd'])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { watchNewProjects, chooseProjectDirectory } from '../src/project-flow.mjs'

test('initial and reconnected workspaces are not treated as new projects', () => {
  let snapshot = { phase: 'ready', items: [{ workspaceId: 'existing' }] }
  const listeners = new Set(), added = []
  const source = { getSnapshot: () => snapshot, subscribe: f => { listeners.add(f); return () => listeners.delete(f) } }
  const set = value => { snapshot = value; for (const f of listeners) f() }
  const release = watchNewProjects(source, row => added.push(row.workspaceId))
  set({ phase: 'ready', items: [{ workspaceId: 'existing' }, { workspaceId: 'new' }] })
  set(snapshot)
  set({ phase: 'ready', items: [...snapshot.items, { workspaceId: 'second' }] })
  assert.deepEqual(added, ['new', 'second'])
  set({ phase: 'connecting', items: [] })
  set({ phase: 'ready', items: [{ workspaceId: 'after-reconnect' }] })
  assert.deepEqual(added, ['new', 'second'])
  release()
  set({ phase: 'ready', items: [...snapshot.items, { workspaceId: 'disposed' }] })
  assert.equal(listeners.size, 0)
  assert.deepEqual(added, ['new', 'second'])
})

test('desktop bridge, host picker, cancel and in-app browse fallback choose the right interaction', async () => {
  let hostCalls = 0
  assert.deepEqual(await chooseProjectDirectory({ desktop: { pick: async () => '/book' }, uiWorkspace: { pickDirectory: async () => { hostCalls++; return '/host' } } }), { kind: 'native', path: '/book' })
  assert.equal(hostCalls, 0)
  assert.deepEqual(await chooseProjectDirectory({ uiWorkspace: { pickDirectory: async () => '/host' } }), { kind: 'native', path: '/host' })
  assert.deepEqual(await chooseProjectDirectory({ desktop: { pick: async () => null } }), { kind: 'native', path: null })
  assert.deepEqual(await chooseProjectDirectory({ uiWorkspace: { pickDirectory: async () => null } }), { kind: 'native', path: null })
  // A remote browser reports that no native chooser exists: the shelf opens its own folder browser.
  assert.deepEqual(await chooseProjectDirectory({ uiWorkspace: { pickDirectory: async () => { throw new Error('directory-picker/unavailable') } } }), { kind: 'browse' })
  assert.deepEqual(await chooseProjectDirectory({}), { kind: 'browse' })
})

test('DSH first-use preparation leaves onboarding clear and subsequent additions open setup', () => {
  let snapshot = { phase: 'ready', items: [] }, notify
  const source = { getSnapshot: () => snapshot, subscribe: f => { notify = f; return () => {} } }
  const added = []
  watchNewProjects(source, row => added.push(row.workspaceId))
  snapshot = { phase: 'ready', items: [{ workspaceId: 'default', title: 'default-workspace', path: '/Documents/DeepSeek Harness/default-workspace' }] }; notify()
  snapshot = { phase: 'ready', items: [...snapshot.items, { workspaceId: 'first-user-project', title: 'My book', path: '/my-book' }] }; notify()
  assert.deepEqual(added, ['first-user-project'])
})

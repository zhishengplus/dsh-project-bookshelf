import test from 'node:test'
import assert from 'node:assert/strict'
import { registerProjectMenus, projectMenuTarget } from '../src/project-menu.mjs'

function makeContext({ permissions = new Set(['rename']), book = { id: 'own', name: 'Notebook', path: '/notebook' } } = {}) {
  const state = { contribution: undefined, selected: undefined, disposals: 0, requests: [], permissions }
  const ctx = {
    effect: f => f(),
    locale: { getLocale: () => ({ active: 'zh-CN' }) },
    workspaces: { list: { getSnapshot: () => ({ items: [{ workspaceId: 'own' }] }) } },
    remoteAccess: { source: (_kind, id, action) => ({ getSnapshot: () => id === 'own' && state.permissions.has(action.split('/')[1]) }) },
    contextMenus: {
      register: contribution => { state.contribution = contribution },
      resolve: target => {
        assert.equal(target.value.workspaceId, 'own')
        return {
          ready: Promise.resolve(),
          source: {
            getSnapshot: () => [
              { id: 'workspace.rename/rename' }, { id: 'workspace.appearance/appearance' },
              { id: 'open-in-app.workspace/reveal', label: '在文件夹显示' }, { id: 'workspace.delete/delete' },
            ],
          },
          select: id => { state.selected = id },
          dispose: () => { state.disposals++ },
        }
      },
    },
  }
  registerProjectMenus(ctx, request => state.requests.push(request))
  return state
}

test('project menu owns pin, dialogs and native folder actions while respecting permissions', async () => {
  const book = { id: 'own', name: 'Notebook', path: '/notebook' }
  const state = makeContext()
  assert.equal(projectMenuTarget({}), undefined)
  assert.equal(projectMenuTarget(book).value, book)

  const entries = await state.contribution.resolve(book, new AbortController().signal)
  assert.deepEqual(entries.map(entry => entry.id), ['pin', 'rename', 'settings', 'hide', 'open-in-app.workspace/reveal'])
  entries[0].run()
  assert.equal(state.requests[0].action, 'pin')
  assert.equal(state.requests[0].book, book)
  entries[1].run()
  assert.equal(state.requests[1].action, 'rename')
  entries[2].run()
  assert.equal(state.requests[2].action, 'settings')
  entries[3].run()
  assert.equal(state.requests[3].action, 'hide')
  await entries[4].run()
  assert.equal(state.selected, 'open-in-app.workspace/reveal')
  assert.equal(state.disposals, 2)

  const pinned = await state.contribution.resolve({ ...book, pinned: true }, new AbortController().signal)
  assert.equal(pinned[0].id, 'unpin')
  pinned[0].run()
  assert.equal(state.requests.at(-1).action, 'unpin')
  const hidden = await state.contribution.resolve({ ...book, hidden: true }, new AbortController().signal)
  assert.equal(hidden.find(entry => entry.id === 'unhide').label, '取消隐藏')
  hidden.find(entry => entry.id === 'unhide').run()
  assert.equal(state.requests.at(-1).action, 'unhide')

  state.permissions.clear()
  state.permissions.add('delete')
  const limited = await state.contribution.resolve(book, new AbortController().signal)
  assert.deepEqual(limited.map(entry => entry.id), ['pin', 'settings', 'hide', 'open-in-app.workspace/reveal', 'delete'])
  assert.equal(limited.at(-1).danger, true)
  assert.deepEqual(await state.contribution.resolve({ ...book, id: 'removed' }, new AbortController().signal), [])
})

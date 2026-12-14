/** Observe local workspace additions after the initial ready snapshot. */
export function watchNewProjects(source, onAdded) {
  let known
  const update = () => {
    const snapshot = source.getSnapshot()
    if (snapshot.phase !== 'ready') { known = undefined; return }
    const previous = known
    known = new Set(snapshot.items.map(row => row.workspaceId))
    if (previous) for (const row of snapshot.items) {
      // DSH prepares this reserved first-use workspace during startup.
      const automaticDefault = previous.size === 0 && row.title === 'default-workspace'
        && row.path?.split(/[\\/]/).filter(Boolean).at(-1) === 'default-workspace'
      if (automaticDefault) continue
      if (!previous.has(row.workspaceId)) onAdded(row)
    }
  }
  const release = source.subscribe(update)
  update()
  return release
}

/**
 * Ask for a project directory through the host's chooser. When no native
 * chooser exists (a remote web session, for example) the caller opens the
 * bookshelf's own folder browser instead. A cancelled chooser is not an error.
 */
export async function chooseProjectDirectory({ desktop, uiWorkspace } = {}) {
  try {
    if (desktop && typeof desktop.pick === 'function') {
      const path = await desktop.pick()
      return { kind: 'native', path: path ?? null }
    }
    if (uiWorkspace && typeof uiWorkspace.pickDirectory === 'function') {
      const path = await uiWorkspace.pickDirectory()
      return { kind: 'native', path: path || null }
    }
    return { kind: 'browse' }
  } catch {
    return { kind: 'browse' }
  }
}

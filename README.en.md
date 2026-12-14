<div align="center">

<img src="icon.svg" width="62" alt="Project Bookshelf icon: three books standing on a shelf">

# Project Bookshelf

**Bind your workspaces into books; file every conversation as a chapter.**

[中文](README.md) · Version **2.2.0** (DSH ≥ 0.3.0-rc.2) · [MIT](LICENSE)

</div>

![Project Bookshelf: a persistent project index in the sidebar with the current book open as a table of contents](docs/media/shelf.png)

Project Bookshelf replaces DSH's left workspace list with a compact shelf: every project is a book with a spine and a cover motif, and every conversation is a chapter inside it. It adopts your existing projects and conversations on install and never moves or recreates your data.

## 2.2 Hide projects

- **Tuck away projects when the shelf grows.** The project menu (each row's “…” or a cover's “…” menu) gains Hide project / Unhide project. Hidden projects leave the shelf, search and cover wall by default; their folder, conversations and cover settings stay untouched.
- **Bring them back anytime.** The bottom of the shelf shows “{n} hidden”; open it to see and unhide projects, and an all-hidden shelf tells you where to restore them.
- **Still browse them on the cover wall.** The cover wall toolbar has a “{n} hidden” toggle that includes hidden projects for the moment (marked “Hidden”), alongside the existing default / recently active / name sorting.

## What 2.1 streamlines

2.0 rebuilt the structure; 2.1 shortens the everyday moves and removes visual noise. Data formats, storage keys and compatibility (DSH 0.3.0-rc.2 or a 0.3-series release) are unchanged.

- **Search is always in the header.** Click it or press `/`. An empty query lists recent conversations plus quick actions (add project, cover wall, original workspace); typing can match quick actions too.
- **Switching projects starts a new conversation (Codex logic).** Clicking another project — a row, a cover on the cover wall or a project result in search — lands on its blank conversation; open any older chapter from the expanded table of contents to pick it back up.
- **One click to a new conversation.** Hover a project row and the relative time becomes a “+” button in place — no layout jump, no need to expand the book first.
- **Statuses are easier to tell apart.** Working uses the primary colour, waiting uses the warning colour; a summary strip appears only while something is working or waiting for you.
- **The cover wall is easier to browse.** Four covers per row, default / recently active / name sorting (pinned books first), category counts, a visible “…” menu on each cover, and arrow / Home / End keyboard navigation.
- **Smaller frictions removed.** Opening a book scrolls the current chapter into view; cards open with a 160 ms transition that respects reduced-motion; the bindery switches colours and motifs with arrow keys and shows the selected names; new projects select the folder name for instant renaming; the rename dialog selects its text on open.

## What 2.0 changes

The 1.x idea — recognise projects by their covers and resume by chapter — stays. The parts that felt cumbersome were rebuilt:

- **Projects stay in the sidebar.** Each project is a row with a small book, its name, category and conversation count. One click expands its chapters and switches the conversation pane to it; clicking the open book folds it. Pinned projects lead the shelf.
- **The cover wall is for browsing and binding.** The header opens a wall of full covers with category filtering and search; Enter or click enters the book. Cover stock colours, motifs and title wrapping were reworked.
- **One search for projects, conversations and message content.** Click search or press `/` to open a command palette. ↑/↓ select, Enter opens, Esc closes. From two characters on it also queries the host's conversation content index when the deployment enables one.
- **Status lives on the rows.** Conversation rows show relative time, a working spinner, a waiting dot, unread and pinned marks; book rows roll up working and waiting counts; covers carry the same signal.
- **Common actions are visible.** Every book row has a “…” menu and the cover wall supports right-click: rename, project settings, pin, show in folder, archive all conversations, remove workspace. Conversations keep DSH's native menu (rename, pin, archive, fork, copy ID, …).
- **The bindery fits one dialog.** Name, 12 bookcloth colours, 12 cover motifs, category tag, project status and unread dot with a live preview. The project name is stored as the DSH workspace title; when the folder name differs it becomes the cover subtitle.
- **Archive, add and removal stay reliable.** Open a book to view and restore archived conversations. Adding uses the system folder chooser, falling back to the built-in folder browser on remote hosts. Removing only drops the workspace registration; folders and session logs are kept.

## Using it

### The shelf

| Action | Result |
| --- | --- |
| Click a project row (switching project) | Expand it and enter its blank new conversation; open older chapters from the list |
| Hover a project row and click “+” | Start a blank conversation in that project immediately |
| Click the open project row | Fold its chapter card |
| Click a chapter | Open that conversation (the current one is marked) |
| “+ New conversation” in the card | Start a blank conversation in that project |
| Pencil in the card | Open project settings |
| “Archived N” / “Show N more” | View archived conversations or expand more chapters |
| “…” at the end of a row, or right-click | Pin/unpin, rename, project settings, show in folder, archive all conversations, remove project |
| Hide project / Unhide project in the project menu | Fold away or restore a project; the “{n} hidden” control at the bottom of the shelf reveals hidden projects |
| Hover “…” on a conversation, or right-click | DSH native conversation menu |

The header holds a search field and three buttons: cover wall, add project, switch to original workspace. The chosen view is remembered; in the original view the “Bookshelf mode” button beside New conversation brings the shelf back.

### Cover wall and search

![Cover wall](docs/media/cover-wall.png)

![Searching projects, conversations and message content in the palette](docs/media/palette.png)

- Cover wall: filter by category or search names, categories and folders; sort by default order, recent activity or name; Enter opens the first match; each cover has a visible “…” project menu (right-click works too); arrow keys, Home and End move between covers; the “Add project” card binds a new book.
- The cover wall's “{n} hidden” toolbar toggle includes hidden projects (marked “Hidden”) without changing their state.
- Search panel: matches project names, folders, categories, quick actions, conversation titles and message snippets returned by the host. Snippets are highlighted and labelled with their project and time. An empty query shows the six most recent conversations and quick actions; matched quick actions can be chosen with ↑/↓ and Enter.
- `/` works while focus is in the shelf or on a blank page; it never steals keys from inputs, terminals or editors.

![Project settings](docs/media/editor.png)

In the bindery, arrow keys switch the cloth colour and motif and the selected names are shown beside each label. New projects open with the folder name selected; the rename dialog selects the project name on open.

### Data and compatibility

- **Project name** is stored in the DSH workspace title (written with `ctx.workspaces.rename`).
- **Cover cloth, motif, category, status and unread preference** live in browser local storage under the 1.x keys `dsh.project-bookshelf.v1.<workspaceId>`, so covers from 1.x carry over.
- **Pinned projects and hidden projects** are stored in `dsh.project-bookshelf.prefs.v2` (`pinnedProjects`, `hiddenProjects`).
- **Archived conversations** and pinned conversations remain owned by DSH; the plugin reads and restores archived rows without storing archive state.
- Removing a project only calls the DSH workspace delete endpoint: the folder and conversation history are kept.
- 2.0 drops the runtime dependency on the host UI primitives package (it ships its own icons, dialog layer and CSS) and depends only on the host-provided React and React DOM. It requires DSH **0.3.0-rc.2** or a 0.3-series release; upgrade DSH before installing 2.0 over an older 1.x install.

### Adding a project

The desktop app uses the system folder chooser. On a remote browser or a host without a system chooser, the built-in folder browser opens (path field, breadcrumbs, parent and use-this-folder). After choosing a folder the bindery dialog opens first; the project is only registered and its cover saved when you click Create project, so Cancel leaves nothing half-created. Projects added from another surface such as the original workspace raise “New project setup”, which can be saved or set up later. A DSH sign-in or model notice on an unconfigured host belongs to DSH, not this plugin.

## Install

- Search for **Project Bookshelf** under Plugins → Discover (subject to the market's listed version).
- Or download a `.tgz` from [Releases](https://github.com/zhishengplus/dsh-project-bookshelf/releases/latest) and install it as a local plugin; CLI users can run `dsh plugin --profile web add <package path>` (`--profile desktop` inside the Desktop built-in command).
- Local development: `npm ci && npm test && npm run build`, then install the repository root as a local plugin. The prebuilt `client.js` lives at the repository root.

## Development and verification

```sh
npm ci
npm test        # pure logic tests
npm run build   # emits client.js from src/ with esbuild
```

- Unit tests cover shelf projection, activity and relative-time buckets, archive filtering, pinned ordering, cover-wall sorting, current-conversation ownership (including side/subagent ancestry), project-menu permissions and targets, and directory-picker fallback.
- 19 end-to-end scenarios passed in an isolated Windows DSH **0.3.0-rc.2** Web host with Edge (Playwright core): shelf rendering and pin ordering, the empty palette's recent conversations and quick actions, opening the cover wall from a quick action, switching projects landing on a blank new conversation while older chapters stay selectable, starting a conversation in one click from a hovered row, folding, `/` search, title search, message-content search, cover-wall menu/sort/arrow keys, cover-wall filtering and Enter, project menu pin/hide/unhide/rename/settings/removal confirmation, changing cloth colour with arrow keys in the bindery, a single-cancel removal confirmation inside settings, session menu rename, automatic archive view for an archive-only book returning to conversations after the last restore, creating a project and saving its cover, removal keeping folders and session logs, and original/bookshelf view round-trip. Zero plugin errors on the runtime console.
- The folder browser was also verified end-to-end against a host whose directory picker resolves to the browse capability.
- Screenshots use fictional projects and an isolated test library. macOS and Linux were not verified on hardware. Live status (working/needs you) is read from DSH's status table and covered by tests with fixed status data.

[Changelog](CHANGELOG.md) · [MIT license](LICENSE) · [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

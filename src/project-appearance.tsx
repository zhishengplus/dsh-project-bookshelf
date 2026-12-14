/** Controlled project naming, bookbinding appearance, category, status and badge form. */
import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Modal } from './Modal'
import { createCopy } from './locales'
import { IconCheck, IconClose, IconTrash } from './icons'
import { MiniCover, ProjectCover, coverColors, coverIcons, coverInk, folderTitle, type ProjectColor, type ProjectIcon } from './ProjectCover'
import { coverText } from './library.mjs'
import css from './project-appearance.module.css'

export type { ProjectColor, ProjectIcon } from './ProjectCover'
/** Kept for older persisted covers; only "show badge" and "hide badge" differ in effect. */
export type ProjectNotificationMode = 'all' | 'mentions' | 'none'
export type ProjectStatus = 'developing' | 'completed'

export interface ProjectAppearanceValue {
  name: string
  color: ProjectColor
  icon: ProjectIcon
  category: string
  notifications: ProjectNotificationMode
  status: ProjectStatus
}

const STATUSES: readonly ProjectStatus[] = ['developing', 'completed']

export interface ProjectAppearanceProps {
  value: ProjectAppearanceValue
  defaultName: string
  onChange: (value: ProjectAppearanceValue) => void
  disabled?: boolean
  categories?: readonly string[] | undefined
  language?: string | undefined
  /** Select the default project name on first focus so typing replaces it. */
  autoSelectName?: boolean | undefined
}

/** The controlled fields of the bookbinding dialog. */
export function ProjectAppearance({
  value, defaultName, onChange, disabled = false, categories = [], language = 'zh-CN', autoSelectName = false,
}: ProjectAppearanceProps) {
  const { t } = createCopy(language)
  const nameId = useId()
  const categoryId = useId()
  const categoryListId = useId()
  const nameSelected = useRef(false)
  const suggestions = [...new Set(categories.map(category => category.trim()).filter(Boolean))]
  const update = <K extends keyof ProjectAppearanceValue>(key: K, next: ProjectAppearanceValue[K]): void => {
    onChange({ ...value, [key]: next })
  }
  const stepChoice = (event: KeyboardEvent<HTMLDivElement>, items: readonly string[], current: string,
    key: 'color' | 'icon', apply: (next: string) => void): void => {
    const moves: Record<string, number> = {
      ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1,
    }
    let next: string | undefined
    if (event.key === 'Home') next = items[0]
    else if (event.key === 'End') next = items.at(-1)
    else {
      const delta = moves[event.key]
      if (delta === undefined) return
      const index = Math.max(0, items.indexOf(current))
      next = items[(index + delta + items.length) % items.length]
    }
    if (next === undefined) return
    event.preventDefault()
    apply(next)
    const selector = key === 'color' ? `[data-color="${next}"]` : `[data-icon="${next}"]`
    event.currentTarget.querySelector<HTMLButtonElement>(selector)?.focus()
  }
  const showUnread = value.notifications === 'all'
  const folder = defaultName || folderTitle('')
  return <div className={css.form}>
    <div className={css.field}>
      <label className={css.label} htmlFor={nameId}>{t('project.name.label')}</label>
      <div className={css.nameRow}>
        <input id={nameId} className={css.input} value={value.name} disabled={disabled} maxLength={120}
          placeholder={defaultName || t('project.name.placeholder')} data-modal-autofocus
          onFocus={event => {
            if (autoSelectName && !nameSelected.current) {
              nameSelected.current = true
              event.currentTarget.select()
            }
          }}
          onChange={event => { update('name', event.target.value) }} />
        {folder && value.name.trim() !== '' && value.name.trim() !== folder && <button type="button"
          className={css.textButton} disabled={disabled} onClick={() => { update('name', folder) }}>{t('project.name.reset')}</button>}
      </div>
    </div>

    <fieldset className={css.field} disabled={disabled}>
      <legend className={css.label}>{t('project.color.label')}<span className={css.legendValue}>{t(`project.color.${value.color}`)}</span></legend>
      <div className={css.swatches}
        onKeyDown={event => stepChoice(event, coverColors, value.color, 'color', next => { update('color', next as ProjectColor) })}>
        {coverColors.map(color => <button key={color} type="button" className={css.swatch} data-color={color}
          style={coverInk(color)} title={t(`project.color.${color}`)} aria-label={t(`project.color.${color}`)}
          aria-pressed={value.color === color} disabled={disabled} onClick={() => { update('color', color) }}>
          <span className={css.swatchPaint} />
          {value.color === color && <IconCheck size={13} />}
        </button>)}
      </div>
    </fieldset>

    <fieldset className={css.field} disabled={disabled}>
      <legend className={css.label}>{t('project.icon.label')}<span className={css.legendValue}>{t(`project.icon.${value.icon}`)}</span></legend>
      <div className={css.icons} style={coverInk(value.color)}
        onKeyDown={event => stepChoice(event, coverIcons, value.icon, 'icon', next => { update('icon', next as ProjectIcon) })}>
        {coverIcons.map(icon => <button key={icon} type="button" className={css.iconOption}
          data-icon={icon}
          title={t(`project.icon.${icon}`)} aria-label={t(`project.icon.${icon}`)} aria-pressed={value.icon === icon}
          disabled={disabled} onClick={() => { update('icon', icon) }}>
          <span className={css.sample}><MiniCover icon={icon} /></span>
          <span>{t(`project.icon.${icon}`)}</span>
        </button>)}
      </div>
    </fieldset>

    <div className={css.field}>
      <label className={css.label} htmlFor={categoryId}>{t('project.category.label')}</label>
      <input id={categoryId} className={css.input} value={value.category} disabled={disabled} maxLength={40}
        placeholder={t('project.category.placeholder')} list={suggestions.length ? categoryListId : undefined}
        onChange={event => { update('category', event.target.value) }} />
      {suggestions.length > 0 && <div className={css.categoryChips}>
        {suggestions.map(category => <button key={category} type="button" className={css.categoryChip}
          aria-pressed={value.category.trim() === category} disabled={disabled}
          onClick={() => { update('category', value.category.trim() === category ? '' : category) }}>{category}</button>)}
      </div>}
      {suggestions.length > 0 && <datalist id={categoryListId}>{suggestions.map(category => <option key={category} value={category} />)}</datalist>}
    </div>

    <div className={css.compactRow}>
      <fieldset className={css.field} disabled={disabled}>
        <legend className={css.label}>{t('project.status.label')}</legend>
        <div className={css.segmented}>
          {STATUSES.map(status => <button key={status} type="button" className={css.segment}
            aria-pressed={value.status === status} disabled={disabled}
            onClick={() => { update('status', status) }}>{t(`project.status.${status}`)}</button>)}
        </div>
      </fieldset>
      <div className={css.field}>
        <span className={css.label}>{t('project.unread.label')}</span>
        <button type="button" role="switch" aria-checked={showUnread} className={css.switchRow} disabled={disabled}
          onClick={() => { update('notifications', showUnread ? 'none' : 'all') }}>
          <span className={css.switchText}>{t('project.unread.hint')}</span>
          <span className={css.switchTrack} aria-hidden="true"><span className={css.switchThumb} /></span>
        </button>
      </div>
    </div>
  </div>
}

export interface ProjectAppearanceDialogProps {
  open: boolean
  mode: 'create' | 'edit'
  /** An already-registered project opens its setup dialog from another surface. */
  setup?: boolean
  defaultName: string
  path?: string | undefined
  categories?: readonly string[] | undefined
  activeCount?: number
  archivedCount?: number
  initialValue: ProjectAppearanceValue
  onSubmit: (value: ProjectAppearanceValue) => void | Promise<void>
  /** Removes the project registration only; omit to hide the removal control. */
  onRemove?: (() => Promise<void>) | undefined
  onClose: () => void
  language?: string | undefined
}

/** Render a keyed-by-open project modal, retaining draft and error after failed submissions. */
export function ProjectAppearanceDialog(props: ProjectAppearanceDialogProps) {
  return props.open ? <ProjectAppearanceDialogContent {...props} /> : null
}

function ProjectAppearanceDialogContent({
  mode, setup = false, defaultName, initialValue, path, categories, activeCount = 0, archivedCount = 0,
  onSubmit, onRemove, onClose, language = 'zh-CN',
}: ProjectAppearanceDialogProps) {
  const { t } = createCopy(language)
  const [value, setValue] = useState(initialValue)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const saving = useRef(false)
  const folder = folderTitle(path) || defaultName
  const title = t(setup ? 'project.setup.title' : mode === 'create' ? 'project.create.title' : 'project.edit.title')
  const actionLabel = t(setup ? 'project.setup.action' : mode === 'create' ? 'project.create.action' : 'project.edit.action')
  const dismissLabel = t(setup ? 'project.setup.dismiss' : 'project.cancel')
  const preview = coverText(t, { category: value.category, status: value.status, hasProject: true, activeCount, archivedCount })
  const close = (): void => { if (!pending) onClose() }
  const change = (next: ProjectAppearanceValue): void => { setValue(next); setError(null) }
  const submit = async (): Promise<void> => {
    if (saving.current) return
    saving.current = true
    setPending(true)
    setError(null)
    try {
      await onSubmit({ ...value, name: value.name.trim() || folder, category: value.category.trim() })
      onClose()
    } catch (reason: unknown) {
      saving.current = false
      setError(reason instanceof Error ? reason.message : String(reason))
      setPending(false)
    }
  }
  const remove = async (): Promise<void> => {
    if (onRemove === undefined || saving.current) return
    saving.current = true
    setPending(true)
    setError(null)
    try {
      await onRemove()
      onClose()
    } catch (reason: unknown) {
      saving.current = false
      setConfirming(false)
      setError(reason instanceof Error ? reason.message : String(reason))
      setPending(false)
    }
  }
  return <Modal title={title} onClose={close} className={css.dialog}>
    <form className={css.dialogForm} onSubmit={event => { event.preventDefault(); void submit() }}
      onKeyDown={event => {
        if (event.key !== 'Enter') return
        if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
        if (event.ctrlKey || event.metaKey) { event.preventDefault(); void submit(); return }
        // Enter inside a single-line field should not create or overwrite a cover by accident.
        if (event.target instanceof HTMLInputElement) event.preventDefault()
      }}>
      <header className={css.dialogHeader}>
        <h2>{title}</h2>
        <button type="button" className={css.closeButton} aria-label={t('project.close')} disabled={pending} onClick={close}>
          <IconClose size={16} />
        </button>
      </header>
      <div className={css.workbench}>
        <aside className={css.preview} style={coverInk(value.color)}>
          <span className={css.previewEyebrow}>{t('project.preview.cover')}</span>
          <div className={css.proof}>
            <ProjectCover folder={folder} name={value.name.trim() || folder} icon={value.icon} color={value.color}
              imprint={preview.imprint} caption={preview.caption} />
          </div>
          {path && <div className={css.directory}>
            <span>{t('project.preview.directory')}</span>
            <bdi className={css.folderName} title={path}>{folderTitle(path) || path}</bdi>
            {folderTitle(path) && folderTitle(path) !== path && <span className={css.folderPath} title={path}>{path}</span>}
          </div>}
        </aside>
        <section className={css.editor}>
          <ProjectAppearance value={value} defaultName={folder} onChange={change} disabled={pending} language={language}
            categories={categories} autoSelectName={mode === 'create'} />
          {error !== null && <div className={css.error} role="alert">{error}</div>}
        </section>
      </div>
      {confirming
        ? <div className={css.removeConfirm} role="alert">
          <p>{t('project.remove.confirm', { name: value.name.trim() || folder })}</p>
          <div className={css.removeActions}>
            <button type="button" className={css.outlineButton} disabled={pending} onClick={() => { setConfirming(false) }}>{t('project.cancel')}</button>
            <button type="button" className={css.removeConfirmButton} disabled={pending} onClick={() => { void remove() }}>
              {t('shelf.confirmRemove')}
            </button>
          </div>
        </div>
        : <footer className={css.dialogFooter}>
          {onRemove !== undefined && <button type="button" className={css.removeButton} disabled={pending}
            onClick={() => { setConfirming(true) }}>
            <IconTrash size={14} />{t('project.remove.action')}
          </button>}
          <button type="button" className={css.outlineButton} disabled={pending} onClick={close}>{dismissLabel}</button>
          <button type="submit" className={css.primaryButton} disabled={pending} aria-busy={pending}>{actionLabel}</button>
        </footer>}
    </form>
  </Modal>
}

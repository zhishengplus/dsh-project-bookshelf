import type { CSSProperties, ReactNode } from 'react'
import { CoverMotif, coverMotifs } from './icons'
import css from './ProjectCover.module.css'

/** Each cloth stock pairs a dyed bookcloth with a high-contrast letterpress ink. */
const STOCK = {
  blue: ['#c5d9eb', '#1b3f5e'],
  violet: ['#d8cbef', '#493665'],
  green: ['#bfdac6', '#214a39'],
  amber: ['#efd7a8', '#573a1f'],
  red: ['#ecc1b9', '#5f312a'],
  neutral: ['#cfd5cf', '#2b3833'],
  teal: ['#a8dbda', '#154a50'],
  rose: ['#efc6da', '#653249'],
  ochre: ['#e8d08a', '#523d19'],
  peach: ['#f2c5a5', '#68391f'],
  indigo: ['#bfc7e6', '#2c3764'],
  sage: ['#cfd8ad', '#394a21'],
} as const

export type ProjectColor = keyof typeof STOCK
export type ProjectIcon = keyof typeof coverMotifs
export const coverColors = Object.keys(STOCK) as ProjectColor[]
export const coverIcons = Object.keys(coverMotifs) as ProjectIcon[]

export function coverInk(color?: string): CSSProperties {
  const [cloth, ink] = color && Object.hasOwn(STOCK, color) ? STOCK[color as ProjectColor] : STOCK.neutral
  return { '--cloth': cloth, '--print': ink } as CSSProperties
}

/** The scaled cloth binding shared by quick switches, lists and motif choices. */
export function MiniCover({ icon }: { icon?: string | undefined }) {
  return <span className={css.mini} aria-hidden="true"><span className={css.print} data-cover-print={icon ?? 'folder'}>
    <span className={css.offset}><CoverMotif icon={icon} size={64} /></span>
    <span className={css.plate}><CoverMotif icon={icon} size={64} /></span>
  </span></span>
}

export function folderTitle(path?: string): string {
  return path?.split(/[\\/]/).filter(Boolean).at(-1) ?? path ?? ''
}

/** Prefer natural line breaks at CamelCase and pathname separators over breaking in the middle of a word. */
function BookTitle({ name }: { name: string }) {
  const tokens = name.match(/[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|[0-9]+|[-_.]+|[^A-Za-z0-9_.-]+/g) ?? [name]
  return <strong className={css.title} data-project-title="" title={name}>
    {tokens.map((token, index) => <span key={index}>{index > 0 && <wbr />}{token}</span>)}
  </strong>
}

/**
 * Full-size letterpress cover. The project name is the title; when the folder
 * has a different name it rides underneath as the subtitle.
 */
export function ProjectCover({ name, folder, color, icon, imprint, caption, signal }: {
  name: string; folder?: string | undefined; color: string; icon?: string | undefined; imprint?: string | undefined; caption?: string | undefined; signal?: ReactNode
}) {
  const title = name || folder || ''
  const subtitle = folder && name && folder.toLocaleLowerCase() !== name.toLocaleLowerCase() ? folder : ''
  return <span className={css.cover} style={coverInk(color)} data-project-cover="" data-color={color} title={title}>
    <span className={css.spine} aria-hidden="true" />
    <span className={css.print} aria-hidden="true" data-cover-print={icon ?? 'folder'}>
      <span className={css.offset}><CoverMotif icon={icon} size={64} /></span>
      <span className={css.plate}><CoverMotif icon={icon} size={64} /></span>
    </span>
    <span className={css.face}>
      {imprint && <span className={css.imprint}>{imprint}</span>}
      <BookTitle name={title} />
      {subtitle && <span className={css.alias} title={subtitle}>{subtitle}</span>}
      {caption && <span className={css.caption}>{caption}</span>}
    </span>
    <span className={css.paper} aria-hidden="true" />
    {signal && <span className={css.signal}>{signal}</span>}
  </span>
}

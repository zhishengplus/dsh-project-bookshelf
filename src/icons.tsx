/** Bookshelf-owned icon set. Every glyph inherits currentColor and draws on a 24px grid. */
import type { ReactNode, SVGProps } from 'react'

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  size?: number
}

function Icon({ size = 16, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

/** Search */
export const IconSearch = (props: IconProps) => (
  <Icon {...props}><circle cx="11" cy="11" r="7" /><path d="M16.5 16.5 21 21" /></Icon>
)
/** Add */
export const IconPlus = (props: IconProps) => (
  <Icon {...props}><path d="M12 5v14M5 12h14" /></Icon>
)
/** Folder */
export const IconFolder = (props: IconProps) => (
  <Icon {...props}><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" /></Icon>
)
/** Add project */
export const IconFolderPlus = (props: IconProps) => (
  <Icon {...props}>
    <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
    <path d="M12 11v5M9.5 13.5h5" />
  </Icon>
)
/** Cover wall */
export const IconGallery = (props: IconProps) => (
  <Icon {...props}>
    <rect x="4" y="4.5" width="7" height="6.5" rx="1.4" />
    <rect x="13" y="4.5" width="7" height="6.5" rx="1.4" />
    <rect x="4" y="13" width="7" height="6.5" rx="1.4" />
    <rect x="13" y="13" width="7" height="6.5" rx="1.4" />
  </Icon>
)
/** Book spines */
export const IconBooks = (props: IconProps) => (
  <Icon {...props}>
    <rect x="4" y="5" width="4" height="14" rx="1" />
    <rect x="10" y="3.5" width="4.5" height="15.5" rx="1" />
    <rect x="16.5" y="6.5" width="3.5" height="12.5" rx="1" />
  </Icon>
)
/** Close */
export const IconClose = (props: IconProps) => (
  <Icon {...props}><path d="M6 6l12 12M18 6 6 18" /></Icon>
)
/** Chevron */
export const IconChevron = (props: IconProps) => (
  <Icon {...props}><path d="m9 5.5 6.5 6.5L9 18.5" /></Icon>
)
/** Edit cover */
export const IconPen = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4.5 19.5 8.4 18.6 19 8a2.1 2.1 0 0 0-3-3L5.4 15.6 4.5 19.5z" />
    <path d="m14.2 6.8 3 3" />
  </Icon>
)
/** Archive */
export const IconArchive = (props: IconProps) => (
  <Icon {...props}>
    <rect x="4" y="4.5" width="16" height="4" rx="1" />
    <path d="M5.5 8.5v9.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5" />
    <path d="M10 12.5h4" />
  </Icon>
)
/** Restore */
export const IconUnarchive = (props: IconProps) => (
  <Icon {...props}>
    <rect x="4" y="4.5" width="16" height="4" rx="1" />
    <path d="M5.5 8.5v9.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5" />
    <path d="M12 16.5v-6M9.4 12.9 12 10.4l2.6 2.5" />
  </Icon>
)
/** Delete */
export const IconTrash = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7" />
    <path d="M10.5 11v5M13.5 11v5" />
  </Icon>
)
/** New conversation */
export const IconNewChat = (props: IconProps) => (
  <Icon {...props}>
    <path d="M12 4.5H7a2.5 2.5 0 0 0-2.5 2.5v9A2.5 2.5 0 0 0 7 18.5h10a2.5 2.5 0 0 0 2.5-2.5v-4.5" />
    <path d="M17.5 3.8v7M14 7.3h7" />
  </Icon>
)
/** Pin */
export const IconPin = (props: IconProps) => (
  <Icon {...props}>
    <path d="M9.2 4h5.6l1 6.2 3 2.8v1H5.2v-1l3-2.8z" />
    <path d="M12 14v6" />
  </Icon>
)
/** Unpin */
export const IconPinOff = (props: IconProps) => (
  <Icon {...props}>
    <path d="M9.2 4h5.6l1 6.2 3 2.8v1H5.2v-1l3-2.8z" />
    <path d="M12 14v6M4 4l16 16" />
  </Icon>
)
/** Switch view */
export const IconSwap = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4 8h13m-4-4 4 4-4 4M20 16H7m4-4-4 4 4 4" />
  </Icon>
)
/** Sidebar panel (original workspace layout) */
export const IconPanel = (props: IconProps) => (
  <Icon {...props}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
    <path d="M9.5 4.5v15" />
  </Icon>
)
/** Hidden project */
export const IconEyeOff = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4 4l16 16" />
    <path d="M10.5 6.2A9.6 9.6 0 0 1 12 6c5 0 8.6 4 9.5 6-.4.8-1.1 1.8-2 2.7M6.2 7.2C4.6 8.3 3.4 9.9 2.5 12c1 2 4.5 6 9.5 6 1.3 0 2.5-.3 3.6-.7" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </Icon>
)
/** Check */
export const IconCheck = (props: IconProps) => (
  <Icon {...props}><path d="m5 12.5 4.5 4.5L19 7.5" /></Icon>
)
/** Parent folder */
export const IconArrowLeft = (props: IconProps) => (
  <Icon {...props}><path d="M19 12H5m6-6-6 6 6 6" /></Icon>
)
/** Enter */
export const IconArrowUp = (props: IconProps) => (
  <Icon {...props}><path d="M12 19V5m-6 6 6-6 6 6" /></Icon>
)
/** Chevron down (for selects) */
export const IconChevronDown = (props: IconProps) => (
  <Icon {...props}><path d="m5.5 9 6.5 6.5L18.5 9" /></Icon>
)

/* ------------------------------------------------------------------ */
/* Cover motifs: the twelve printing plates a project can bind to its  */
/* bookcloth. Drawn bolder so they stay legible at 64px and at 16px.   */
/* ------------------------------------------------------------------ */

const Motif = ({ size = 16, children, ...rest }: IconProps & { children: ReactNode }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.55"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...rest}
  >
    {children}
  </svg>
)

const FolderMotif = (props: IconProps) => (
  <Motif {...props}><path d="M3.5 7.2a2.2 2.2 0 0 1 2.2-2.2h3.8l2 2h6.8a2.2 2.2 0 0 1 2.2 2.2v7.6a2.2 2.2 0 0 1-2.2 2.2H5.7a2.2 2.2 0 0 1-2.2-2.2z" /></Motif>
)
const CodeMotif = (props: IconProps) => (
  <Motif {...props}><path d="M8 7 3.5 12 8 17M16 7l4.5 5-4.5 5M13.5 5l-3 14" /></Motif>
)
const ChecklistMotif = (props: IconProps) => (
  <Motif {...props}>
    <rect x="5" y="4" width="14" height="16" rx="2" />
    <path d="m8 9 1.4 1.4L11.6 8.2M8 15l1.4 1.4 2.2-2.2M14 9.5h2.5M14 15.5h2.5" />
  </Motif>
)
const LayersMotif = (props: IconProps) => (
  <Motif {...props}><path d="M12 4 20 8l-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4" /></Motif>
)
const WritingMotif = (props: IconProps) => (
  <Motif {...props}><path d="M5 19l2.3-6L17 4.2l2.8 2.8L10.2 16.7 5 19z" /><path d="m14.3 7 2.7 2.7M5 19h14" /></Motif>
)
const GlobeMotif = (props: IconProps) => (
  <Motif {...props}><circle cx="12" cy="12" r="8" /><ellipse cx="12" cy="12" rx="3.4" ry="8" /><path d="M4 12h16" /></Motif>
)
const DataMotif = (props: IconProps) => (
  <Motif {...props}><ellipse cx="12" cy="6" rx="6.8" ry="2.8" /><path d="M5.2 6v6c0 1.5 3 2.8 6.8 2.8s6.8-1.3 6.8-2.8V6M5.2 12v6c0 1.5 3 2.8 6.8 2.8s6.8-1.3 6.8-2.8v-6" /></Motif>
)
const TeamMotif = (props: IconProps) => (
  <Motif {...props}><circle cx="9" cy="8.5" r="2.7" /><circle cx="16.5" cy="9.5" r="2.1" /><path d="M3.8 19c.4-3.2 2.4-5 5.2-5s4.8 1.8 5.2 5M14.2 14.6c2.8-.4 5 1.2 5.6 4.4" /></Motif>
)
const GoalMotif = (props: IconProps) => (
  <Motif {...props}><circle cx="12" cy="12" r="7.8" /><circle cx="12" cy="12" r="4.2" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /></Motif>
)
const BranchMotif = (props: IconProps) => (
  <Motif {...props}><circle cx="6" cy="6" r="2" /><circle cx="6" cy="18" r="2" /><circle cx="18" cy="8" r="2" /><path d="M6 8v8M18 10c0 4-4 4.4-7 4.4H6" /></Motif>
)
const TimeMotif = (props: IconProps) => (
  <Motif {...props}><circle cx="12" cy="12" r="8" /><path d="M12 7.4V12l3.2 2" /></Motif>
)
const LightMotif = (props: IconProps) => (
  <Motif {...props}><path d="M9 17.6h6M10.2 20.5h3.6M8.4 15.2a6 6 0 1 1 7.2 0c-.8.7-1.2 1.5-1.2 2.4h-4.8c0-.9-.4-1.7-1.2-2.4z" /></Motif>
)

export const coverMotifs = {
  folder: FolderMotif, code: CodeMotif, checklist: ChecklistMotif, layers: LayersMotif,
  writing: WritingMotif, globe: GlobeMotif, data: DataMotif, team: TeamMotif,
  goal: GoalMotif, branch: BranchMotif, time: TimeMotif, light: LightMotif,
} as const

export type CoverMotifName = keyof typeof coverMotifs

export function CoverMotif({ icon, ...rest }: IconProps & { icon?: string }) {
  const Glyph = icon && Object.prototype.hasOwnProperty.call(coverMotifs, icon)
    ? coverMotifs[icon as CoverMotifName]
    : coverMotifs.folder
  return <Glyph {...rest} />
}

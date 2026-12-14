/** Plugin-owned modal layer: portal, focus entry/return, Escape and Tab ownership. */
import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import css from './modal.module.css'

interface Layer { element: HTMLElement; close: () => void }
const stacks = new WeakMap<Document, Layer[]>()
const focusable = 'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]'

export interface ModalProps {
  /** Localized name of the dialog, used as its accessible label. */
  title: string
  onClose: () => void
  children: ReactNode
  className?: string
  /** Top-aligned dialogs suit palettes; centered dialogs suit editors. */
  align?: 'center' | 'top'
}

export function Modal({ title, onClose, children, className, align = 'center' }: ModalProps) {
  const dialog = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useLayoutEffect(() => {
    const element = dialog.current
    if (element === null) return
    const doc = element.ownerDocument
    const previous = doc.activeElement instanceof HTMLElement ? doc.activeElement : undefined
    const stack = stacks.get(doc) ?? []
    stacks.set(doc, stack)
    const layer: Layer = { element, close: () => closeRef.current() }
    stack.push(layer)
    const initial = element.querySelector<HTMLElement>('[data-modal-autofocus]')
      ?? element.querySelector<HTMLElement>(focusable) ?? element
    if (!element.contains(doc.activeElement)) initial.focus({ preventScroll: true })
    const keydown = (event: KeyboardEvent): void => {
      if (stack.at(-1) !== layer || event.defaultPrevented || event.isComposing
        || event.ctrlKey || event.altKey || event.metaKey) return
      if (event.key === 'Escape' && !event.shiftKey) {
        event.preventDefault()
        if (!event.repeat) closeRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = [...element.querySelectorAll<HTMLElement>(focusable)]
        .filter(item => !item.closest('[inert], [hidden]'))
      const first = items[0] ?? element
      const last = items.at(-1) ?? element
      const atEdge = event.shiftKey ? doc.activeElement === first : doc.activeElement === last
      if (doc.activeElement === element || !element.contains(doc.activeElement) || atEdge) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      }
    }
    doc.addEventListener('keydown', keydown)
    return () => {
      doc.removeEventListener('keydown', keydown)
      const index = stack.indexOf(layer)
      if (index >= 0) stack.splice(index, 1)
      if (stack.length === 0) stacks.delete(doc)
      if (index === stack.length && previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])

  return createPortal(
    <div className={css.root} data-align={align} role="presentation">
      <div className={css.mask} aria-hidden="true" onClick={() => closeRef.current()} />
      <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={className ? `${css.dialog} ${className}` : css.dialog}>
        {children}
      </div>
    </div>,
    document.body,
  )
}

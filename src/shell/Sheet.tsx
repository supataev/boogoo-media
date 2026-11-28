import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { t } from '../lib/i18n'

/** A bottom sheet (phone) / centered dialog (desktop) built on <dialog>, so focus and Esc work for free. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    const onCancel = (e: Event) => { e.preventDefault(); onClose() }
    d.addEventListener('cancel', onCancel)
    return () => { d.removeEventListener('cancel', onCancel); d.close() }
  }, [])
  return (
    <dialog ref={ref} class="sheet" aria-label={title}
      onClick={(e) => { if (e.target === ref.current) onClose() }}>
      <div class="sheet-body">
        <div class="sheet-grip" aria-hidden="true" />
        <header class="sheet-head">
          <h2>{title}</h2>
          <button class="icon-btn" aria-label={t('close')} onClick={onClose}>✕</button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

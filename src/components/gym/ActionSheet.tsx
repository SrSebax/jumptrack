import { Check } from 'lucide-react'
import { useEffect } from 'react'
import { pushBackHandler } from '../../lib/device'

export interface SheetAction {
  label: string
  onSelect: () => void
  danger?: boolean
  selected?: boolean
}

interface Props {
  title?: string
  actions: SheetAction[]
  onClose: () => void
}

/** Menú que sube desde abajo. */
export function ActionSheet({ title, actions, onClose }: Props) {
  useEffect(() => pushBackHandler(onClose), [onClose])
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="menu" onClick={(e) => e.stopPropagation()}>
        {title && <p className="sheet-title">{title}</p>}
        {actions.map((a) => (
          <button
            key={a.label}
            role="menuitem"
            className={a.danger ? 'danger-text' : undefined}
            onClick={() => {
              onClose()
              a.onSelect()
            }}
          >
            {a.label}
            {a.selected && <Check size={20} />}
          </button>
        ))}
      </div>
    </div>
  )
}

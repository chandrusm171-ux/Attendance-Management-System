import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

export default function Dialog({ children, onClose, label = 'Edit details' }) {
  const ref = useRef(null)
  useEffect(() => {
    const node = ref.current
    node.showModal()
    return () => { if (node.open) node.close() }
  }, [])
  return createPortal(<dialog ref={ref} className="app-dialog" aria-label={label} onCancel={e => { e.preventDefault(); onClose() }} onClick={e => { if(e.target === e.currentTarget) onClose() }}>{children}</dialog>, document.body)
}

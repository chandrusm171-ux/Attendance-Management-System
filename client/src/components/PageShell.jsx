import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, ChevronRight, UserRound, CalendarDays, AlertCircle, X } from 'lucide-react'
import Sidebar, { navigation } from './Sidebar'
import ThemeToggle from './ThemeToggle'

export default function PageShell({ children, description }) {
  const role = localStorage.getItem('role')
  const { pathname } = useLocation()
  const page = pathname.split('/').filter(Boolean).at(-1)
  const title = navigation[role]?.flatMap(g => g.items).find(i => i[0] === page)?.[1] || 'Workspace'
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(0)
  const menu = useRef(null)
  useEffect(() => {
    const report = e => setError(e.detail)
    const busy = e => setPending(e.detail)
    window.addEventListener('smartattend-api-error', report)
    window.addEventListener('smartattend-api-pending', busy)
    return () => { window.removeEventListener('smartattend-api-error', report); window.removeEventListener('smartattend-api-pending', busy) }
  }, [])
  useEffect(() => {
    if (!open) return
    const nav = document.getElementById('app-navigation')
    nav?.querySelector('button')?.focus()
    const close = () => { setOpen(false); requestAnimationFrame(() => menu.current?.focus()) }
    const keydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); close() }
      if (e.key === 'Tab') {
        const items = [...(nav?.querySelectorAll('a[href],button:not(:disabled)') || [])]
        if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items.at(-1)?.focus() }
        if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0]?.focus() }
      }
    }
    const resize = () => { if (window.innerWidth > 900) setOpen(false) }
    window.addEventListener('keydown', keydown); window.addEventListener('resize', resize)
    return () => { window.removeEventListener('keydown', keydown); window.removeEventListener('resize', resize) }
  }, [open])
  return <div className="app-shell" data-page={page}>
    <a href="#main-content" className="skip-link" tabIndex={open ? -1 : 0}>Skip to content</a>
    <Sidebar open={open} onClose={() => { setOpen(false); if (open) requestAnimationFrame(() => menu.current?.focus()) }}/>
    {open && <button className="mobile-scrim" tabIndex={-1} onClick={() => { setOpen(false); requestAnimationFrame(() => menu.current?.focus()) }} aria-label="Close navigation"/>}
    <div className="app-workspace" inert={open || undefined}>
      <header className="topbar">
        <div className="topbar-left"><button ref={menu} className="icon-button mobile-menu" type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="app-navigation" aria-label="Open navigation"><Menu size={22}/></button><span className="breadcrumb-root">Workspace</span><ChevronRight className="breadcrumb-root" size={15}/><strong>{title}</strong></div>
        <div className="topbar-actions"><span className="today-label"><CalendarDays size={15}/>{new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric'}).format(new Date())}</span><ThemeToggle/><Link className="topbar-profile" to={`/${role}/profile`} aria-label="My profile"><UserRound size={18}/><span>{role}</span></Link></div>
        {pending > 0 && <div className="request-progress" role="progressbar" aria-label="Loading workspace data"/>}
      </header>
      <main id="main-content" className="page-content" tabIndex={-1}>
        <div className="page-kicker"><span/> {role} workspace <ChevronRight size={12}/> {title}</div>
        {description && <p className="page-description">{description}</p>}
        <div className="page-body">{children}</div>
        <footer className="app-footer"><span>SmartAttend</span><span>Academic management · {role} portal</span></footer>
      </main>
    </div>
    {error && <div className="api-toast" role="alert"><AlertCircle size={21}/><div><strong>Request could not be completed</strong><p>{error}</p></div><button type="button" className="icon-button" onClick={() => setError('')} aria-label="Dismiss error"><X size={18}/></button></div>}
  </div>
}

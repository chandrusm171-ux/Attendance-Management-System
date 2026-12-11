import { useSyncExternalStore } from 'react'
import { Moon, Sun } from 'lucide-react'

const key = 'smartattend-theme'
const event = 'smartattend-theme-change'
const getTheme = () => localStorage.getItem(key) === 'light' ? 'light' : 'dark'
const subscribe = (listener) => {
  const update = () => { applyTheme(); listener() }
  window.addEventListener(event, update)
  window.addEventListener('storage', update)
  return () => { window.removeEventListener(event, update); window.removeEventListener('storage', update) }
}
export function applyTheme() {
  const theme = getTheme()
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme === 'light' ? '#f3f5fa' : '#0b101a')
}
export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getTheme)
  const toggle = () => {
    localStorage.setItem(key, theme === 'dark' ? 'light' : 'dark')
    applyTheme()
    window.dispatchEvent(new Event(event))
  }
  return <button type="button" className="icon-button theme-toggle" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
    {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
  </button>
}

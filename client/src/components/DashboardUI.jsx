import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Check, CalendarCheck, Layers3, Sparkles } from 'lucide-react'
import { animate, useReducedMotion } from 'framer-motion'

export function OrbitVisual() {
  return <div className="orbit-scene" aria-hidden="true"><div className="orbit-ring orbit-ring-one"/><div className="orbit-ring orbit-ring-two"/><div className="orbit-core"><Layers3 size={51} strokeWidth={1.4}/></div><div className="orbit-satellite satellite-one"><CalendarCheck size={24}/></div><div className="orbit-satellite satellite-two"><Check size={23}/></div><i className="orbit-star"/></div>
}
export function Hero({ eyebrow, title, description, to, action }) {
  return <section className="dashboard-hero"><div className="hero-copy"><div className="hero-eyebrow"><Sparkles size={15}/>{eyebrow}</div><h2>{title}</h2><p>{description}</p>{to && <Link to={to} className="hero-action">{action}<ArrowUpRight size={17}/></Link>}</div><OrbitVisual/></section>
}
function Counter({ value }) {
  const [display,setDisplay] = useState(value)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (typeof value !== 'number' || reduced) return
    const controls = animate(0,value,{duration:.65,onUpdate:v=>setDisplay(Math.round(v)),ease:'easeOut'})
    return () => controls.stop()
  },[value,reduced])
  return <>{typeof value === 'number' && !reduced ? display : value}</>
}
export function MetricCard({ icon: Icon, label, value, tone = 'indigo' }) {
  return <div className={`metric-card metric-${tone}`}><div className="metric-top"><span className="metric-icon"><Icon size={21} strokeWidth={1.8}/></span><span className="metric-tag">TOTAL</span></div><div className="metric-value"><Counter value={value}/></div><p>{label}</p></div>
}
export function Skeleton({ count = 4 }) { return <div className="skeleton-grid" role="status" aria-label="Loading dashboard">{Array.from({length:count},(_,i)=><div key={i} className="skeleton-card"><i/><i/><i/></div>)}</div> }

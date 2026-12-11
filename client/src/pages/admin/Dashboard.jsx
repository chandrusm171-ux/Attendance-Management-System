import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AttendanceAlerts from '../../components/AttendanceAlerts'
import PageShell from '../../components/PageShell'
import { Hero, MetricCard, Skeleton } from '../../components/DashboardUI'
import api from '../../utils/api'
import { Users, GraduationCap, BookOpen, ClipboardList, UserCog, CalendarDays, ArrowUpRight } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { useReducedMotion } from 'framer-motion'

export default function AdminDashboard() {
  const [stats, setStats] = useState({ students: 0, teachers: 0, subjects: 0, attendance: 0 })
  const [loading, setLoading] = useState(true)
  const [failed,setFailed] = useState(false)
  const reduced = useReducedMotion()
  const load = () => {
    setLoading(true); setFailed(false)
    Promise.all([api.get('/students'),api.get('/teachers'),api.get('/subjects'),api.get('/attendance')])
      .then(([s,t,sub,a]) => setStats({students:s.data.length,teachers:t.data.length,subjects:sub.data.length,attendance:a.data.length}))
      .catch(()=>setFailed(true)).finally(()=>setLoading(false))
  }
  useEffect(()=>{load()},[])
  const cards = [
    {label:'Total Students',value:stats.students,icon:GraduationCap,tone:'blue'},
    {label:'Total Teachers',value:stats.teachers,icon:Users,tone:'purple'},
    {label:'Total Subjects',value:stats.subjects,icon:BookOpen,tone:'indigo'},
    {label:'Attendance Records',value:stats.attendance,icon:ClipboardList,tone:'green'},
  ]
  const chartData = [{name:'Students',count:stats.students},{name:'Teachers',count:stats.teachers},{name:'Subjects',count:stats.subjects}]
  return <PageShell>
    <Hero eyebrow="Administration overview" title="Your campus at a glance." description="Manage your academic community, keep attendance on track and coordinate day-to-day operations." to="/admin/attendance" action="Explore attendance"/>
    {loading ? <Skeleton/> : failed ? <div className="dashboard-panel mb-6" role="alert">Dashboard data is unavailable. <button onClick={load} className="hero-action">Try again</button></div> : <div className="metrics-grid">{cards.map(card=><MetricCard key={card.label} {...card}/>)}</div>}
    <div className="dashboard-grid">
      <section className="dashboard-panel"><div className="panel-heading"><h3>Academic overview</h3><p>Current records across your institution</p></div>{loading ? <p className="text-gray-500">Loading overview…</p> : failed ? <p className="text-gray-500">Overview unavailable</p> : <ResponsiveContainer width="100%" height={275}><BarChart data={chartData} margin={{left:-18,right:8,top:8,bottom:3}}><CartesianGrid vertical={false} strokeDasharray="3 4"/><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize:12}}/><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{fontSize:12}}/><Tooltip cursor={{fill:'var(--surface-2)'}}/><Bar dataKey="count" name="Records" fill="var(--accent)" radius={[7,7,0,0]} maxBarSize={70} isAnimationActive={!reduced}/></BarChart></ResponsiveContainer>}</section>
      <section className="dashboard-panel"><div className="panel-heading"><h3>Quick actions</h3><p>Jump to your frequently used workflows</p></div>{[[UserCog,'Manage user accounts','users'],[GraduationCap,'Manage students','students'],[ClipboardList,'View attendance records','attendance'],[CalendarDays,'Plan exam schedules','exams']].map(([Icon,label,path])=><Link key={path} className="quick-link" to={`/admin/${path}`}><Icon size={19}/><span>{label}</span><ArrowUpRight size={16}/></Link>)}</section>
    </div>
  <AttendanceAlerts role="admin"/>
    </PageShell>
}

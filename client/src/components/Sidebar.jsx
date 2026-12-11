import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, BookOpen, ClipboardList, LogOut, GraduationCap, UserCog, UserCircle, DollarSign, Clock, Calendar, X, ChevronRight, TrendingUp, QrCode } from 'lucide-react'

export const navigation = {
  admin: [
    { title: 'Workspace', items: [['dashboard', 'Overview', LayoutDashboard], ['attendance', 'Attendance', ClipboardList], ['analytics','Attendance Intelligence',TrendingUp]] },
    { title: 'People & academics', items: [['users', 'User Accounts', UserCog], ['students', 'Students', GraduationCap], ['teachers', 'Teachers', Users], ['subjects', 'Subjects', BookOpen]] },
    { title: 'Operations', items: [['fees', 'Fees', DollarSign], ['timetable', 'Timetable', Clock], ['exams', 'Exam Dates', Calendar]] },
    { title: 'Account', items: [['profile', 'My Profile', UserCircle]] },
  ],
  teacher: [{ title: 'Workspace', items: [['dashboard', 'Overview', LayoutDashboard], ['attendance', 'Attendance', ClipboardList],['check-in','QR Attendance',QrCode],['analytics','Attendance Intelligence',TrendingUp]] }, { title: 'Account', items: [['profile', 'My Profile', UserCircle]] }],
  student: [{ title: 'Workspace', items: [['dashboard', 'Overview', LayoutDashboard], ['attendance', 'My Attendance', ClipboardList],['check-in','Class Check-in',QrCode],['analytics','My Insights',TrendingUp]] }, { title: 'Account', items: [['profile', 'My Profile', UserCircle]] }],
}
export function Brand() {
  return <div className="brand"><span className="brand-mark"><GraduationCap size={23} strokeWidth={2.1}/></span><span>SmartAttend<small>ACADEMIC WORKSPACE</small></span></div>
}
export default function Sidebar({ open, onClose }) {
  const role = localStorage.getItem('role')
  const navigate = useNavigate()
  const logout = () => {
    const theme = localStorage.getItem('smartattend-theme')
    localStorage.clear()
    if (theme) localStorage.setItem('smartattend-theme', theme)
    navigate('/login')
  }
  return <aside className={`app-sidebar ${open ? 'sidebar-open' : ''}`} id="app-navigation">
    <div className="sidebar-brand"><Brand/><button type="button" className="icon-button sidebar-close" onClick={onClose} aria-label="Close navigation"><X size={20}/></button></div>
    <div className="workspace-chip"><span className="workspace-avatar">{role?.slice(0,1).toUpperCase()}</span><span><strong>{role} portal</strong><small>Role-based workspace</small></span></div>
    <nav aria-label="Main navigation" className="sidebar-nav">
      {(navigation[role] || []).map(group => <div className="nav-group" key={group.title}><p>{group.title}</p>{group.items.map(([path, label, Icon]) => <NavLink key={path} to={`/${role}/${path}`} onClick={onClose} className={({isActive}) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={18} strokeWidth={1.8}/><span>{label}</span><ChevronRight className="nav-chevron" size={15}/></NavLink>)}</div>)}
    </nav>
    <div className="sidebar-bottom"><button type="button" onClick={logout} className="nav-link logout"><LogOut size={18}/><span>Sign out</span></button><small>SmartAttend · Education suite</small></div>
  </aside>
}

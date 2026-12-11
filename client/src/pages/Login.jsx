import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { motion, useReducedMotion } from 'framer-motion'
import ThemeToggle from '../components/ThemeToggle'
import { Brand } from '../components/Sidebar'
import { OrbitVisual } from '../components/DashboardUI'
import { Eye, EyeOff, LogIn, ShieldCheck, AlertCircle, LoaderCircle } from 'lucide-react'

export default function Login() {
  const [form, setForm] = useState({ username: '', password: '', role: new URLSearchParams(window.location.search).has('code')?'student':'admin' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const navigate = useNavigate()
  const reduced = useReducedMotion()

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = {
        username: form.username.trim(),
        password: form.password,
        role: form.role.toLowerCase()
      }
      const { data } = await api.post('/auth/login', payload)
      localStorage.setItem('token', data.token)
      localStorage.setItem('role', data.role)
      localStorage.setItem('userId', data.userId)
      localStorage.setItem('profileImage', data.profileImage || '')
      const code=new URLSearchParams(window.location.search).get('code');navigate(data.role==='student'&&code?`/student/check-in?code=${encodeURIComponent(code)}`:`/${data.role}/dashboard`,{replace:true})
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-shell">
      <section className="login-visual" aria-label="SmartAttend introduction">
        <Brand/>
        <div><div className="hero-eyebrow">A smarter academic workspace</div><h1>Make every class count.</h1><p>Attendance, people and academic operations — organized in one connected workspace.</p><OrbitVisual/></div>
        <div className="login-visual-footer"><ShieldCheck size={18}/> Secure, role-based access for your institution</div>
      </section>
      <section className="login-form-side">
        <ThemeToggle/>
        <motion.div className="login-card" initial={reduced ? false : {opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:.35}}>
          <div className="login-mobile-brand"><Brand/></div>
          <div className="login-kicker">Your academic workspace</div>
          <h2>Welcome back.</h2><p className="login-lede">Sign in to access your SmartAttend portal.</p>
          <form onSubmit={handleSubmit}>
            <div className="login-label" id="role-label">Choose your portal</div>
            <div className="role-tabs" role="group" aria-labelledby="role-label">
              {['admin','teacher','student'].map(role => <button key={role} type="button" aria-pressed={form.role === role} onClick={() => setForm({...form,role})}>{role[0].toUpperCase()+role.slice(1)}</button>)}
            </div>
            <label className="login-field"><span>Username</span><input className="login-input" name="username" autoComplete="username" placeholder="Enter your username" value={form.username} onChange={e=>setForm({...form,username:e.target.value})} required/></label>
            <div className="login-field"><label className="login-label" htmlFor="login-password">Password</label><div className="password-wrap"><input id="login-password" name="password" className="login-input" autoComplete="current-password" type={showPassword?'text':'password'} placeholder="Enter your password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required/><button type="button" className="password-toggle" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
            {error && <div className="login-error" role="alert"><AlertCircle size={18}/>{error}</div>}
            <button className="login-submit" type="submit" disabled={loading}>{loading?<LoaderCircle className="animate-spin" size={18}/>:<LogIn size={18}/>} {loading?'Signing in…':'Sign in to your workspace'}</button>
          </form>
          <p className="login-note"><ShieldCheck size={16}/> Access is managed by your administrator. No public registration.</p>
        </motion.div>
      </section>
    </div>
  )
}

import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {AlertTriangle,ArrowUpRight} from 'lucide-react'
import api from '../utils/api'
export default function AttendanceAlerts({role}){
 const [data,setData]=useState(null)
 useEffect(()=>{let active=true;api.get('/attendance/analytics',{params:{threshold:75}}).then(r=>{if(active)setData(r.data)}).catch(()=>{});return()=>{active=false}},[])
 if(!data)return null
 const rows=role==='student'?data.subjects:data.students,alerts=rows.filter(r=>r.below||(r.risk??0)>=50)
 return <section className="bg-white border rounded-2xl p-5 space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><AlertTriangle size={19} className={alerts.length?'text-yellow-600':'text-indigo-600'}/><h3 className="font-semibold">Attendance alerts · 75% target</h3></div><Link className="text-indigo-600 text-sm flex gap-1 items-center" to={`/${role}/analytics`}>View insights <ArrowUpRight size={15}/></Link></div>{!data.overall.total?<p className="text-sm text-gray-500">No attendance recorded yet.</p>:!alerts.length?<p className="text-sm text-gray-500">No below-target or high forecast risk records in the available data.</p>:<><p className="text-sm text-gray-500">{alerts.length} {role==='student'?'subject(s)':'student(s)'} need attention.</p>{alerts.slice(0,4).map(r=><div key={r.id} className="border-t pt-2 flex flex-wrap justify-between gap-2 text-sm"><span className="font-medium">{r.name}</span><span className="text-yellow-600">{r.rate}% attendance{r.risk!==null?` · ${r.risk}% forecast risk`:''}</span></div>)}</> }<p className="text-xs text-gray-500">Forecasts are statistical estimates for the next five recorded classes, not guaranteed outcomes.</p></section>
}

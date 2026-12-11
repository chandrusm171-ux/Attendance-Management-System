import {useState,useEffect} from 'react'
import {QrCode,CheckCircle} from 'lucide-react'
import PageShell from '../../components/PageShell'
import api from '../../utils/api'
export default function StudentCheckIn(){
 const [code,setCode]=useState(()=>new URLSearchParams(window.location.search).get('code')||''),[busy,setBusy]=useState(false),[result,setResult]=useState(null),[error,setError]=useState('')
 useEffect(()=>{if(window.location.search)window.history.replaceState(window.history.state,'',window.location.pathname)},[])
 const submit=async e=>{e.preventDefault();setBusy(true);setError('');setResult(null);try{const r=await api.post('/check-in/redeem',{code:code.trim()});setResult(r.data);setCode('')}catch(e){setError(e.response?.data?.message||'Could not check in.')}finally{setBusy(false)}}
 return <PageShell description="Check in to an active attendance session using a QR link or a manual code."><section className="bg-white rounded-2xl border p-6 max-w-lg space-y-4"><QrCode size={36}/><h2 className="text-2xl font-bold">Class check-in</h2><p className="text-sm text-gray-500">Scan the teacher’s QR with your phone camera, or enter the displayed 16-character code. You must be logged in as a student.</p><form onSubmit={submit} className="space-y-3"><label className="block text-sm">Session code<input className="w-full border rounded-xl px-3 py-3 mt-1" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} autoComplete="off" maxLength={16} required placeholder="16-character session code"/></label><button disabled={busy||!code.trim()} className="bg-indigo-600 text-white w-full rounded-xl py-3">{busy?'Verifying…':'Confirm attendance'}</button></form>{error&&<p role="alert" className="form-feedback">{error}</p>}{result&&<div role="status" className="success-feedback"><CheckCircle size={22}/><strong>{result.message}</strong><p>{result.subject} · {result.date}</p></div>}</section></PageShell>
}

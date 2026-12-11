import { Link } from 'react-router-dom'
export default function AccountLink({role,users,loading,error,form,setForm,mode,setMode,onRetry}){
  const switchMode=next=>{setMode(next);setForm(f=>({...f,userId:'',account:{username:'',password:''}}))}
  return <div className="col-span-2 space-y-3">
    <label className="text-sm font-medium text-gray-600">Login account</label>
    <div className="flex flex-wrap gap-2">
      <button type="button" aria-pressed={mode==='existing'} onClick={()=>switchMode('existing')} className={`px-3 py-2 rounded-xl border ${mode==='existing'?'bg-indigo-600 text-white':'text-gray-600'}`}>Link existing account</button>
      <button type="button" aria-pressed={mode==='new'} onClick={()=>switchMode('new')} className={`px-3 py-2 rounded-xl border ${mode==='new'?'bg-indigo-600 text-white':'text-gray-600'}`}>Create login account</button>
    </div>
    {mode==='existing'?<>
      <select aria-label="Link user account" disabled={loading} value={form.userId} onChange={e=>setForm(f=>({...f,userId:e.target.value}))} className="w-full border rounded-xl px-3 py-2">
        <option value="">{loading?'Loading accounts…':'Select an available '+role}</option>{users.map(u=><option key={u._id} value={u._id}>{u.username}</option>)}
      </select>
      {error?<div className="form-feedback" role="alert">{error} <button type="button" onClick={onRetry} className="underline">Retry</button></div>:!loading&&!users.length?<p className="text-sm text-gray-500">No unlinked {role} accounts. Choose <strong>Create login account</strong> above, or manage roles in <Link className="underline text-indigo-600" to="/admin/users">User Accounts</Link>.</p>:<p className="text-xs text-gray-500">Only matching, unlinked accounts are shown.</p>}
    </>:<div className="grid grid-cols-2 gap-3"><label className="text-sm text-gray-600">Username<input autoComplete="off" value={form.account?.username||''} onChange={e=>setForm(f=>({...f,account:{...f.account,username:e.target.value}}))} className="w-full border rounded-xl px-3 py-2 mt-1"/></label><label className="text-sm text-gray-600">Password<input type="password" autoComplete="new-password" value={form.account?.password||''} onChange={e=>setForm(f=>({...f,account:{...f.account,password:e.target.value}}))} className="w-full border rounded-xl px-3 py-2 mt-1"/></label><p className="col-span-2 text-xs text-gray-500">A new {role} login will be created with this profile. Use at least 8 characters for the password.</p></div>}
  </div>
}

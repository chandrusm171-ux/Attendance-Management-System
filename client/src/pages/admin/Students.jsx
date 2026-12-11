import { useEffect, useState } from 'react'
import PageShell from '../../components/PageShell'
import Dialog from '../../components/Dialog'
import DataTable from '../../components/DataTable'
import AccountLink from '../../components/AccountLink'
import RecordSearch from '../../components/RecordSearch'
import api from '../../utils/api'
import { Plus, Pencil, Trash2, X } from 'lucide-react'

const empty = { userId: '', fullName: '', rollNumber: '', degree: '', department: '', year: '', email: '', phone: '' }

export default function AdminStudents() {
  const [students, setStudents] = useState([])
  const [query,setQuery] = useState('')
  const [users, setUsers] = useState([])
  const [accountMode,setAccountMode]=useState('existing')
  const [repairLink,setRepairLink]=useState(false)
  const [accountsLoading,setAccountsLoading]=useState(false)
  const [accountsError,setAccountsError]=useState('')
  const loadAccounts=async()=>{setAccountsLoading(true);setAccountsError('');try{const r=await api.get('/auth/available-users/student');setUsers(r.data)}catch(e){setUsers([]);setAccountsError(e.response?.data?.message||'Could not load accounts. Check the backend connection.')}finally{setAccountsLoading(false)}}
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(empty)
  const [editId, setEditId] = useState(null)
  const [saving,setSaving] = useState(false)
  const [formError,setFormError] = useState('')

  const load = () => {
    api.get('/students').then(r => setStudents(r.data)).catch(()=>{})
    loadAccounts()
  }
  useEffect(load, [])

  const submit = async () => {
    if ((!editId||repairLink) && accountMode==='existing' && !form.userId) { setFormError('Select an existing account or create a new login account.'); return }
    if((!editId||repairLink) && accountMode==='new' && (!form.account?.username?.trim()||form.account?.password?.length<8||!form.account?.password)){setFormError('Enter a username and a password of at least 8 characters.');return}
    if(!form.fullName?.trim()||!form.department?.trim()||!form.rollNumber?.trim()){setFormError('Full name, department, and roll number are required.');return}
    setSaving(true); setFormError('')
    try {
    if (editId) {const {account,...data}=form;await api.put(`/students/${editId}`,repairLink&&accountMode==='new'?{...data,userId:'',account}:data)}
    else {const {account,...data}=form;await api.post('/students',accountMode==='new'?{...data,userId:'',account}:data)}
    setModal(false); setForm(empty); setEditId(null); load()
    } catch (error) { setFormError(error.response?.data?.message || 'Could not save the record. Try again.') } finally { setSaving(false) }
  }

  const del = async id => { if (!window.confirm('Delete this record? This action cannot be undone.')) return; try{await api.delete(`/students/${id}`);load()}catch(e){alert(e.response?.data?.message||'Could not delete profile.')} }

  const openEdit = s => { setRepairLink(s.userId?.role!=='student');setAccountMode('existing');loadAccounts();setForm({ userId: s.userId?.role==='student'?s.userId._id:'', fullName: s.fullName, rollNumber: s.rollNumber, degree: s.degree, department: s.department, year: s.year, email: s.email, phone: s.phone }); setEditId(s._id); setFormError(''); setModal(true) }

  const visible = students.filter(item => [item.fullName,item.rollNumber,item.degree,item.department,item.email].some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase())))

  return (
    <PageShell description="Manage student records, academic information and account links.">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Students</h2>
          <button onClick={() => { setForm(empty);setEditId(null);setRepairLink(false);setAccountMode('existing');loadAccounts();setFormError(''); setModal(true) }} className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl hover:bg-indigo-700 transition-all">
            <Plus size={18} /> Add Student
          </button>
        </div>
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <RecordSearch value={query} onChange={setQuery} count={visible.length} label="students"/>
          <DataTable className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>{['Name', 'Roll No', 'Degree', 'Dept', 'Year', 'Actions'].map(h => <th key={h} className="text-left px-6 py-4 text-gray-600 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {visible.map(s => (
                <tr key={s._id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium">{s.fullName}</td>
                  <td className="px-6 py-4">{s.rollNumber}</td>
                  <td className="px-6 py-4">{s.degree}</td>
                  <td className="px-6 py-4">{s.department}</td>
                  <td className="px-6 py-4">{s.year}</td>
                  <td className="px-6 py-4 flex gap-2">
                    <button onClick={() => openEdit(s)} aria-label="Edit record" className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg"><Pencil size={16} /></button>
                    <button onClick={() => del(s._id)} aria-label="Delete record" className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </div>

        {modal && (
          <Dialog label="Students editor" onClose={() => { setModal(false); setForm(empty); setEditId(null) }}>
            <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl">
              <div className="flex justify-between mb-4">
                <h3 className="font-bold text-lg">{editId ? 'Edit' : 'Add'} Student</h3>
                <button onClick={() => { setModal(false); setForm(empty); setEditId(null) }} aria-label="Close dialog"><X /></button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {repairLink&&editId&&<p className="col-span-2 text-sm text-yellow-600">This profile has a missing or incorrect login account. Link a valid account below to retain its history.</p>}
                {(!editId||repairLink) && <AccountLink role="student" users={users} loading={accountsLoading} error={accountsError} form={form} setForm={setForm} mode={accountMode} setMode={setAccountMode} onRetry={loadAccounts}/>}
                {['fullName', 'rollNumber', 'degree', 'department', 'year', 'email', 'phone'].map(f => (
                  <div key={f}>
                    <label className="text-sm text-gray-600 capitalize">{f.replace(/([A-Z])/g,' $1')}</label>
                    <input aria-label={f.replace(/([A-Z])/g, ' $1')} value={form[f]??''} onChange={e => setForm({ ...form, [f]: e.target.value })}
                      className="w-full border rounded-xl px-3 py-2 mt-1" />
                  </div>
                ))}
              </div>
              <div role="alert" className="form-feedback">{formError}</div>
              <button onClick={submit} disabled={saving} className="mt-5 w-full bg-indigo-600 text-white py-2.5 rounded-xl hover:bg-indigo-700">
                {saving ? 'Saving…' : editId ? 'Update' : 'Create'}
              </button>
            </div>
          </Dialog>
        )}
    </PageShell>
  )
}
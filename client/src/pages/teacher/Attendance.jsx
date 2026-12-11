import { useEffect, useState } from 'react'
import PageShell from '../../components/PageShell'
import DataTable from '../../components/DataTable'
import api from '../../utils/api'

export default function TeacherAttendance() {
  const [teacher, setTeacher] = useState(null)
  const [students, setStudents] = useState([])
  const [selectedSubject, setSelectedSubject] = useState('')
  const [date, setDate] = useState(new Intl.DateTimeFormat('en-CA',{timeZone:import.meta.env.VITE_INSTITUTION_TIMEZONE||'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))
  const [statuses, setStatuses] = useState({})
  const [records, setRecords] = useState([])
  const [view, setView] = useState('mark')
  const [saving,setSaving] = useState(false)
  const [notice,setNotice] = useState(null)
  const [marksLoading,setMarksLoading]=useState(false)
  const [marksFailed,setMarksFailed]=useState(false)
  const subject=teacher?.subjects?.find(s=>s._id===selectedSubject)
  const roster=subject?students.filter(s=>s.department?.trim().toLowerCase()===subject.department?.trim().toLowerCase()):[]

  useEffect(() => {
    api.get('/teachers/me').then(r => setTeacher(r.data)).catch(()=>{})
    api.get('/students').then(r => setStudents(r.data)).catch(()=>{})
  }, [])

  useEffect(() => {
    if (view === 'history') api.get('/attendance').then(r => setRecords(r.data)).catch(()=>{})
  }, [view])

  useEffect(()=>{let active=true;setStatuses({});setMarksFailed(false);if(!selectedSubject||!date){setMarksLoading(false);return}setMarksLoading(true);api.get('/attendance',{params:{subjectId:selectedSubject,date}}).then(r=>{if(active)setStatuses(Object.fromEntries(r.data.filter(x=>x.studentId?._id).map(x=>[x.studentId._id,x.status])))}).catch(()=>{if(active)setMarksFailed(true)}).finally(()=>{if(active)setMarksLoading(false)});return()=>{active=false}},[selectedSubject,date,view])
  const toggle = id => setStatuses(s => ({ ...s, [id]: s[id] === 'Present' ? 'Absent' : 'Present' }))

  const submit = async () => {
    if (!selectedSubject || !date) { setNotice({ error:true, text:'Choose a subject and date before saving.' }); return }
    setSaving(true); setNotice(null)
    const payload = roster.map(s => ({
      studentId: s._id, subjectId: selectedSubject, date, status: statuses[s._id] || 'Absent'
    }))
    try {
      await api.post('/attendance', payload)
      setNotice({error:false,text:'Attendance saved!'})
    } catch (error) { setNotice({error:true,text:error.response?.data?.message || 'Could not save attendance.'}) } finally { setSaving(false) }
  }

  return (
    <PageShell description="Record class attendance and review previous sessions.">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Attendance</h2>
        <div className="flex gap-3 mb-6">
          <button onClick={() => setView('mark')} className={`px-5 py-2 rounded-xl font-medium text-sm transition-all ${view === 'mark' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border'}`}>Mark Attendance</button>
          <button onClick={() => setView('history')} className={`px-5 py-2 rounded-xl font-medium text-sm transition-all ${view === 'history' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border'}`}>History</button>
        </div>

        {view === 'mark' && (
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="flex gap-4 mb-6">
              <select aria-label="Subject" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)} className="border rounded-xl px-4 py-2 text-sm">
                <option value="">Select Subject</option>
                {teacher?.subjects?.map(s => <option key={s._id} value={s._id}>{s.subjectName}</option>)}
              </select>
              <input aria-label="Attendance date" type="date" value={date} onChange={e => setDate(e.target.value)} className="border rounded-xl px-4 py-2 text-sm" />
            </div>
            <p className="text-sm text-gray-500 mb-3">{!teacher?'Complete your teacher profile first.':!teacher.subjects?.length?'No subjects assigned. Ask your admin to assign a subject.':!subject?'Choose a subject to show its department roster.':marksLoading?'Loading saved marks…':marksFailed?'Could not load existing marks. Change the date or reload before saving.':`${roster.length} students in ${subject.department}. Review all marks before saving.`}</p>
            <div className="flex gap-2 mb-4"><button disabled={marksLoading||marksFailed||!roster.length} className="px-3 py-2 rounded-xl border text-green-600" onClick={()=>setStatuses(Object.fromEntries(roster.map(s=>[s._id,'Present'])))}>All present</button><button disabled={marksLoading||marksFailed||!roster.length} className="px-3 py-2 rounded-xl border text-red-500" onClick={()=>setStatuses(Object.fromEntries(roster.map(s=>[s._id,'Absent'])))}>All absent</button></div>
            <DataTable className="w-full text-sm">
              <thead className="bg-gray-50 border-b"><tr>
                <th className="text-left px-4 py-3 text-gray-600">Student</th>
                <th className="text-left px-4 py-3 text-gray-600">Roll</th>
                <th className="text-left px-4 py-3 text-gray-600">Status</th>
              </tr></thead>
              <tbody>
                {roster.map(s => (
                  <tr key={s._id} className="border-b">
                    <td className="px-4 py-3">{s.fullName}</td>
                    <td className="px-4 py-3">{s.rollNumber}</td>
                    <td className="px-4 py-3">
                      <button disabled={marksLoading||marksFailed} onClick={() => toggle(s._id)} aria-pressed={statuses[s._id] === 'Present'} aria-label={`Attendance for ${s.fullName}: ${statuses[s._id] || 'Absent'}` }
                        className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${statuses[s._id] === 'Present' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {statuses[s._id] || 'Absent'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <div className={notice?.error ? "form-feedback" : "success-feedback"} role="status">{notice?.text}</div>
            <button onClick={submit} disabled={saving || marksLoading || marksFailed || roster.length === 0} className="mt-5 bg-indigo-600 text-white px-8 py-2.5 rounded-xl hover:bg-indigo-700">{saving ? 'Saving…' : 'Save Attendance'}</button>
          </div>
        )}

        {view === 'history' && (
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <DataTable className="w-full text-sm">
              <thead className="bg-gray-50 border-b"><tr>
                {['Student', 'Subject', 'Date', 'Status'].map(h => <th key={h} className="text-left px-6 py-4 text-gray-600 font-semibold">{h}</th>)}
              </tr></thead>
              <tbody>
                {records.map(r => (
                  <tr key={r._id} className="border-b hover:bg-gray-50">
                    <td className="px-6 py-4">{r.studentId?.fullName}</td>
                    <td className="px-6 py-4">{r.subjectId?.subjectName}</td>
                    <td className="px-6 py-4">{r.date}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${r.status === 'Present' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{r.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </div>
        )}
    </PageShell>
  )
}
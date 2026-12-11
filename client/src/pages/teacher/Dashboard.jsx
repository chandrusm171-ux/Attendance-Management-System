import { useEffect, useState } from 'react'
import AttendanceAlerts from '../../components/AttendanceAlerts'
import PageShell from '../../components/PageShell'
import { Hero, MetricCard, Skeleton } from '../../components/DashboardUI'
import DataTable from '../../components/DataTable'
import api from '../../utils/api'
import { BookOpen, Users } from 'lucide-react'

export default function TeacherDashboard() {
  const [teacher, setTeacher] = useState(null)
  const [studentCount, setStudentCount] = useState(0)

  const [loading,setLoading] = useState(true)
  const [failed,setFailed] = useState(false)
  useEffect(() => {
    Promise.allSettled([api.get('/teachers/me').then(r => setTeacher(r.data)), api.get('/students').then(r => setStudentCount(r.data.length))]).then(results => { setFailed(results.some(r=>r.status==='rejected')); setLoading(false) })
  }, [])

  return (
    <PageShell>
        <Hero eyebrow="Teacher overview" title={teacher?.fullName ? `Welcome, ${teacher.fullName}.` : 'Your teaching workspace.'} description="Stay organized with your assigned subjects, students and timetable." to="/teacher/attendance" action="Mark attendance"/>
        {loading ? <Skeleton count={2}/> : failed ? <p className="form-feedback" role="alert">Some dashboard data could not be loaded.</p> : <div className="metrics-grid two"><MetricCard icon={BookOpen} label="Assigned Subjects" value={teacher?.subjects?.length || 0}/><MetricCard icon={Users} label="Students in assigned departments" value={studentCount} tone="purple"/></div>}
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h3 className="font-semibold text-gray-700 mb-4">Your Subjects</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!loading && !teacher && <p className="form-feedback">Your login is not linked to a teacher profile. Ask your administrator to complete your profile in Teachers.</p>}
            {teacher && !teacher.subjects?.length && <p className="text-gray-500">No subjects assigned yet.</p>}
            {teacher?.subjects?.map(s => (
              <div key={s._id} className="border rounded-xl p-4">
                <p className="font-medium text-gray-800">{s.subjectName}</p>
                <p className="text-sm text-gray-500">{s.class} • {s.department}</p>
              </div>
            ))}
          </div>
        </div>
        {teacher?.timetable?.length > 0 && (
          <div className="bg-white rounded-2xl p-6 shadow-sm mt-6">
            <h3 className="font-semibold text-gray-700 mb-4">My Timetable</h3>
            <DataTable className="w-full text-sm"><thead className="bg-gray-50"><tr>{['Day','Time','Subject','Class'].map(h=><th key={h} className="text-left px-4 py-2 text-gray-600">{h}</th>)}</tr></thead>
              <tbody>{teacher.timetable.map((t,i)=><tr key={i} className="border-t"><td className="px-4 py-2">{t.day}</td><td className="px-4 py-2">{t.time}</td><td className="px-4 py-2">{t.subject}</td><td className="px-4 py-2">{t.class}</td></tr>)}</tbody>
            </DataTable>
          </div>
        )}
    <AttendanceAlerts role="teacher"/>
    </PageShell>
  )
}
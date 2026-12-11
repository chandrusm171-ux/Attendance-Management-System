import { useEffect, useState } from 'react'
import AttendanceAlerts from '../../components/AttendanceAlerts'
import PageShell from '../../components/PageShell'
import { Hero, MetricCard, Skeleton } from '../../components/DashboardUI'
import DataTable from '../../components/DataTable'
import api from '../../utils/api'
import { GraduationCap, CheckCircle, XCircle, Percent, DollarSign, Clock, Calendar } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'

export default function StudentDashboard() {
  const [student, setStudent] = useState(null)
  const [attendance, setAttendance] = useState([])

  const [loading,setLoading] = useState(true)
  const [failed,setFailed] = useState(false)
  useEffect(() => {
    Promise.allSettled([api.get('/students/me').then(r => setStudent(r.data)), api.get('/attendance').then(r => setAttendance(r.data))]).then(results => { setFailed(results.some(r=>r.status==='rejected')); setLoading(false) })
  }, [])

  const present = attendance.filter(a => a.status === 'Present').length
  const absent = attendance.length - present
  const percent = attendance.length ? Math.round((present / attendance.length) * 100) : 0
  const chartData = [{ name: 'Present', value: present }, { name: 'Absent', value: absent }]
  

  return (
    <PageShell>
        <Hero eyebrow="Student overview" title={student?.fullName ? `Welcome, ${student.fullName}.` : 'Your learning workspace.'} description={student ? [student.degree,student.department,student.year && `Year ${student.year}`].filter(Boolean).join(' · ') : 'Track your attendance, schedules and academic progress.'} to="/student/attendance" action="View my attendance"/>
        {loading ? <Skeleton/> : failed ? <p className="form-feedback" role="alert">Some dashboard data could not be loaded.</p> : <div className="metrics-grid">
          <MetricCard icon={CheckCircle} label="Present" value={present} tone="green"/>
          <MetricCard icon={XCircle} label="Absent" value={absent} tone="red"/>
          <MetricCard icon={GraduationCap} label="Total Classes" value={attendance.length} tone="blue"/>
          <MetricCard icon={Percent} label="Attendance" value={`${percent}%`} tone={percent >= 75 ? 'indigo' : 'orange'}/>
        </div>}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Pie Chart */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border">
            <h3 className="font-semibold text-gray-700 mb-3">Attendance Overview</h3>
            {attendance.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={chartData} cx="50%" cy="50%" outerRadius={65} innerRadius={44} paddingAngle={3} dataKey="value">
                    <Cell fill="#22c55e" /><Cell fill="#ef4444" />
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-400 text-sm text-center py-8">No data yet</p>
            )}
            <div className={`mt-2 p-2.5 rounded-xl text-xs font-medium text-center ${
              percent >= 75 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
            }`}>
              {attendance.length === 0 ? 'No attendance records yet' : percent >= 75 ? 'Good standing' : `Need ${Math.ceil((0.75 * attendance.length - present) / 0.25)} more classes for 75%`}
            </div>
          </div>

          {/* Fees */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border">
            <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <DollarSign size={16} className="text-indigo-500" /> Fee Status
            </h3>
            {student?.fees?.amount ? (
              <div className="space-y-3">
                <div className="text-center p-4 bg-gray-50 rounded-xl">
                  <p className="text-3xl font-bold text-gray-800">₹{student.fees.amount.toLocaleString()}</p>
                  <p className="text-sm text-gray-500 mt-1">{student.fees.description || 'Total Fees'}</p>
                </div>
                <div className={`p-3 rounded-xl text-center font-semibold text-sm ${
                  student.fees.paid ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                }`}>
                  {student.fees.paid ? '✓ PAID' : '✗ PAYMENT PENDING'}
                </div>
                {!student.fees.paid && student.fees.dueDate && (
                  <p className="text-xs text-center text-red-500 font-medium">
                    Due: {new Date(student.fees.dueDate).toLocaleDateString()}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-gray-400 text-sm text-center py-8">No fees assigned yet</p>
            )}
          </div>

          {/* Upcoming Exams */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border">
            <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <Calendar size={16} className="text-orange-500" /> Upcoming Exams
            </h3>
            {student?.examDates?.length > 0 ? (
              <div className="space-y-2">
                {student.examDates.slice(0, 4).map((exam, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 bg-orange-50 rounded-xl border border-orange-100">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{exam.subject}</p>
                      <p className="text-xs text-gray-500">{exam.room && `Room: ${exam.room}`}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-orange-600">{exam.date}</p>
                      <p className="text-xs text-gray-500">{exam.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-sm text-center py-8">No exams scheduled</p>
            )}
          </div>
        </div>

        {/* Timetable */}
        {student?.timetable?.length > 0 && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border">
            <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <Clock size={16} className="text-indigo-500" /> My Timetable
            </h3>
            <div className="overflow-x-auto">
              <DataTable className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    {['Day', 'Time', 'Subject', 'Room'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-gray-600 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {student.timetable.map((t, i) => (
                    <tr key={i} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-indigo-600">{t.day}</td>
                      <td className="px-4 py-3 text-gray-600">{t.time}</td>
                      <td className="px-4 py-3 text-gray-800 font-medium">{t.subject}</td>
                      <td className="px-4 py-3 text-gray-500">{t.room || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </div>
          </div>
        )}
    <AttendanceAlerts role="student"/>
    </PageShell>
  )
}
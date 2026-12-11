import { Navigate, Outlet, useLocation } from 'react-router-dom'
export default function ProtectedRoute({role}) {
 const location=useLocation(),token=localStorage.getItem('token'),userRole=localStorage.getItem('role')
 if(!token||role&&userRole!==role)return <Navigate replace to={'/login'+(location.pathname==='/student/check-in'?location.search:'')}/>
 return <Outlet/>
}

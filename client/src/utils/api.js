import axios from 'axios'

const api = axios.create({ baseURL: '/api', timeout: 30000 })

let pending = 0
const announce = () => window.dispatchEvent(new CustomEvent('smartattend-api-pending', { detail: pending }))

api.interceptors.request.use(config => {
  pending += 1
  announce()
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(response => {
  pending = Math.max(0, pending - 1); announce(); return response
}, error => {
  pending = Math.max(0, pending - 1); announce()
  if (error.response?.status===401 && !error.config?.url?.includes('/auth/login') && localStorage.getItem('token')) {
    for(const key of ['token','role','userId','profileImage'])localStorage.removeItem(key);window.location.assign('/login'+(window.location.pathname==='/student/check-in'?window.location.search:''));
  }
  if (!error.config?.url?.includes('/auth/login') && error.code !== 'ERR_CANCELED') {
    const message = error.response?.data?.message || 'Check your connection and try again.'
    window.dispatchEvent(new CustomEvent('smartattend-api-error', { detail: typeof message === 'string' ? message : 'Please try again.' }))
  }
  return Promise.reject(error)
})
export default api
export const roles = ['admin','teacher','student']
export const fail = (status, message) => Object.assign(new Error(message), {status})
export const pick = (obj, keys) => Object.fromEntries(keys.filter(k => Object.hasOwn(obj,k)).map(k => [k,obj[k]]))
export const normalize = value => String(value ?? '').trim().toLowerCase()
export const today = () => new Intl.DateTimeFormat('en-CA',{timeZone:process.env.INSTITUTION_TIMEZONE || 'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
export function validDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s }
export const sameDepartment = (student, subject) => !!normalize(subject.department) && normalize(student.department) === normalize(subject.department)
export function credentials(input) {
  const username = typeof input.username === 'string' ? input.username.trim() : ''
  const password = input.password
  if (!username || username.length > 80 || typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) throw fail(400,'Enter a username (1–80 characters) and a password (8–72 UTF-8 bytes).')
  return {username,password}
}
// Beta-binomial predictive probability under a uniform prior; assumes stable attendance propensity.
export function riskForecast(present, total, threshold=75, horizon=5) {
  if (total < 5) return null
  const a = present+1, b = total-present+1
  let risk=0
  for (let k=0;k<=horizon;k++) {
    let prob=1
    for(let j=0;j<k;j++) prob *= (horizon-j)/(j+1)*(a+j)
    for(let j=0;j<horizon-k;j++) prob *= b+j
    for(let j=0;j<horizon;j++) prob /= a+b+j
    if ((present+k)/(total+horizon)*100 < threshold) risk += prob
  }
  return Math.round(Math.min(1,Math.max(0,risk))*100)
}
export function summarize(records, threshold=75) {
  const total=records.length, present=records.filter(r=>r.status==='Present').length
  return {total,present,absent:total-present,rate:total?Math.round(present/total*1000)/10:null,below:total>0 && present/total*100<threshold,risk:riskForecast(present,total,threshold),needed:threshold<100?Math.max(0,Math.ceil((threshold*total-100*present)/(100-threshold))):total>0&&present===total?0:null}
}

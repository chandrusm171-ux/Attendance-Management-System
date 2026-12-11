import { Search, X } from 'lucide-react'
export default function RecordSearch({ value, onChange, count, label }) {
  return <div className="record-toolbar"><div className="record-search"><Search size={17}/><input aria-label={`Search ${label}`} placeholder={`Search ${label}…`} value={value} onChange={e=>onChange(e.target.value)}/>{value && <button type="button" onClick={()=>onChange('')} aria-label="Clear search"><X size={16}/></button>}</div><span>{count} {count === 1 ? 'record' : 'records'}</span></div>
}

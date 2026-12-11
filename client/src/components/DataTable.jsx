export default function DataTable({ children, className = '', ...props }) {
  return <div className="table-scroll" tabIndex={0} role="region" aria-label="Data table, scroll horizontally if needed"><table className={className} {...props}>{children}</table><div className="table-empty"><span>Nothing to display yet</span><small>Records will appear here when available.</small></div></div>
}

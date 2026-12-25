import { useOpenReport } from '../../hooks/useInsights.js'

export default function ReportButton({ className = 'btn btn-primary', children = 'View detailed report' }) {
  const report = useOpenReport()
  return (
    <button type="button" className={className} disabled={report.isPending} onClick={() => report.mutate()}>{children}</button>
  )
}

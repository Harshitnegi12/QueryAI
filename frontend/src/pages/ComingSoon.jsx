import { Link } from 'react-router'

export default function ComingSoon() {
  return (
    <div className="card flex flex-col items-start gap-4 py-10">
      <h2 className="text-2xl">This page is being built</h2>
      <p className="text-quiet">It will open here as soon as it is ready.</p>
      <Link to="/dashboard" className="btn btn-primary">Back to Home</Link>
    </div>
  )
}

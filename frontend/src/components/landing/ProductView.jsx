import Demo from './Demo.jsx'

/** The working demo in a frame that lies back in 3D and stands up while scrolling. */
export default function ProductView() {
  return (
    <section aria-label="Try a question" className="overflow-x-clip bg-[linear-gradient(var(--s1)_50%,var(--bg)_50%)]">
      <div className="mx-auto max-w-[1160px] px-6 pt-12 [perspective:1400px]">
        <div className="stand-up origin-top overflow-hidden rounded-xl border border-line bg-card shadow-panel"><Demo /></div>
        <p className="mt-4 text-center text-[13px] text-quiet">Real answers from the sample database, saved for this page.</p>
      </div>
    </section>
  )
}

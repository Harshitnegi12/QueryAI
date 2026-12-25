/** A card with a soft light that follows the pointer. */
export default function Spotlight({ className = '', children }) {
  const follow = ({ currentTarget, clientX, clientY }) => {
    const { left, top } = currentTarget.getBoundingClientRect()
    currentTarget.style.setProperty('--x', `${clientX - left}px`)
    currentTarget.style.setProperty('--y', `${clientY - top}px`)
  }
  const leave = ({ currentTarget }) => {
    currentTarget.style.removeProperty('--x')
    currentTarget.style.removeProperty('--y')
  }
  return (
    <article className={`card spotlight hover:border-accent/50 ${className}`} onPointerMove={follow} onPointerLeave={leave}>
      {children}
    </article>
  )
}

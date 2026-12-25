const HEIGHT = 34

/** A small line without numbers. It stretches to the width of its box. */
export default function Sparkline({ values }) {
  const highest = Math.max(...values) || 1
  const line = values
    .map((value, index) => `${index ? 'L' : 'M'}${(index / (values.length - 1)) * 100} ${HEIGHT - 2 - (value / highest) * (HEIGHT - 4)}`)
    .join('')
  return (
    <svg viewBox={`0 0 100 ${HEIGHT}`} preserveAspectRatio="none" className="my-1 h-[34px] w-full" aria-hidden="true">
      <path d={`${line}L100 ${HEIGHT}L0 ${HEIGHT}Z`} fill="var(--c1)" opacity={0.1} />
      <path d={line} fill="none" stroke="var(--c1)" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

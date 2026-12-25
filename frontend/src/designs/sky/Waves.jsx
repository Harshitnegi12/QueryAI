/** Soft waves behind the page. They are drawn once and never move. */
const WAVES = {
  header: {
    box: '0 0 760 240',
    paths: [
      ['M0 0C130 30 170 120 300 104S480 20 560 0z', 3, 1],
      ['M210 130C330 120 360 20 480 0H640C560 40 540 150 380 134z', 1, 1],
      ['M420 122C520 100 520 24 610 0H760V60C680 70 640 160 420 122z', 2, 0.75],
    ],
  },
  menu: {
    box: '0 0 226 178',
    paths: [
      ['M0 50C40 20 70 70 115 42S180 0 226 22V178H0z', 3, 1],
      ['M0 74C50 40 90 96 140 62S200 44 226 56V178H0z', 1, 0.7],
    ],
  },
  hero: {
    box: '0 0 1200 520',
    paths: [
      ['M560 0C700 60 690 240 860 230S1060 60 1200 80V0z', 1, 0.7],
      ['M800 0C880 90 900 170 1010 150S1120 40 1200 30V0z', 2, 0.7],
      ['M0 330C160 250 260 430 460 380S700 420 1200 300V520H0z', 1, 0.45],
    ],
  },
  form: {
    box: '0 0 1200 420',
    paths: [
      ['M0 170C220 60 380 260 620 170S980 30 1200 120V420H0z', 1, 0.7],
      ['M0 260C240 170 420 340 700 240S1040 170 1200 220V420H0z', 2, 0.6],
      ['M0 340C300 280 520 400 800 330S1100 290 1200 310V420H0z', 1, 1],
    ],
  },
}

export default function Waves({ kind }) {
  const { box, paths } = WAVES[kind]
  return (
    <svg className={`sky-waves sky-waves-${kind}`} viewBox={box} preserveAspectRatio="none" aria-hidden="true">
      {paths.map(([path, shade, opacity]) => <path key={path} d={path} fill={`var(--wave-${shade})`} opacity={opacity} />)}
    </svg>
  )
}

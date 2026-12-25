import { MapKey } from '../../components/maps/SalesMap.jsx'
import WorldMap from '../../components/maps/WorldMap.jsx'
import { formatShort } from '../../data/format.js'
import PLACES from '../../data/loginMap.json'

const highest = Math.max(...PLACES.map((place) => place.revenue))
const values = Object.fromEntries(PLACES.map((place) => [place.name, place.revenue]))
const format = (value) => formatShort(value, 'USD')
const doNothing = () => {}

/** Saved revenue of each country in 2025, because the login page has no access to the database. */
export default function RevenueMap() {
  return (
    <>
      <WorldMap places={PLACES} values={values} highest={highest} format={format} onPick={doNothing} isSmall />
      <div className="px-9"><MapKey name="Revenue" highest={highest} format={format} /></div>
    </>
  )
}

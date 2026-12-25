import { useParams } from 'react-router'
import { errorMessage } from '../api/client.js'
import { useVerifyCard } from '../api/idCard.js'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import Skeleton from '../components/Skeleton.jsx'
import { LIVE_SITE } from '../data/idCard.js'
import { formatDate } from '../data/format.js'

const NOT_VALID = {
  former: { title: 'Not a current employee', text: 'This card was real, but the person does not have an active account at QueryAI now.' },
  unknown: { title: 'Not a valid card', text: 'QueryAI did not make this card, or the link is not complete.' },
}

/** The page that opens when somebody scans the QR code of an ID card. */
export default function VerifyCard() {
  const { code } = useParams()
  const { data: card, error, isPending, isFetching, refetch, dataUpdatedAt } = useVerifyCard(code)

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[460px] flex-col justify-center gap-5 p-5">
      <Logo />
      {isPending && <Skeleton className="h-80" />}
      {error && <Result isValid={false} title="The card could not be checked" text={errorMessage(error)} />}
      {card && !error && (card.status === 'current' ? <Employee card={card} /> : <Result isValid={false} {...NOT_VALID[card.status]} />)}
      {!isPending && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-quiet">
          <span>{card && !error && `Checked at ${new Date(dataUpdatedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`}</span>
          <button type="button" className="btn btn-quiet" disabled={isFetching} onClick={() => refetch()}>{isFetching ? 'Checking' : 'Check again'}</button>
        </div>
      )}
      <p className="text-[13px] text-quiet">Trust this page only when the address starts with {LIVE_SITE.replace('https://', '')}</p>
    </main>
  )
}

function Employee({ card }) {
  const details = [
    ['Department', card.department],
    ['Employee ID', card.employee_code],
    ['Joined', card.joining_date && formatDate(card.joining_date)],
  ]
  return (
    <Result isValid title="Verified employee" text={<><strong className="font-semibold text-ink">{card.name}</strong> is an employee at QueryAI.</>}>
      <dl className="mt-5">
        {details.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4 border-t border-line py-2.5">
            <dt className="text-quiet">{name}</dt>
            <dd className="text-right font-medium wrap-anywhere">{value || '-'}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] text-quiet">Compare the name with the one on the card.</p>
    </Result>
  )
}

function Result({ isValid, title, text, children }) {
  return (
    <section className={`card p-6 ${isValid ? 'role-4' : 'role-3'}`} role="status">
      <span className="grid size-16 place-items-center rounded-full bg-tint text-role"><Icon name={isValid ? 'check' : 'close'} size={34} strokeWidth={2.4} /></span>
      <h1 className="mt-4 text-[26px] text-role">{title}</h1>
      <p className="mt-1.5 text-base text-quiet">{text}</p>
      {children}
    </section>
  )
}

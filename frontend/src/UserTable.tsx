import { daysBetween, formatDate } from './dates'
import { isInactive, isPasswordOld, type User } from './users'

const COLUMNS = [
  { label: 'Human user' },
  { label: 'Create date' },
  { label: 'Password changed' },
  { label: 'Days since change', numeric: true },
  { label: 'Last access' },
  { label: 'Days since access', numeric: true },
  { label: 'MFA' },
]

function DaysCell({ days, flag }: { days: number; flag: string | null }) {
  return (
    <td className={`px-4 py-3 text-right ${flag ? 'bg-amber-100 text-amber-950' : ''}`}>
      <span className={flag ? 'font-semibold' : ''}>
        {days < 0 ? 'Future date' : days.toLocaleString('en-US')}
      </span>
      {flag && <span className="block text-xs">{flag}</span>}
    </td>
  )
}

export function UserTable({ users, today }: { users: User[]; today: string }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white">
      <table className="w-full text-left text-sm whitespace-nowrap tabular-nums">
        <caption className="sr-only">Password age, last access and MFA status by user</caption>
        <thead className="border-b border-slate-300 bg-slate-100 text-slate-700">
          <tr>
            {COLUMNS.map(({ label, numeric }) => (
              <th
                key={label}
                scope="col"
                className={`px-4 py-3 font-semibold ${numeric ? 'text-right' : ''}`}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {users.map((user) => {
            const passwordDays = daysBetween(user.passwordChangedDate, today)
            const accessDays = daysBetween(user.lastAccessDate, today)
            return (
              <tr key={user.id}>
                <th scope="row" className="px-4 py-3 font-medium text-slate-950">
                  {user.name}
                </th>
                <td className="px-4 py-3">{formatDate(user.createDate)}</td>
                <td className="px-4 py-3">{formatDate(user.passwordChangedDate)}</td>
                <DaysCell
                  days={passwordDays}
                  flag={isPasswordOld(passwordDays) ? 'Over a year' : null}
                />
                <td className="px-4 py-3">{formatDate(user.lastAccessDate)}</td>
                <DaysCell days={accessDays} flag={isInactive(accessDays) ? 'Inactive' : null} />
                <td className="px-4 py-3">{user.mfaEnabled ? 'Yes' : 'No'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

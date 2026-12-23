import { useEffect, useState } from 'react'
import { asOfFromUrl, daysBetween, formatDate, useToday } from './dates'
import { UserTable } from './UserTable'
import { fetchUsers, isInactive, isPasswordOld, type User } from './users'

type MfaFilter = 'all' | 'on' | 'off'
type FlagFilter = 'all' | 'password' | 'inactive'

const selectClass =
  'rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700'

export default function App() {
  const [users, setUsers] = useState<User[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [mfa, setMfa] = useState<MfaFilter>('all')
  const [flag, setFlag] = useState<FlagFilter>('all')

  const realToday = useToday()
  const asOf = asOfFromUrl(window.location.search)
  const today = asOf ?? realToday

  useEffect(() => {
    const controller = new AbortController()
    fetchUsers(controller.signal)
      .then(setUsers)
      .catch((error) => {
        if (controller.signal.aborted) return
        console.error(error)
        setFailed(true)
      })
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setFailed(false)
    setAttempt((n) => n + 1)
  }

  const visible = (users ?? []).filter((user) => {
    if (mfa !== 'all' && user.mfaEnabled !== (mfa === 'on')) return false
    if (flag === 'password') return isPasswordOld(daysBetween(user.passwordChangedDate, today))
    if (flag === 'inactive') return isInactive(daysBetween(user.lastAccessDate, today))
    return true
  })

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-800 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl font-semibold text-slate-950">User access report</h1>
        <p className="mt-1 text-sm text-slate-600">
          Day counts as of {formatDate(today)}
          {asOf && ' (set in the URL, not today)'}. Highlighted: password unchanged for over a
          year, or no access in 90+ days.
        </p>

        {failed ? (
          <div role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 text-sm">
            <p className="text-red-900">Couldn’t load users. Check that the API server is running.</p>
            <button
              type="button"
              onClick={retry}
              className="mt-3 cursor-pointer rounded-md bg-red-800 px-3 py-2 font-medium text-white hover:bg-red-900"
            >
              Try again
            </button>
          </div>
        ) : !users ? (
          <p role="status" className="mt-6 text-sm">
            Loading users…
          </p>
        ) : (
          <>
            <div className="mt-6 mb-4 flex flex-wrap items-end gap-4">
              <label className="grid gap-1 text-sm font-medium">
                MFA
                <select
                  className={selectClass}
                  value={mfa}
                  onChange={(e) => setMfa(e.target.value as MfaFilter)}
                >
                  <option value="all">All</option>
                  <option value="on">Yes</option>
                  <option value="off">No</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Highlight
                <select
                  className={selectClass}
                  value={flag}
                  onChange={(e) => setFlag(e.target.value as FlagFilter)}
                >
                  <option value="all">All users</option>
                  <option value="password">Password over a year old</option>
                  <option value="inactive">No access in 90+ days</option>
                </select>
              </label>
              <p role="status" className="py-2 text-sm text-slate-600">
                Showing {visible.length} of {users.length} users
              </p>
            </div>
            {visible.length > 0 ? (
              <UserTable users={visible} today={today} />
            ) : (
              <p className="rounded-lg border border-slate-300 bg-white p-6 text-sm">
                No users match these filters.
              </p>
            )}
          </>
        )}
      </div>
    </main>
  )
}

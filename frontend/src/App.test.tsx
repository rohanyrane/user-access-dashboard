import { act, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import type { User } from './users'

const users: User[] = [
  {
    id: 1,
    name: 'Old Password',
    createDate: '2020-10-01',
    passwordChangedDate: '2021-10-01',
    lastAccessDate: '2025-05-17',
    mfaEnabled: true,
  },
  {
    id: 2,
    name: 'Long Gone',
    createDate: '2020-10-01',
    passwordChangedDate: '2025-05-01',
    lastAccessDate: '2025-01-04',
    mfaEnabled: false,
  },
]

const okResponse = () => new Response(JSON.stringify(users))

const cells = (name: string) =>
  within(screen.getByRole('row', { name: new RegExp(name) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(new Date(2025, 4, 18, 23, 59, 30))
  vi.stubGlobal('fetch', vi.fn(async () => okResponse()))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('computes day counts and highlights only values past a threshold', async () => {
  render(<App />)
  await screen.findByRole('table')

  expect(cells('Old Password')).toEqual([
    'Oct 1, 2020',
    'Oct 1, 2021',
    '1,325Over a year',
    'May 17, 2025',
    '1',
    'Yes',
  ])
  expect(cells('Long Gone').slice(2)).toEqual(['17', 'Jan 4, 2025', '134Inactive', 'No'])
})

test('day counts advance past midnight without a reload', async () => {
  render(<App />)
  await screen.findByRole('table')
  expect(cells('Old Password')[4]).toBe('1')

  act(() => vi.advanceTimersByTime(60_000))

  expect(cells('Old Password')[4]).toBe('2')
})

test('filters by MFA and by highlight', async () => {
  render(<App />)
  const mfa = await screen.findByLabelText('MFA')

  fireEvent.change(mfa, { target: { value: 'off' } })
  expect(screen.queryByText('Old Password')).toBeNull()
  expect(screen.getByText('Long Gone')).toBeTruthy()

  fireEvent.change(screen.getByLabelText('Highlight'), { target: { value: 'password' } })
  expect(screen.getByText('No users match these filters.')).toBeTruthy()
})

test('shows an error and recovers on retry', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.mocked(fetch).mockResolvedValueOnce(new Response('', { status: 502 }))
  render(<App />)

  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))

  expect(await screen.findByText('Old Password')).toBeTruthy()
})

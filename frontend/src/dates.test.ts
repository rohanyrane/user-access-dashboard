import { asOfFromUrl, daysBetween, formatDate, localToday } from './dates'
import { isInactive, isPasswordOld } from './users'

test('daysBetween matches the brief’s sample as of May 18 2025', () => {
  expect(daysBetween('2021-10-01', '2025-05-18')).toBe(1325)
  expect(daysBetween('2019-09-23', '2025-05-18')).toBe(2064)
  expect(daysBetween('2025-01-04', '2025-05-18')).toBe(134)
})

test('daysBetween handles same-day, leap-day and future dates', () => {
  expect(daysBetween('2025-05-18', '2025-05-18')).toBe(0)
  expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2)
  expect(daysBetween('2025-05-23', '2025-05-18')).toBe(-5)
})

test('localToday uses the local calendar date, even just before midnight', () => {
  expect(localToday(new Date(2025, 0, 5, 23, 59))).toBe('2025-01-05')
})

test('formatDate does not shift the day', () => {
  expect(formatDate('2020-10-01')).toBe('Oct 1, 2020')
})

test('thresholds are flagged from the right day', () => {
  expect([365, 366].map(isPasswordOld)).toEqual([false, true])
  expect([89, 90].map(isInactive)).toEqual([false, true])
})

test('asOfFromUrl accepts only real dates', () => {
  expect(asOfFromUrl('?asOf=2025-05-18')).toBe('2025-05-18')
  expect(asOfFromUrl('')).toBeNull()
  expect(asOfFromUrl('?asOf=yesterday')).toBeNull()
  expect(asOfFromUrl('?asOf=2025-02-31')).toBeNull()
})

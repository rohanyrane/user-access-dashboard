import { useEffect, useState } from 'react'

const MS_PER_DAY = 86_400_000

const displayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_DAY)
}

export function formatDate(date: string): string {
  return displayFormat.format(Date.parse(date))
}

export function localToday(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function useToday(): string {
  const [today, setToday] = useState(() => localToday())
  useEffect(() => {
    const timer = setInterval(() => setToday(localToday()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return today
}

export function asOfFromUrl(search: string): string | null {
  const value = new URLSearchParams(search).get('asOf')
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const time = Date.parse(value)
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value) ? value : null
}

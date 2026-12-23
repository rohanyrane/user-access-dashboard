export interface User {
  id: number
  name: string
  createDate: string
  passwordChangedDate: string
  lastAccessDate: string
  mfaEnabled: boolean
}

export async function fetchUsers(signal?: AbortSignal): Promise<User[]> {
  const response = await fetch('/api/users', { signal })
  if (!response.ok) throw new Error(`GET /api/users returned ${response.status}`)
  return response.json()
}

export const isPasswordOld = (days: number) => days > 365

export const isInactive = (days: number) => days >= 90

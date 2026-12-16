import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/api/http'

/** A signed-in session of the user (`GET /me/sessions`). */
export type DeviceSession = {
  id: string
  label: string
  location: string
  lastActiveAt: string
  isCurrent: boolean
}

const devicesKey = ['me', 'sessions'] as const

/** Where the account is signed in (`GET /me/sessions`). */
export function useDevices(enabled: boolean) {
  return useQuery({
    queryKey: devicesKey,
    queryFn: ({ signal }) => api.get<DeviceSession[]>('/me/sessions', signal),
    enabled,
  })
}

/** "Log out of other devices" (`DELETE /me/sessions`). */
export function useSignOutOtherDevices() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => api.delete('/me/sessions'),
    onSuccess: () => client.invalidateQueries({ queryKey: devicesKey }),
  })
}

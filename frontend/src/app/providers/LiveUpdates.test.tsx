import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { api } from '@/api/http'
import { latestServerData, primeServerData, type ServerData } from '@/api/serverData'
import { makeStore } from '@/store'

import { CHECK_EVERY_MS, LiveUpdates } from './LiveUpdates'

const before = latestServerData()
beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  primeServerData(before)
})

it('loads the data again only when the server has something new', async () => {
  primeServerData({ ...before, version: 'v1' } as ServerData)
  let version = 'v1'
  const get = vi.spyOn(api, 'get').mockImplementation(async (path: string) => {
    if (path === '/bootstrap/version') return { version } as never
    return { ...before, version } as never
  })
  const loads = () => get.mock.calls.filter(([path]) => path === '/bootstrap').length
  render(
    <Provider store={makeStore()}>
      <LiveUpdates />
    </Provider>,
  )
  const tick = () => act(() => vi.advanceTimersByTimeAsync(CHECK_EVERY_MS))

  await tick()
  expect(loads()).toBe(0)
  version = 'v2'
  await tick()
  expect(loads()).toBe(1)
  await tick()
  expect(loads()).toBe(1)
})

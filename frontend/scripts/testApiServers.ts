/**
 * Vitest global setup: starts one throw-away Flask API per test worker (backend/e2e_server.py),
 * each with its own seeded SQLite file, and gives the tests their ports (`inject('apiPorts')`).
 * Test files that talk to the API call `withTestApi()` (src/test/api.ts), which resets their
 * worker's database first, so files never see each other's changes.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import type { TestProject } from 'vitest/node'

declare module 'vitest' {
  export interface ProvidedContext {
    /** Same declaration as src/test/api.ts, for this file's own TypeScript project. */
    apiPorts: number[]
  }
}

const BACKEND = resolve(import.meta.dirname, '../../backend')
const PYTHON = [
  join(BACKEND, '.venv', 'Scripts', 'python.exe'),
  join(BACKEND, '.venv', 'bin', 'python'),
].find((path) => existsSync(path))

function start(folder: string): Promise<{ port: number; child: ChildProcess }> {
  return new Promise((resolvePort, reject) => {
    if (!PYTHON) {
      reject(new Error('backend/.venv not found: set up the backend first (backend/README.md).'))
      return
    }
    const child = spawn(PYTHON, ['e2e_server.py', '--port', '0', '--dir', folder], {
      cwd: BACKEND,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, PYTHONUTF8: '1' },
    })
    let output = ''
    const timer = setTimeout(() => reject(new Error(`API did not start:\n${output}`)), 60_000)
    const onData = (chunk: Buffer) => {
      output += chunk.toString()
      const match = /READY (\d+)/.exec(output)
      if (match) {
        clearTimeout(timer)
        resolvePort({ port: Number(match[1]), child })
      }
    }
    child.stdout.on('data', onData)
    child.stderr.on('data', onData)
    child.on('exit', (code) => {
      clearTimeout(timer)
      reject(new Error(`API exited (${code}):\n${output}`))
    })
  })
}

export default async function setup(project: TestProject) {
  const workers = Number(project.config.maxWorkers) || 4
  const root = mkdtempSync(join(tmpdir(), 'api-tests-'))
  const servers = await Promise.all(
    Array.from({ length: workers }, (_, i) => start(join(root, `worker-${i + 1}`))),
  )
  project.provide(
    'apiPorts',
    servers.map((s) => s.port),
  )
  return async () => {
    await Promise.all(
      servers.map(
        ({ child }) =>
          new Promise<void>((done) => {
            child.once('exit', () => done())
            child.stdin?.end()
            child.kill()
          }),
      ),
    )
    try {
      rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
    } catch {
      // Windows may hold the SQLite file a moment longer; the OS cleans its temp folder.
    }
  }
}

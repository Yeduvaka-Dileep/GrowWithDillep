/**
 * The whole app for the browser tests: a production build of the website (port 5183) and a
 * throw-away API with demo data (port 8183, backend/e2e_server.py). Nothing here touches the
 * development database or the dev servers. Started and stopped by Playwright.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

export const SITE = 'http://localhost:5183'
const API_PORT = '8183'
const frontend = resolve(import.meta.dirname, '..').replace(/^[a-z]:/, (d) => d.toUpperCase())
const backend = resolve(frontend, '../backend')
const python = ['Scripts/python.exe', 'bin/python']
  .map((path) => join(backend, '.venv', path))
  .find((path) => existsSync(path))
if (!python) throw new Error('backend/.venv not found: set up the backend first.')

const folder = mkdtempSync(join(tmpdir(), 'browser-tests-'))
const env = {
  ...process.env,
  PYTHONUTF8: '1',
  VITE_DEV_API_PROXY_TARGET: `http://127.0.0.1:${API_PORT}`,
}
const vite = join(frontend, 'node_modules/vite/bin/vite.js')
const dist = join(folder, 'dist')
const built = spawnSync(
  process.execPath,
  [vite, 'build', '--outDir', dist, '--logLevel', 'error'],
  {
    cwd: frontend,
    stdio: 'inherit',
    env,
  },
)
if (built.status !== 0) process.exit(built.status ?? 1)

const children = [
  // The API stops by itself when this process ends (its stdin closes).
  spawn(
    python,
    ['e2e_server.py', '--port', API_PORT, '--dir', join(folder, 'api'), '--site-url', SITE],
    { cwd: backend, stdio: ['pipe', 'inherit', 'inherit'], env },
  ),
  spawn(
    process.execPath,
    [vite, 'preview', '--outDir', dist, '--port', '5183', '--strictPort', '--host', 'localhost'],
    { cwd: frontend, stdio: 'inherit', env },
  ),
]
const stop = (code) => {
  for (const child of children) child.kill()
  process.exit(code)
}
for (const child of children) child.on('exit', (code) => stop(code ?? 1))
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

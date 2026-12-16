/**
 * Runs the whole app locally with one command: `npm run dev` (from this folder).
 *
 * Starts the Flask API (port 8000), waits until it answers, then starts the Vite dev server
 * (port 5173), which forwards /api to it. Ctrl+C stops both; if one stops, so does the other.
 * First-time setup (venv, .env, database) is in backend/README.md.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createConnection } from 'node:net'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const windows = process.platform === 'win32'
// Some Windows terminals start in "c:\…"; tools then see two copies of the same file.
const root = fileURLToPath(new URL('.', import.meta.url)).replace(/^[a-z]:/, (d) => d.toUpperCase())
const backend = join(root, 'backend')
const frontend = join(root, 'frontend')
const python = join(backend, '.venv', windows ? 'Scripts/python.exe' : 'bin/python')
const vite = join(frontend, 'node_modules/vite/bin/vite.js')
const HEALTH = 'http://127.0.0.1:8000/api/v1/health'

const fail = (message) => {
  console.error(message)
  process.exit(1)
}
if (!existsSync(python)) fail('backend/.venv is missing. Follow "Run it locally" in backend/README.md.')
if (!existsSync(vite)) fail('Frontend packages are missing. Run: npm --prefix frontend install')

const portInUse = (port) =>
  new Promise((resolve) => {
    const socket = createConnection({ port, host: 'localhost' })
    socket.once('connect', () => (socket.destroy(), resolve(true)))
    socket.once('error', () => resolve(false))
  })
for (const port of [8000, 5173]) {
  if (await portInUse(port)) fail(`Port ${port} is already in use. Is the app already running?`)
}

const children = []
let stopping = false

function stop(code) {
  if (stopping) return
  stopping = true
  for (const child of children) {
    if (child.exitCode !== null) continue
    // Windows: also end the processes the child started (the Flask reloader).
    if (windows) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    else child.kill('SIGTERM')
  }
  process.exit(code)
}

function start(name, command, args, cwd, env = {}) {
  const child = spawn(command, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } })
  children.push(child)
  child.on('error', (error) => {
    console.error(`${name} could not start: ${error.message}`)
    stop(1)
  })
  child.on('exit', (code) => {
    if (!stopping) console.error(`${name} stopped.`)
    stop(code ?? 0)
  })
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

start('Backend', python, ['-m', 'flask', 'run', '--port', '8000', '--reload'], backend, {
  FLASK_APP: 'wsgi.py',
})

const deadline = Date.now() + 60_000
while (!(await fetch(HEALTH).then((r) => r.ok, () => false))) {
  if (Date.now() > deadline) {
    console.error('The backend did not answer within 60 seconds.')
    stop(1)
  }
  await new Promise((resolve) => setTimeout(resolve, 300))
}

start('Frontend', process.execPath, [vite], frontend)

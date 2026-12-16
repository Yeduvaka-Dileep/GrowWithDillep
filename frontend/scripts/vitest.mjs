/**
 * Runs Vitest with an upper-case Windows drive letter.
 *
 * Some terminals (e.g. VS Code on Windows) start in "c:\…" instead of "C:\…". Vitest then loads two
 * copies of itself and every test fails with "failed to find the current suite". Starting Vitest
 * from the normalised path avoids that. On macOS/Linux this simply runs Vitest.
 */
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const upperDrive = (path) => path.replace(/^[a-z]:/, (drive) => drive.toUpperCase())
const cli = upperDrive(fileURLToPath(new URL('../node_modules/vitest/vitest.mjs', import.meta.url)))
const cwd = upperDrive(process.cwd())

const result = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], {
  cwd,
  stdio: 'inherit',
})
process.exit(result.status ?? 1)

/** One state file shared by every host, so a tip read in DSH is not repeated in the CLI. */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** @param {NodeJS.ProcessEnv} [env] */
export function statePath(env = process.env) {
  if (env.WAITREAD_STATE) return env.WAITREAD_STATE
  const base = env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config')
  return path.join(base, 'waitread', 'state.json')
}

const EMPTY = { seen: {}, muted: false, progress: {}, total: 0 }

/** @param {string} [file] */
export function readState(file = statePath()) {
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
    return { ...EMPTY, ...raw, seen: raw.seen || {}, progress: raw.progress || {} }
  } catch {
    return { ...EMPTY }
  }
}

/** @param {object} state @param {string} [file] */
export function writeState(state, file = statePath()) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(state, null, 1))
  fs.renameSync(tmp, file)
  return state
}

/**
 * Record a read and drop entries older than 90 days.
 * @param {object} state @param {string} id @param {number} [now]
 */
export function markSeen(state, id, now = Date.now()) {
  state.seen[id] = now
  state.total = (state.total || 0) + 1
  const cutoff = now - 90 * 86400000
  for (const key of Object.keys(state.seen)) if (state.seen[key] < cutoff) delete state.seen[key]
  return state
}

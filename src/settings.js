import { sports } from './parts.js'
import { definitions } from './packs/registry.js'

// The editor and machine importer share these ranges. Only store overrides.
const range = (key, label, initial, min, max, step, unit = '%') => ({
  key,
  label,
  initial,
  min,
  max,
  step,
  unit,
})
const variable = new Set(['ball', 'steel', 'bounce', ...Object.keys(sports)])
const drives = {
  fan: 'Airflow',
  belt: 'Speed',
  rotor: 'Speed',
  flipper: 'Swing',
  spring: 'Tension',
  trampoline: 'Tension',
  bumper: 'Kick',
  cannon: 'Power',
}
export function settingsFor(type) {
  if (variable.has(type)) {
    const bounce = sports[type]?.[3] ?? (type === 'bounce' ? 0.99 : type === 'ball' ? 0.24 : 0.08)
    return [
      range('massFactor', 'Mass', 1, 0.1, 5, 0.1),
      range('rebound', 'Rebound', bounce, 0, 1, 0.01),
      range('grip', 'Friction', 0.58, 0, 1.5, 0.01),
      range('gravity', 'Gravity', 1, -1, 2, 0.05),
    ]
  }
  if (drives[type]) return [range('strength', drives[type], 1, 0.25, 2, 0.05)]
  const delay = definitions[type]?.defaultDelay
  if (delay) return [range('delay', type === 'metronome' ? 'Period' : 'Delay', delay, 0.5, 6, 0.05, 's')]
  return []
}

export function applySettings(part, data) {
  for (const { key, initial, min, max } of settingsFor(part.type)) {
    const value = data[key]
    if (value === undefined || value === initial) delete part[key]
    else if (Number.isFinite(value) && value >= min && value <= max) part[key] = value
    // Early preview builds allowed 110% rebound. Avoid unbounded energy
    // gain inside closed tracks when loading one of those machines.
    else if (key === 'rebound' && Number.isFinite(value) && value > 1 && value <= 1.1) part[key] = 1
    else throw new TypeError('Invalid machine ' + key)
  }
}

import { Simulation, dt } from '../physics.js'
import { validateBuild } from '../saves.js'
import { free } from '../levels.js'

export function machineFor({ build, links, cables, cuts }) {
  return validateBuild({ build, links, cables, cuts }, free)
}

// Each performance is an ordinary workshop machine. Use integer ticks so that
// seeking back to the same point produces the same chain of contacts.
export class Take {
  constructor(show, sound) {
    this.show = show
    this.machine = machineFor(show)
    this.end = Math.round(show.duration / dt)
    this.sound = sound
    this.rewind()
  }

  rewind() {
    this.sim?.dispose()
    this.tick = 0
    this.chalk = []
    this.sim = new Simulation(this.machine.build, this.machine, (...args) => {
      if (!this.silent) this.sound?.(...args)
    })
  }

  // A long seek can require thousands of physics steps. Yield to the browser
  // between batches, and suppress all sounds from the skipped interval.
  advance(target, seeking = false, deadline = Infinity) {
    const limit = Math.min(this.end, target)
    this.silent = seeking
    while (this.tick < limit) {
      this.sim.step(this.tick + 1 === limit)
      this.tick++
      // Record the actual banked path, including the length skipped on a seek.
      if (this.show.id === 'bankshot' && this.tick % 4 === 0 && limit - this.tick < 60) {
        this.chalk = this.chalk.filter((p) => this.tick - p.tick < 60)
        for (const n of this.sim.loose) {
          if (n.spent || !['cueBall', 'stripeBall'].includes(n.type)) continue
          const v = n.body.linvel()
          if (v.x * v.x + v.y * v.y < 0.01) continue
          const { x, y } = n.body.translation()
          this.chalk.push({ tick: this.tick, x, y, stripe: n.type === 'stripeBall' })
        }
      }
      if (seeking && this.tick % 12 === 0 && performance.now() >= deadline) break
    }
    this.silent = false
    return this.tick === limit
  }

  get caption() {
    return this.show.cues.findLast(([at]) => this.tick >= Math.round(at / dt))[1]
  }

  dispose() {
    this.sim.dispose()
  }
}

import { part } from '../parts.js'

const build = []
function place(type, x, y, options = {}) {
  return build.push({ ...part(type, x, 0, 0, y), ...options }) - 1
}

// The only fan that runs immediately. The parcel drifts out of its jet
// and coasts across the open stretch to the bellows.
place('parachute', -8.7, 12.54)
place('fan', -10.8, 12.65, { strength: 0.35 })
place('pipe', -10.43, 12.18, { length: 2.25 })
place('pinwheel', -6.5, 12.95)
place('outlet', -4.12, 14.17)
place('lamp', -2.4, 13.86)

// The burst spins up two outlets. Keep the lower one clear of the nozzle.
place('bellows', 4.17, 6.57)
place('pipe', 4.28, 6.08, { length: 2.48 })
place('pinwheel', 8.29, 5.93)
place('pipe', 9.325, 5.46, { length: 4.35 })
const right = place('outlet', 10.25, 6.08)
const lower = place('outlet', 6.25, 5.08)
const launch = place('fan', 10.7, 2.94, { strength: 0.3, flipped: true })
place('girder', 10.57, 2.39, { length: 2 })
place('plank', 8, 3.53, { length: 3.65 })
place('beach', 8.2, 3.76, { rebound: 0.12 })

// One beach ball has two jobs. It clips the pump handle, then hits the
// horn that powers the return fan just in time for the balloon.
place('bikePump', 2.2, 0.73, { flipped: true })
const crosswind = place('fan', 2.45, 5.51, { flipped: true, strength: 0.35 })
place('pinwheel', -3.38, 5.39)
place('outlet', -5.1, 5.65)
place('lamp', -6.65, 5.56)
place('girder', -5.03, 4.87, { length: 5.7 })
place('pipe', 0.07, 0.36, { length: 7.6 })
place('horn', -4.75, 0.44, { flipped: true })
place('pinwheel', -7.75, 0.45)
const left = place('outlet', -10, 0.75)
place('lamp', -10, 2.45)
const tailwind = place('fan', -10.43, 9.25, { strength: 0.75 })
place('pipe', -10.43, 8.78, { length: 2.25 })

// The balloon bumps the switch just before the pin catches it.
place('pipe', 2.1, 15.11, { length: 3.56 })
const trigger = place('switch', 4.4, 14.72, { angle: 180 })
place('needle', 5.75, 13.3, { angle: 90 })
const finish = place('outlet', 6.9, 11.87)
place('lamp', 8.35, 11.74)
place('magnifier', 9.72, 11.86)
place('girder', 8.34, 11.22, { length: 3.91 })
place('sparkler', 10.96, 12.72, { angle: 180 })
place('sparkler', 11.03, 10.65, { angle: 123 })
place('sparkler', 9.27, 9.14, { angle: 63 })
place('sparkler', 7.23, 9.61, { angle: 28 })

export default {
  id: 'gale',
  title: 'Gale Force',
  blurb: 'A parachute, a beach ball and a balloon race to light four sparklers.',
  icon: 'pinwheel',
  aqua: true,
  duration: 11.5,
  build,
  links: [],
  cables: [
    [right, launch, 'wire'],
    [lower, crosswind, 'wire'],
    [left, tailwind, 'wire'],
    [trigger, finish, 'wire'],
  ],
  cuts: [],
  cues: [
    [0, 'Special delivery! Aim for the bellows.'],
    [2.75, 'One puff spins up two fans.'],
    [4, 'Hit the pump, then honk the horn!'],
    [5.8, 'Two crosswinds carry the balloon back.'],
    [8.5, 'Tap the switch before the balloon pops!'],
  ],
  check(sim) {
    return (
      sim.loose.some((n) => n.type === 'balloon' && n.spent) &&
      sim.nodes.filter((n) => n.type === 'sparkler' && n.active).length === 4 &&
      sim.nodes.every(
        (n) => !['bellows', 'horn', 'pinwheel', 'needle', 'lamp'].includes(n.type) || n.active,
      )
    )
  },
}

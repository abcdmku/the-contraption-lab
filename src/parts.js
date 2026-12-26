// Dimensions in workshop units. Positions are measured at the bottom of each part.
import { definitions, keys } from './packs/registry.js'
export const parts = {
  spring: ['Spring', 2.1, 0.74, 1.85, 'Launches anything that lands on the plate.'],
  ramp: ['Ramp', 3.6, 1.64, 1.65, 'Flip to reverse the slope. Rotate to change the incline.'],
  fan: ['Fan', 1.12, 2.42, 2, 'Blows light objects in the direction of the blades.'],
  crate: ['Crate', 1.5, 1.5, 1.5, 'A solid wooden box. Stack parts on top.'],
  domino: ['Domino', 0.34, 1.8, 0.92, 'Tip one into another to start a chain.'],
  belt: ['Conveyor', 3.4, 0.48, 1.6, 'The arrows show which way the belt carries things.'],
  plank: ['Plank', 3.4, 0.22, 1.26, 'A level shelf. Raise it to make a bridge.'],
  wall: ['Wall', 0.28, 1.85, 3.4, 'Turn the wall to deflect a rolling ball.'],
  ball: ['Red ball', 1.12, 1.12, 1.12, 'Land this ball inside the striped bucket.'],
  bucket: ['Bucket', 2.36, 1.85, 2.36, 'Catch a red ball here.'],
  steel: ['Steel ball', 0.96, 0.96, 0.96, 'Heavy, rolls well and reacts to magnets.'],
  magnet: ['Magnet', 1.5, 1.3, 1.5, 'Pulls steel balls towards its poles.'],
  bounce: ['Rainbow ball', 0.91, 0.91, 0.91, 'A rubber ball with a lively bounce.'],
  seesaw: ['Seesaw', 4.6, 1.17, 1.3, 'Drop a weight on one end to lift the other.'],
  block: ['Brick', 1.4, 0.64, 0.82, 'A loose brick. Stack it or knock it over.'],
  balloon: ['Balloon', 1.24, 1.24, 1.24, 'Floats upwards and drifts on air currents.'],
  bumper: ['Bumper', 1.4, 1, 1.4, 'Kicks nearby objects sideways like a pinball bumper.'],
  dynamite: ['TNT', 0.9, 1.1, 0.9, 'Impact sets off a shock wave.'],
  gate: ['Gate', 0.27, 2.55, 3, 'All gates open when a button is pressed.'],
  button: ['Button', 1.6, 0.17, 1.6, 'Put weight on this button to lower all gates.'],
  rotor: ['Rotor', 3.4, 1.1, 0.29, 'A rotating paddle that bats things away.'],
  tower: ['Big ramp', 4.8, 4, 1.85, 'A tall wooden starting ramp.'],
  drum: ['Barrel', 1.2, 1.64, 1.2, 'An unfastened steel drum. Try tipping it over.'],
}
export const size = (type) => parts[type].slice(1, 4)
// Keep a fixed inset from the end, shrinking both drums uniformly only
// when there isn't enough room to fit the two full-size drive wheels.
export function conveyorAxle(length = parts.belt[1]) {
  const scale = Math.min(1, length / 0.92)
  return { x: length / 2 - 0.22 * scale, scale }
}
export const sports = {
  bowling: ['Bowling ball', 0.56, 3, 0.12],
  basketball: ['Basketball', 0.53, 0.8, 0.69],
  soccer: ['Soccer ball', 0.51, 0.69, 0.63],
  beach: ['Beach ball', 0.47, 0.16, 0.54],
  eight: ['Eight ball', 0.36, 1.8, 0.55],
  baseball: ['Baseball', 0.32, 1.2, 0.42],
  tennis: ['Tennis ball', 0.3, 0.6, 0.8],
  marble: ['Marble', 0.29, 2.1, 0.37],
  golf: ['Golf ball', 0.26, 1.9, 0.65],
  superball: ['Super ball', 0.25, 1, 0.95],
}
for (const [t, [name, r, density, bounce]] of Object.entries(sports))
  parts[t] = [
    name,
    2 * r,
    2 * r,
    2 * r,
    name +
      ' • ' +
      (density > 1.5 ? 'Heavy' : density < 0.5 ? 'Lightweight' : 'Medium weight') +
      ' • ' +
      Math.round(100 * bounce) +
      '% rebound',
  ]
Object.assign(parts, {
  bricks: ['Brick wall', 3.2, 0.56, 1.25, 'A solid wall. Rotate it or change its length.'],
  stone: ['Stone wall', 3.2, 0.56, 1.25, 'A solid stone barrier.'],
  girder: ['Girder', 3.2, 0.44, 1.25, 'A sturdy metal platform.'],
  pipe: ['Brass pipe', 3.2, 0.42, 0.42, 'A polished brass rail.'],
  logs: ['Log', 3.2, 0.55, 0.55, 'A rough timber beam.'],
  basket: ['Basket', 2.36, 1.85, 2.36, 'Catch balls in this wicker basket.'],
  hay: ['Hay bale', 1.6, 1.35, 1.35, 'A stationary block of straw.'],
  motor: ['Motor', 1.8, 1.55, 1, 'Turns gears when connected to a live outlet.'],
  outlet: ['Outlet', 1, 1.35, 0.42, 'Transfers power from a switch to nearby appliances.'],
  lamp: ['Light bulb', 1, 1.6, 1, 'Lights up when a nearby outlet turns on.'],
  mixer: ['Mixer', 1.5, 1.66, 1, 'Whisks when connected to a live outlet.'],
  switch: ['Switch', 1, 0.85, 0.85, 'Hit with a ball to activate nearby outlets.'],
  gear: ['Gear', 1.52, 1.52, 0.34, 'Transfers rotation from a motor.'],
  pulley: ['Pulley', 0.9, 0.9, 0.34, 'Route a rope over this wheel.'],
  jack: ['Jack', 2.5, 0.65, 1.4, 'Raises a load by extending its piston.'],
  weight: ['Weight', 1, 1.1, 1, 'An iron weight for seesaws and pulley systems.'],
  trampoline: ['Trampoline', 2.4, 0.52, 2.4, 'Bounces falling objects back up.'],
  candle: ['Candle', 0.52, 1.46, 0.52, 'A nearby flame or focused light ignites the wick.'],
  rocket: ['Rocket', 1, 2, 0.8, 'Takes off when the fuse lights.'],
  bomb: ['Bomb', 0.98, 1.2, 1, 'A short fuse triggers an explosion.'],
  match: ['Match', 0.76, 1.3, 0.7, 'A spring-mounted match.'],
  magnifier: ['Magnifier', 1.05, 1.52, 0.46, 'Focuses nearby light to start a fire.'],
  flashlight: ['Flashlight', 1.5, 0.73, 0.73, 'Hit to light the beam.'],
  horn: ['Horn', 1.6, 0.8, 0.7, 'Squeeze to make a blast of air.'],
  blimp: ['Blimp', 2.5, 1.22, 1.1, 'Propels itself across the screen.'],
  bell: ['Bell', 1.15, 0.88, 1.15, 'Strike the bell to make it ring.'],
  cannon: ['Cannon', 2, 1.3, 1, 'Fires a ball when the machine starts.'],
  ballbox: ['Dispenser', 1.55, 1.7, 1.1, 'Drops a ball when the machine starts.'],
})
for (const key of keys) {
  if (Object.hasOwn(parts, key)) throw new Error('Duplicate part ' + key)
  parts[key] = definitions[key].part
}
const baseSpheres = ['ball', 'steel', 'bounce', 'balloon', ...Object.keys(sports)]
export const spheres = [...baseSpheres, ...keys.filter((k) => definitions[k].sphere)]
export const dynamic = [
  ...baseSpheres,
  'domino',
  'block',
  'drum',
  'seesaw',
  'blimp',
  'weight',
  ...keys.filter((k) => definitions[k].dynamic),
]
export const adjustable = [
  'bricks',
  'pipe',
  'girder',
  'stone',
  'plank',
  'belt',
  'logs',
  ...keys.filter((k) => definitions[k].adjustable),
]
export const tilt = (type) => (type === 'tower' ? -0.52 : -0.39)
export const rampLength = (type) => (type === 'tower' ? 5.1 : 3.7)
export const rampMiddle = (type) => (type === 'tower' ? 2.64 : 0.86)
export const rad = (deg) => (deg * Math.PI) / 180
export const part = (type, x = 0, z = 0, angle = 0, y = 0) => ({ type, x, z, angle, y })
export const offset = (type) => (type === 'seesaw' ? 1.05 : dynamic.includes(type) ? size(type)[1] / 2 : 0)
export function footprint(p) {
  const [w, h] = size(p.type),
    a = rad(p.angle),
    s = Math.abs(Math.sin(a)),
    c = Math.abs(Math.cos(a))
  return spheres.includes(p.type) ? [w, h] : [(p.length || w) * c + h * s, h * c + (p.length || w) * s]
}

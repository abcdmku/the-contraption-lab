import R from '@dimforge/rapier3d-compat'
import { size, rad, tilt, rampLength, rampMiddle, dynamic, spheres, part, sports } from './parts.js'
import { power, prepareCircuits } from './circuits.js'
import { drive } from './machines.js'
import { Rig } from './rope.js'
import { definitions } from './packs/registry.js'

export const ready = R.init()
export const dt = 1 / 120
const v = (x = 0, y = 0, z = 0) => ({ x, y, z })
const turn = (a) => ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) })
const box = (w, h, d) => R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
const densities = {
  steel: 6,
  bounce: 1.65,
  balloon: 0.06,
  domino: 0.67,
  seesaw: 0.52,
  block: 1.3,
  drum: 0.35,
  weight: 4,
}
const moving = ['rotor', 'gate', 'jack', 'rocket']
export class Simulation {
  constructor(items, level = {}, sound = () => {}) {
    const world = (this.world = new R.World(v(0, -9.81)))
    this.level = level
    this.sound = sound
    world.timestep = dt
    // Minimize speculative contacts at flush rail joints in custom machines.
    if (!level.win) world.integrationParameters.normalizedPredictionDistance = 0.0001
    world.numSolverIterations = 8
    this.events = new R.EventQueue(true)
    this.time = 0
    this.open = false
    this.won = false
    this.lastHit = -1
    this.nodes = items.map((p) => this.add(p))
    prepareCircuits(this.nodes, this.level)
    this.loose = this.nodes.filter((n) => dynamic.includes(n.type))
    this.buckets = this.nodes.filter((n) => ['basket', 'bucket'].includes(n.type))
    this.rig = new Rig(this.nodes, level.links)
  }
  add(p) {
    const { x, y, type, angle } = p,
      a = rad(angle),
      [width, h, d] = size(type),
      w = p.length || width,
      spec = definitions[type],
      isLoose = dynamic.includes(type)
    const desc = isLoose
      ? R.RigidBodyDesc.dynamic()
      : moving.includes(type) || spec?.kinematic
        ? R.RigidBodyDesc.kinematicPositionBased()
        : R.RigidBodyDesc.fixed()
    desc.setTranslation(x, y + h / 2, 0).setRotation(turn(a))
    if (isLoose) {
      desc.enabledTranslations(true, true, false).enabledRotations(false, false, true)
      desc
        .setCcdEnabled(true)
        .setLinearDamping(type === 'balloon' ? 1.25 : 0.02)
        .setAngularDamping(0.07)
      if (type === 'balloon') desc.setGravityScale(-0.42)
      if (type === 'blimp') desc.setGravityScale(0)
      if (spec?.gravity != null) desc.setGravityScale(spec.gravity)
    }
    const body = this.world.createRigidBody(desc)
    body.userData = { type }
    const add = (shape, dx = 0, dy = 0, rot = null) => {
      shape
        .setTranslation(dx, dy, 0)
        .setFriction(spec?.friction ?? (type === 'belt' ? 0.16 : 0.58))
        .setDensity(spec?.density ?? sports[type]?.[2] ?? densities[type] ?? 1)
      if (spec?.sensor) shape.setSensor(true)
      if (rot) shape.setRotation(rot)
      if (isLoose)
        shape
          .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
          .setRestitution(sports[type]?.[3] ?? (type === 'bounce' ? 0.99 : type === 'ball' ? 0.24 : 0.08))
      if (['bounce', 'superball'].includes(type))
        shape.setRestitutionCombineRule(R.CoefficientCombineRule.Max)
      if (spec?.restitution != null) shape.setRestitution(spec.restitution)
      this.world.createCollider(shape, body)
    }
    if (spec?.colliders) {
      for (const [cw, ch, cx = 0, cy = 0, deg = 0] of spec.colliders)
        add(box(cw, ch, d), cx, cy, turn(rad(deg)))
    } else if (spheres.includes(type)) add(R.ColliderDesc.ball(w / 2))
    else if (type === 'bucket' || type === 'basket') {
      add(box(2.13, 0.14, 2), 0, 0.07 - h / 2)
      for (let side of [-1, 1]) add(box(0.134, h, 2), side * 1.087)
    } else if (type === 'tower' || type === 'ramp') {
      const t = tilt(type),
        L = rampLength(type),
        m = rampMiddle(type)
      add(box(L, 0.28, d), 0, m - h / 2, turn(t))
      for (const sign of [-1, 1]) {
        const xx = sign * (L / 2 - 0.45) * Math.cos(t),
          hh = m + xx * Math.tan(t)
        add(box(0.23, hh, d - 0.23), xx, (hh - h) / 2)
      }
    } else if (type === 'gear' || type === 'pulley') add(R.ColliderDesc.ball(w / 2))
    else if (type === 'rotor') add(box(w, 0.6, d))
    else if (type === 'seesaw') {
      add(box(w, 0.24, d))
      const base = this.world.createRigidBody(
        R.RigidBodyDesc.fixed()
          .setTranslation(x, y + h / 2, 0)
          .setRotation(turn(a)),
      )
      this.world.createImpulseJoint(R.JointData.revolute(v(), v(), v(0, 0, 1)), base, body, true)
    } else add(box(w, h, d))
    return {
      ...p,
      body,
      step: spec?.step,
      a,
      c: Math.cos(a),
      s: Math.sin(a),
      pulse: -10,
      inside: 0,
      active: false,
      spent: false,
    }
  }
  spawn(type, x, y, vx, vy) {
    const n = this.add(part(type, x, 0, 0, y - size(type)[1] / 2))
    this.nodes.push(n)
    this.loose.push(n)
    n.body.setLinvel(v(vx, vy), true)
    return n
  }
  explode(n) {
    if (!n.spent) this.sound('boom')
    n.spent = true
    n.pulse = this.time
    n.body.setEnabled(false)
    const c = n.body.translation()
    for (const item of this.loose) {
      const p = item.body.translation(),
        dx = p.x - c.x,
        dy = p.y - c.y,
        r = Math.hypot(dx, dy)
      if (r > 0 && r < 5) {
        const f = (19 - 3 * r) / r
        item.body.setLinvel(v(dx * f, dy * f), true)
      }
    }
  }
  step(renderPose = false) {
    if (renderPose)
      for (const n of this.nodes) {
        if (n.body.isFixed() || n.type === 'jack') continue
        const q = n.body.rotation()
        n.previous = { pos: n.body.translation(), rot: q }
      }
    this.time += dt
    this.rig.step(dt)
    drive(this, dt)
    power(this.nodes, this.time, this.sound, this.level)
    for (const n of this.nodes) {
      if (!n.spent) n.step?.(n, this, dt)
      if (n.type === 'bomb' && n.spent && n.body.isEnabled()) this.explode(n)
      if (n.type === 'rocket' && n.active) {
        const t = this.time - n.activatedAt
        n.body.setNextKinematicTranslation(v(n.x - n.s * 9 * t * t, n.y + 1 + n.c * 9 * t * t))
      }
    }
    this.world.step(this.events)
    this.events.drainCollisionEvents((a, b, began) => {
      if (!began || this.time - this.lastHit < 0.049) return
      const first = this.world.getCollider(a).parent(),
        second = this.world.getCollider(b).parent(),
        v = first.linvel(),
        u = second.linvel()
      const impact = Math.hypot(v.x - u.x, v.y - u.y)
      if (impact > 0.74) {
        this.lastHit = this.time
        const surface = first.isDynamic() ? second : first
        this.sound('knock', Math.min(1, impact / 6), first.translation().x, surface.userData?.type)
      }
    })
    this.check()
  }
  check() {
    const { win, target, count = 1, zones } = this.level
    if (!win || this.won) return
    let done = 0
    for (const n of this.nodes) {
      if (n.type !== target) continue
      const p = n.body.translation(),
        r = size(n.type)[0] / 2
      if (win === 'exit' && (p.x < -12 - r || p.x > 12 + r || p.y < -r || p.y > 16 + r)) done++
      if (win === 'power' && (target === 'bomb' ? n.spent : n.active)) done++
      if (win === 'catch') {
        const inside = zones
          ? zones.some((b) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h)
          : this.buckets.some((b) => Math.abs(p.x - b.x) < 1.04 && p.y - b.y < 1.84 && p.y - b.y > 0.14)
        n.inside = inside ? n.inside + dt : 0
        if (n.inside > 0.28) done++
      }
    }
    this.progress = done
    this.won = done >= count
  }
  dispose() {
    this.events.free()
    this.world.free()
  }
}

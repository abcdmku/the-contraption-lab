import R from '@dimforge/rapier3d-compat'
import { size, rad, tilt, rampLength, rampMiddle, dynamic, spheres, part, sports } from './parts.js'
import { power, prepareCircuits } from './circuits.js'
import { drive } from './machines.js'
import { Rig } from './rope.js'
import { definitions } from './packs/registry.js'
import { facing } from './orientation.js'
import { blastWave } from './blastWave.js'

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
}
const moving = ['rotor', 'gate', 'jack', 'rocket']

// Compound bodies can accumulate tiny off-axis rotations from the 3D
// contact solver, even with the axes locked. Keep their 2D pose and spin.
function keepInPlane(body) {
  if (!body.isEnabled() || body.isSleeping()) return
  const q = body.rotation()
  if (q.x || q.y) {
    const norm = Math.hypot(q.z, q.w)
    body.setRotation({ x: 0, y: 0, z: q.z / norm, w: q.w / norm }, false)
  }
  const w = body.angvel()
  if (w.x || w.y) body.setAngvel(v(0, 0, w.z), false)
  const p = body.translation()
  if (p.z) body.setTranslation(v(p.x, p.y), false)
  const u = body.linvel()
  if (u.z) body.setLinvel(v(u.x, u.y), false)
}

export class Simulation {
  constructor(items, level = {}, sound = () => {}) {
    const world = (this.world = new R.World(v(0, -9.81)))
    this.level = level
    this.sound = sound
    world.timestep = dt
    // Minimize speculative contacts where running surfaces meet.
    world.integrationParameters.normalizedPredictionDistance = 0.0001
    world.numSolverIterations = 8
    // Resolve simultaneous contacts (a load, the pivot and its cargo)
    // together before integrating the next substep.
    world.numInternalPgsIterations = 4
    this.events = new R.EventQueue(true)
    this.time = 0
    this.stepped = false
    this.open = false
    this.won = false
    this.lastHit = new Map()
    this.nodes = items.map((p) => this.add(p))
    prepareCircuits(this.nodes, this.level)
    this.loose = this.nodes.filter((n) => dynamic.includes(n.type))
    this.buckets = this.nodes.filter((n) => ['basket', 'bucket'].includes(n.type))
    this.rig = new Rig(this.nodes, level.links)
  }
  add(p) {
    const { x, y, type, angle } = p,
      a = rad(angle),
      f = facing(p),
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
      // The fulcrum pins the beam's centre. Only its angle can change.
      const free = type !== 'seesaw'
      // Rapier needs both tangential axes in its contact solver. Locking Z
      // here suppresses friction even along X on a horizontal track. Project
      // depth out immediately after each step, before any game state is read.
      desc.enabledTranslations(free, free, free).enabledRotations(false, false, true)
      desc
        .setCcdEnabled(true)
        .setLinearDamping(type === 'balloon' ? 1.25 : 0.02)
        .setAngularDamping(0.07)
      if (type === 'balloon') desc.setGravityScale(-0.42)
      if (type === 'blimp') desc.setGravityScale(0)
      if (spec?.gravity != null) desc.setGravityScale(spec.gravity)
      if (p.gravity != null) desc.setGravityScale(p.gravity)
    }
    const body = this.world.createRigidBody(desc)
    body.userData = { type }
    const add = (shape, dx = 0, dy = 0, angle = 0, mass) => {
      shape
        .setTranslation(f * dx, dy, 0)
        .setFriction(p.grip ?? spec?.friction ?? (type === 'belt' ? 0.16 : 0.58))
      if (mass != null) shape.setMass(mass)
      else
        shape.setDensity((spec?.density ?? sports[type]?.[2] ?? densities[type] ?? 1) * (p.massFactor ?? 1))
      if (spec?.frictionRule === 'min') shape.setFrictionCombineRule(R.CoefficientCombineRule.Min)
      if (spec?.frictionRule === 'max') shape.setFrictionCombineRule(R.CoefficientCombineRule.Max)
      if (spec?.sensor) shape.setSensor(true)
      if (angle) shape.setRotation(turn(f * angle))
      if (isLoose)
        shape
          .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
          .setRestitution(sports[type]?.[3] ?? (type === 'bounce' ? 0.99 : type === 'ball' ? 0.24 : 0.08))
      // Averaging the ball with an inert rail halves its stated rebound.
      if (spheres.includes(type)) shape.setRestitutionCombineRule(R.CoefficientCombineRule.Max)
      if (spec?.restitution != null) shape.setRestitution(spec.restitution)
      if (p.rebound != null) shape.setRestitution(p.rebound)
      this.world.createCollider(shape, body)
    }
    if (spec?.createCollider) add(spec.createCollider(R))
    else if (spec?.colliders) {
      for (const [cw, ch, cx = 0, cy = 0, deg = 0] of spec.colliders) add(box(cw, ch, d), cx, cy, rad(deg))
    } else if (type === 'weight') {
      // The narrow hook clears obstacles that would catch the iron base.
      // Retain the 4.4-unit load, with its centre of mass below the hook.
      add(R.ColliderDesc.roundCylinder(0.3, 0.45, 0.05), 0, -0.2, 0, 4.28)
      add(R.ColliderDesc.capsule(0.05, 0.15), 0, 0.35, 0, 0.12)
    } else if (spheres.includes(type)) add(R.ColliderDesc.ball(w / 2))
    else if (type === 'bucket' || type === 'basket') {
      add(box(2.13, 0.14, 2), 0, 0.07 - h / 2)
      for (let side of [-1, 1]) add(box(0.134, h, 2), side * 1.087)
    } else if (type === 'tower' || type === 'ramp') {
      const t = tilt(type),
        L = rampLength(type),
        m = rampMiddle(type)
      add(box(L, 0.28, d), 0, m - h / 2, t)
      for (const sign of [-1, 1]) {
        const xx = sign * (L / 2 - 0.45) * Math.cos(t),
          hh = m + xx * Math.tan(t)
        add(box(0.23, hh, d - 0.23), xx, (hh - h) / 2)
      }
    } else if (type === 'gear' || type === 'pulley') add(R.ColliderDesc.ball(w / 2))
    else if (type === 'rotor') add(box(w, 0.6, d))
    else if (type === 'seesaw') add(box(w, 0.24, d))
    else add(box(w, h, d))
    return {
      ...p,
      body,
      contactRadius: Math.hypot(w, h) / 2,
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
    if (!n.body.isEnabled()) return
    const center = n.body.translation()
    if (!n.spent) this.sound('boom', 1, center.x, n.type)
    n.spent = n.active = true
    n.pulse = this.time
    n.body.setEnabled(false)
    blastWave(this, center)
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
    power(this.nodes, this.time, this.sound, this.level, this.world)
    for (const n of this.nodes) {
      if (!n.spent) n.step?.(n, this, dt)
      if (!n.spent && n.cookOffAt <= this.time) this.explode(n)
      if (n.type === 'bomb' && n.spent && n.body.isEnabled()) this.explode(n)
      if (n.type === 'rocket' && n.active) {
        const t = this.time - n.activatedAt
        n.body.setNextKinematicTranslation(v(n.x - n.s * 9 * t * t, n.y + 1 + n.c * 9 * t * t))
      }
    }
    this.world.step(this.events)
    this.stepped = true
    for (const n of this.loose) keepInPlane(n.body)
    this.events.drainCollisionEvents((a, b, began) => {
      if (!began) return
      const left = this.world.getCollider(a),
        right = this.world.getCollider(b)
      if (left.isSensor() || right.isSensor()) return
      const first = left.parent(),
        second = right.parent(),
        v = first.linvel(),
        u = second.linvel()
      // The solver has already reduced the incoming speed. A steel ball
      // can be almost stationary after a hard landing. Recover the normal
      // velocity change from all impulses on the contacting face.
      let x,
        impact = 0
      this.world.contactPair(left, right, (manifold) => {
        const normal = manifold.normal()
        const rebound = Math.abs((v.x - u.x) * normal.x + (v.y - u.y) * normal.y)
        let impulse = 0
        for (let i = 0; i < manifold.numContacts(); i++) impulse += manifold.contactImpulse(i)
        const change = impulse * (first.invMass() + second.invMass())
        impact = Math.max(impact, rebound, change - rebound)
        if (manifold.numSolverContacts()) x ??= manifold.solverContactPoint(0)?.x
      })
      // A very brief CCD hit may already have separated by the end of this step.
      if (x === undefined) impact = Math.max(impact, Math.hypot(v.x - u.x, v.y - u.y))
      if (impact > 0.74) {
        const billiard = [first, second].find((body) =>
          ['cueBall', 'stripeBall'].includes(body.userData.type),
        )
        const surface = billiard ?? (first.isDynamic() ? second : first)
        // A ball at the end of a long ramp belongs in that side's speaker,
        // even when Rapier reports the ramp before the ball.
        x ??= (first.isDynamic() ? first : second).translation().x
        const other = first === surface ? second : first
        // Suppress chatter from a resting pair, never an unrelated impact
        // elsewhere on the board. Compound colliders share one body handle.
        const pair = Math.min(first.handle, second.handle) + '/' + Math.max(first.handle, second.handle)
        if (this.time - (this.lastHit.get(pair) ?? -1) < 0.049) return
        this.lastHit.set(pair, this.time)
        this.sound('knock', Math.min(1, impact / 6), x, surface.userData.type, other.userData.type)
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
          : this.buckets.some((b) => {
              const h = size(b.type)[1],
                dx = p.x - b.x,
                dy = p.y - b.y - h / 2
              const localY = dy * b.c - dx * b.s + h / 2
              return Math.abs(dx * b.c + dy * b.s) < 1.04 && localY < h && localY > 0.14
            })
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

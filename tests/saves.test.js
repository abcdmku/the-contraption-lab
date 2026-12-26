import { test } from 'node:test'
import assert from 'node:assert/strict'
import { free, levels } from '../src/levels.js'
import { adjustable, footprint, part, parts, size } from '../src/parts.js'
import { puzzleId, validateBuild } from '../src/saves.js'
import { leads } from '../src/connections.js'

const machine = {
  build: ['battery', 'outlet', 'lamp', 'motor', 'gear', 'weight', 'pulley', 'seesaw'].map((t, i) =>
    part(t, 2 * i - 7, 0, 0, 3),
  ),
  links: [[5, 6, 7]],
  cables: [
    [0, 1, 'wire'],
    [3, 4, 'belt'],
  ],
  cuts: [[1, 2]],
}

test('Puzzle identities are unique, independent of ordering and compatible with legacy solutions', () => {
  const ids = new Set()
  for (const level of [free, ...levels]) {
    const id = puzzleId(level)
    assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.equal(ids.has(id), false, id)
    ids.add(id)
    assert.equal(puzzleId({ title: level.title }), id)
    const build = level.solution ?? []
    const v1 = { version: 1, index: levels.indexOf(level), build, links: level.links ?? [] }
    const saved = validateBuild(v1, level)
    assert.deepEqual(saved.build, build)
    assert.deepEqual(validateBuild({ ...saved, id }, level), saved)
  }
  assert.throws(() => validateBuild({ id: puzzleId(levels[1]), build: [] }, levels[0]))
})

test('Puzzle ropes always come from the level and cannot be changed through a save', () => {
  const level = levels.find((p) => p.links?.length)
  const saved = validateBuild({ ...machine, build: [] }, level)
  assert.deepEqual(saved, { build: [], links: level.links, cables: [], cuts: [] })
  assert.notEqual(saved.links[0], level.links[0])
  assert.throws(() => validateBuild({ build: [...level.solution, ...level.solution] }, level))
  assert.throws(() => validateBuild({ build: [part('battery')] }, levels[0]))
})

test('Free build preserves manual wiring, belts, cuts and ropes across save and load', () => {
  const json = JSON.stringify({ ...machine, id: puzzleId(free), version: 2, index: -1 })
  const saved = validateBuild(JSON.parse(json), free)
  assert.deepEqual(saved, machine)
  assert.deepEqual(leads(saved.build, saved), leads(machine.build, machine))
  const reverse = validateBuild({ ...machine, cables: [[1, 0, 'wire']] }, free)
  assert.deepEqual(reverse.cables, [[0, 1, 'wire']])
})

test('First-release machines retain usable ropes and clear redundant ties', () => {
  const build = machine.build
  const links = [
    [5, 6, 7],
    [0, 2],
    [7, 6, 5],
  ]
  for (const old of [
    { build, links },
    { build, links, index: -1, version: 1 },
  ]) {
    assert.deepEqual(validateBuild(old, free), { build, links: [[5, 6, 7]], cables: [], cuts: [] })
  }
})

test('Every part can be saved along either edge, including rotated and extended pieces', () => {
  for (const type of Object.keys(parts)) {
    for (const angle of [-180, -15, 0, 90, 135]) {
      for (const length of adjustable.includes(type) ? [0.5, 19] : [undefined]) {
        const p = part(type, 0, 0, angle)
        if (length) p.length = length
        const [w, h] = footprint(p)
        const dy = size(type)[1] / 2
        const build = [
          { ...p, x: w / 2 - 12, y: Math.min(h / 2, 16 - h / 2) - dy },
          { ...p, x: 12 - w / 2, y: 16 - h / 2 - dy },
        ]
        assert.deepEqual(validateBuild({ build }, free).build, build)
      }
    }
  }
})

test('Reject malformed saves and strip runtime fields before building a machine', () => {
  const p = part('ball')
  const obj = { ...p, active: true, step: 42, spent: true, body: {}, inputs: [] }
  assert.deepEqual(validateBuild({ build: [obj] }, free).build, [p])
  for (const data of [null, {}, { build: 'x' }, { build: [], version: 666 }, { build: Array(181).fill(p) }])
    assert.throws(() => validateBuild(data, free))
  for (const change of [
    { type: '__proto__' },
    { type: 'missing' },
    { type: ['ball'] },
    { z: 1 },
    { y: -4 },
    { x: 42 },
    { angle: Infinity },
    { angle: 400 },
    { x: NaN },
    { y: '0' },
    { length: 2 },
    { type: 'plank', length: 20 },
    { type: 'belt', length: 0 },
  ])
    assert.throws(() => validateBuild({ build: [{ ...p, ...change }] }, free))
})

test('Reject dangling, invalid and duplicate connections before rendering', () => {
  for (const data of [
    { links: [[5]] },
    { links: [[5, 6, 5]] },
    { links: [[5, 3, 7]] },
    { links: [[0, 1]] },
    { links: [[-1, 7]] },
    { links: [[7, 8]] },
    { links: [['5', 7]] },
    {
      links: [
        [5, 7],
        [7, 5],
      ],
    },
    { cables: [[0, 1, 'belt']] },
    { cables: [[2, 7, 'wire']] },
    { cables: [[0, 1]] },
    {
      cables: [
        [0, 1, 'wire'],
        [1, 0, 'wire'],
      ],
    },
    { cables: [[1, 2, 'wire']] },
    { cables: [[0, 88, 'wire']] },
    { cuts: [[1, 1]] },
    { cuts: [[1, '2']] },
    { cuts: [[0, 7]] },
    { cuts: [[1, 2, 'wire']] },
    {
      cuts: [
        [1, 2],
        [2, 1],
      ],
    },
  ])
    assert.throws(() => validateBuild({ ...machine, ...data }, free), JSON.stringify(data))
})

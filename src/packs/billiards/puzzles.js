import { part } from '../../parts.js'

const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const cushion = (x, y, length, angle = 0) => ({ ...p('feltRail', x, y, angle), length })

const frame = [
  cushion(0, 2.5, 18),
  cushion(0, 13, 18),
  cushion(-9.25, 7.75, 10, 90),
  cushion(9.25, 7.75, 10, 90),
]

const breakShot = {
  title: 'Clean Break',
  goal: 'Sink the stripe with a straight shot.',
  hint: 'Line the blue tip up with the white ball. Leave a little air between the tip and the ball.',
  win: 'power',
  target: 'stripeBall',
  fixed: [...frame, p('cueBall', -3.5, 8), p('stripeBall', 2.5, 8), p('pocket', 8, 7.5)],
  stock: { poolCue: 1, feltRail: 1 },
  solution: [p('poolCue', -6, 8.25)],
}

const bank = {
  title: 'Corner Cut',
  goal: 'Bank the white ball up into the corner pocket.',
  hint: 'Turn the green cushion 45 degrees. The ball turns just before its center reaches the cushion.',
  win: 'power',
  target: 'pocket',
  fixed: [...frame, p('poolCue', -6, 5.25), p('cueBall', -3.5, 5), p('pocket', 6.5, 11), cushion(0, 8, 11)],
  stock: { feltRail: 1, plank: 1 },
  solution: [p('feltRail', 7.5, 5.25, 45)],
}

const punch = {
  title: 'Southpaw',
  goal: 'Punch the striped ball into the left pocket.',
  hint: 'Flip the glove to punch left. Drop the steel ball through the chute onto the gold pad.',
  win: 'power',
  target: 'stripeBall',
  fixed: [
    cushion(0, 2.5, 18),
    cushion(-9.25, 7.75, 10, 90),
    cushion(9.25, 7.75, 10, 90),
    cushion(-2.25, 9, 13.5),
    p('pipe', 5, 12, 90),
    p('pipe', 6.75, 12, 90),
    p('stripeBall', 2.75, 5),
    p('pocket', -8, 4.5),
    p('girder', 5, 4.25),
  ],
  stock: { boxingGlove: 1, steel: 1, domino: 1 },
  solution: [{ ...p('boxingGlove', 5, 4.75), flipped: true }, p('steel', 6, 13.5)],
}

export default [breakShot, bank, punch]

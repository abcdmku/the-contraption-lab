import { test } from 'node:test'
import assert from 'node:assert/strict'
import { trayGrid, trayIconScale } from '../src/tray.js'
import { size } from '../src/parts.js'

test('A wider tray reveals more columns and a taller phone tray reveals more rows', () => {
  const narrow = trayGrid(99, 497, 106, false, true)
  const wide = trayGrid(550, 541, 106, false, true)
  assert.deepEqual(narrow, { columns: 1, rows: 6, expanded: false })
  assert.deepEqual(wide, { columns: 7, rows: 7, expanded: true })
  assert.deepEqual(trayGrid(227, 73, 106, true, true), { columns: 4, rows: 1, expanded: false })
  assert.deepEqual(trayGrid(227, 318, 106, true, true), { columns: 4, rows: 5, expanded: true })
})

test('Every puzzle part remains reachable on a single page as the drawer moves', () => {
  for (const bottom of [false, true])
    for (let count = 1; count <= 5; count++) {
      for (let extent = 70; extent < 600; extent += 17) {
        const grid = trayGrid(extent, extent, count, bottom, false)
        assert.ok(grid.columns * grid.rows >= count)
        assert.ok(grid.columns <= count && grid.rows <= count)
      }
    }
})

test('Part previews show relative size without shrinking a marble to its literal scale', () => {
  const scale = (name) => trayIconScale(size(name))
  assert.ok(scale('marble') < scale('beach'))
  assert.ok(scale('beach') < scale('bowling'))
  assert.ok(scale('bowling') < scale('girder'))
  assert.ok(scale('marble') / scale('bowling') > size('marble')[0] / size('bowling')[0])
  assert.equal(scale('tower'), 1)
})

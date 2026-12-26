import { definitions as optics } from './optics/rules.js'
import { definitions as animals } from './animals/rules.js'
import { definitions as air } from './air/rules.js'
import { definitions as power } from './power/rules.js'
import { definitions as pinball } from './pinball/rules.js'
import { definitions as factory } from './factory/rules.js'
import { definitions as kitchen } from './kitchen/rules.js'
import { definitions as garden } from './garden/rules.js'
import { definitions as transit } from './transit/rules.js'
export const packs = { optics, animals, air, power, pinball, factory, kitchen, garden, transit }
export const definitions = Object.assign({}, ...Object.values(packs))
export const keys = Object.keys(definitions)

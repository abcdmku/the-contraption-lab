import * as optics from './optics/art.js'
import * as animals from './animals/art.js'
import * as air from './air/art.js'
import * as power from './power/art.js'
import * as pinball from './pinball/art.js'
import * as factory from './factory/art.js'
import * as mechanisms from './mechanisms/art.js'
import * as timing from './timing/art.js'
import * as pets from './pets/art.js'
import * as masonry from './masonry/art.js'
import * as ignition from './ignition/art.js'
import * as toolbox from './toolbox/art.js'
import * as billiards from './billiards/art.js'
import * as tubes from './tubes/art.js'
import * as kitchen from './kitchen/art.js'
import * as garden from './garden/art.js'
import * as transit from './transit/art.js'
import { packs } from './registry.js'
export const art = {}
const artists = {
  optics,
  animals,
  air,
  power,
  pinball,
  factory,
  kitchen,
  garden,
  transit,
  masonry,
  ignition,
  toolbox,
  billiards,
  tubes,
  pets,
  mechanisms,
  timing,
}
for (const [name, pack] of Object.entries(packs))
  for (const type of Object.keys(pack)) art[type] = artists[name]

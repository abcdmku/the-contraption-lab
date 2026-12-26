import cascade from './cascade.js'
import domino from './domino.js'
import bankshot from './bankshot.js'
import breakfast from './breakfast.js'
import rescue from './rescue.js'
import gale from './gale.js'
import spectrum from './spectrum.js'
import launch from './launch.js'

export const shows = [cascade, domino, bankshot, breakfast, rescue, gale, spectrum, launch]
export const findShow = (id) => shows.find((show) => show.id === id)

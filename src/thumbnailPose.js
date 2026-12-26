import * as T from 'three'
import { rad, spheres } from './parts.js'
import { setJackHeight } from './mechanical.js'

// Yaw, elevation and optional print angle in degrees. The board remains in
// profile. Turn the tray camera toward whichever surface explains the part.
const poses = new Map()
function pose(types, yaw, elevation, tilt = 0) {
  for (const type of types.split(' ')) poses.set(type, [yaw, elevation, tilt])
}

// Broad working faces and open containers disappear from a level viewpoint.
pose('skillet', -14, 48)
pose('trampoline button gravityPad', 8, 34)
pose('belt trapDoor springboard drawbridge weighbridge', -18, 27)
pose('plank', -23, 33)
pose('bricks stone girder silverColumn yellowBrick timber reeds glass ice rubber feltRail', -19, 20)
pose('block crate hay', 27, 21)
pose('basket bucket flowerPot', 16, 27)
pose('hopper funnel tube elbow', 10, 19)
pose('bankRamp arch halfPipe', -17, 16)
pose('ramp tower', 19, 14)
pose('gate wall', 60, 13)
pose('domino', 70, 10, -10)
pose('seesaw', -21, 15)
pose('bumper', 8, 23)
pose('spring', -13, 15)
pose('jack', 14, 10)
pose('switch', 29, 17)
pose('toaster', 24, 23)
pose('kettle coffeeMaker mixer bell', 12, 12)
pose('drum', -10, 17)
pose('motor dynamo brakeRoll', 17, 14)
pose('gear pulley', 8, 6)
pose('fan', 44, 7)
pose('cannon vacuum horn flashlight lightCannon laser greenLaser blueLaser', 25, 11)
pose('poolCue', 21, 6, 27)
pose('rotor', 7, 7, 23)
pose('logs pipe', 30, 13)
pose('mirror beamSplitter redFilter greenFilter blueFilter', 11, 9, 11)
pose('eggTimer relay metronome pocket rollover dropTarget outlet solar', 0, 0)

// Pose only cloned, articulated parts. For example, the closed jack looks
// almost identical to a short rail and the resting toast is below the slot.
function showMechanism(type, model) {
  switch (type) {
    case 'jack':
      setJackHeight(model, 0.88)
      break
    case 'spring':
      model.getObjectByName('springtop').position.y = 0.11
      model.getObjectByName('springCoils').scale.y = 1 + 0.11 / 0.36
      break
    case 'toaster':
      model.getObjectByName('toasterBread').position.y = 1.37
      break
    case 'eggTimer':
      model.getObjectByName('timerHand').rotation.z = -Math.PI / 3
      break
    case 'metronome':
      model.getObjectByName('beatArm').rotation.z = -0.39
      break
  }
}

export function thumbnailCamera(type, model, { width, height }) {
  showMechanism(type, model)
  const [yaw, pitch, tilt] = poses.get(type) ?? (spheres.includes(type) ? [0, 0, 0] : [7, 6, 0])
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50)
  camera.position.setFromSphericalCoords(12, rad(90 - pitch), rad(yaw))
  camera.lookAt(0, 0, 0)
  camera.rotateZ(-rad(tilt))
  camera.updateMatrixWorld()
  model.updateMatrixWorld()

  // Fit the actual visible mesh, leaving one pixel for ink and another for
  // clearance. The same units-per-pixel on both axes keep every ball round.
  const bounds = new T.Box3(),
    matrix = new T.Matrix4(),
    vertex = new T.Vector3()
  model.traverseVisible((o) => {
    if (!o.isMesh) return
    matrix.multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld)
    const pts = o.geometry.attributes.position
    for (let i = 0; i < pts.count; i++)
      bounds.expandByPoint(vertex.fromBufferAttribute(pts, i).applyMatrix4(matrix))
  })
  const span = bounds.getSize(new T.Vector3())
  const c = bounds.getCenter(new T.Vector3())
  const unit = Math.max(span.x / (width - 4), span.y / (height - 4))
  camera.left = c.x - (width * unit) / 2
  camera.right = c.x + (width * unit) / 2
  camera.top = c.y + (height * unit) / 2
  camera.bottom = c.y - (height * unit) / 2
  camera.updateProjectionMatrix()
  return camera
}

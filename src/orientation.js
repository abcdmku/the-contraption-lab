// The part's local X can point left or right. Rotation always acts after reflection.
export const facing = (p) => (p.flipped ? -1 : 1)

export function flipPart(p) {
  if (p.flipped) delete p.flipped
  else p.flipped = true
  p.angle = -p.angle || 0
}

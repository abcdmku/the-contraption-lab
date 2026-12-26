# The Contraption Lab

[Play in the browser](https://abcdmku.github.io/the-contraption-lab/)

Build chain reactions from a side view. The pieces are 3D meshes, and the simulation constrains them to the same vertical plane so a ball always meets the rail you put in its path. Orbit for a closer look, or follow one part through a run.

The lab has **125 puzzles in 24 chapters** and [**153 parts in 23 bins**](PARTS.md). First Steps and Blast Alley adapt scenes in the supplied reference images. The other chapters include original machines built around pinball, optics, clockwork animals, wind power, water wheels, billiards and factory equipment.

The 3D workshop is drawn on a low-resolution pixel grid. Outlines, a 16-step ramp per color channel, and ordered dithering apply to each frame, including when you rotate the view. The toolbar uses hand-drawn 32 by 32 bitmaps. The parts bin renders matching 46 by 32 previews from the same models.

## Playing

- Drag a part out of the blue tray or tap it and then tap a destination. Use the controls under a selected part to change its angle or length. The original starting pieces are fixed during editing.
- Drag the gold handle left to see more columns, or up on a portrait phone for more rows. Double-click to reset. The tray remembers the desktop and phone sizes separately. Previews show relative sizes with a minimum for tiny parts.
- Press **X** to mirror an incline, belt or flipper. On a flipper the tip moves faster than the hinge. Try dropping the same ball near opposite ends to compare shots.
- In Free Build, press **H** and search for **tunable** to see all 27 adjustable devices and balls. Place one, select it and press **P**. Change mass, friction, gravity and rebound on a ball, adjust a motorized part or set a timer. Settings are saved with that copy of the part.
- Press **Run** or **Space** to release the machine. Stop returns the pieces to their starting positions. The light bulb offers a clue, placement guides and a working example.
- Open the flag to search puzzles by title or number. Select the hammer for free build, then select it again to open the parts bin. In portrait mode, choose Free build from the puzzle list and use the bulb to browse parts.
- The gold placement guides help align a part with a hint. A red outline warns of overlap. Watching a solution leaves your own machine and score intact.
- Progress and designs save in the current browser. The disk menu exports and imports a machine as a JSON file, including ropes, wires, drive belts and disconnected pairs. Older machine files still load.
- Sound starts after your first interaction. The disk menu has separate music and effects levels. The speaker mutes both. The soundtrack is an original 96-second instrumental loop. Machine sounds follow the action across the stereo field.

## Connecting parts

Nearby compatible parts connect automatically. For example, strike a switch to activate an outlet within 2.6 units of its center. A motor can drive a gear or pulley up to 4 units away. The moving stripes show power and drive direction.

To build a long-distance transmission, open free build and place a battery, an outlet, a motor and a gear more than four units apart. Select the battery and press **C**. Click the green marker on the outlet. Repeat from the outlet to the motor, then from the motor to the gear. Press **Run** to see current travel along the wires and the gear turn.

The plug tool also removes a connection when you click a red marker. Scissors detach every connection on the selected part. A cut stays disconnected until you reconnect it or undo the cut. To tie a rope, select an endpoint, press **T**, select any intervening pulleys, then select the other endpoint. At least one end must be able to move. A seesaw ties to the nearer end bolt.

| Control | Action |
| --- | --- |
| Q / R | Turn 15 degrees |
| X | Mirror horizontally |
| P | Tune the selected part in Free Build |
| Arrow keys | Nudge by a quarter unit |
| Delete | Return a part to the bin |
| Ctrl or Cmd + Z / Shift + Z | Undo / redo |
| H | Hint or free-build catalog |
| C / T | Connect a wire or drive belt / tie a rope in free build |
| D | Duplicate a free-build part without its links |
| Alt while placing | Bypass automatic surface snapping |
| Drag the background | Pan |
| Right drag or two-finger drag | Orbit |
| Scroll or pinch | Zoom |
| F or movie camera | Follow a moving part |
| 0 or target | Restore the whole machine |
| Esc | Cancel selection, stop, or open the menu |

## Local development

Use Node.js 24 and a WebGL 2 browser.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Vite builds a static site in `dist`. Each push to `main` runs the tests and publishes the build through GitHub Pages. Dependencies, fonts and artwork are bundled locally.

Three.js renders the models. Rapier advances the world at 120 fixed steps per simulated second. A level defines its starting pieces, inventory, objective and a tested solution. The tests simulate every puzzle both empty and solved, repeat in reverse placement order, reflect the entire machine left to right and check the motion constraint. They also exercise mesh animations, power transfer, rope tension, snapping and saved builds.

## Credits

The tutorial reference sheet supplied for this project credits David Morris (Gary Master), 2007. The Incredible Machine 3 is the inspiration for the workshop. No original game executable or soundtrack is bundled.

Third-party dependencies include Three.js, Rapier, Jersey 10 and Changa One. See the [third-party notices](public/third-party-notices.txt).

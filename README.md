# The Contraption Lab

[Play in the browser](https://abcdmku.github.io/the-contraption-lab/)

Build chain reactions from a side view. The pieces are 3D meshes, and the simulation constrains them to the same vertical plane so a ball always meets the rail you put in its path. Orbit for a closer look, or follow one part through a run.

The first nine puzzles adapt the tutorial scenes in the supplied reference images. The workshop models, toolbar sprites, sound effects and code were built for this project. Several mechanisms are simplified, including automatic wiring and motor connections. The game is a standalone project with its own physics and puzzle collection.

## Playing

- Drag a part out of the blue tray or tap it and then tap a destination. Use the controls under a selected part to change its angle or length. The original starting pieces are fixed during editing.
- Press **Run** or **Space** to release the machine. Stop returns the pieces to their starting positions. The light bulb offers a clue, placement guides and a working example.
- Open the flag for the puzzle list. Select the hammer for free build. All 61 parts are available there, including a spare bucket, rollers, motors, projectiles, lenses and fuses.
- In free build, select a part and choose the link tool. Select any intervening pulleys, then the second endpoint. Use Undo to remove the most recent link.
- Power flows automatically between nearby devices. Strike a switch to activate an outlet within 2.6 units of its center. Put the appliance within the same distance of the outlet. A motor can drive a gear or pulley up to 4 units away.
- Progress and designs save in the current browser. The disk menu also exports and imports a machine as a JSON file.

| Control | Action |
| --- | --- |
| Q / R | Turn 15 degrees |
| X | Flip by 180 degrees |
| Arrow keys | Nudge by a quarter unit |
| Delete | Return a part to the bin |
| Ctrl or Cmd + Z / Shift + Z | Undo / redo |
| H | Hint or free-build catalog |
| Drag the background | Pan |
| Right drag or two-finger drag | Orbit |
| Scroll or pinch | Zoom |
| F or movie camera | Follow a moving part |
| 0 or eye | Restore the whole machine |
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

Three.js renders the models. Rapier advances the world at 120 fixed steps per simulated second. A level defines its starting pieces, inventory, objective and a tested solution. The tests simulate every puzzle both empty and solved, repeat in reverse placement order, and check the motion constraint.

## Credits

The tutorial reference sheet supplied for this project credits David Morris (Gary Master), 2007. The Incredible Machine 3 is the inspiration for the workshop. No original game executable or soundtrack is bundled.

Third-party dependencies include Three.js, Rapier, Phosphor Icons, Jersey 10, Changa One and Lilita One. See the [third-party notices](public/third-party-notices.txt).

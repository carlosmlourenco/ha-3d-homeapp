# House file format

The file is JavaScript and starts with `window.HOUSE = {`. All positions are in metres. On the plan, `x` grows to the right and `y` grows downwards. The camera looks from the bottom right corner.

## Contents
- [General](#general)
- [Floors](#floors)
- [Rooms](#rooms)
- [Walls, windows and doors](#walls-windows-and-doors)
- [Items](#items)
- [Robot vacuum](#robot-vacuum)
- [Callouts](#callouts)
- [Building view](#building-view)
- [Detached house](#detached-house)
- [Cards and pages](#cards-and-pages)
- [Custom shapes](#custom-shapes)
- [TV mode](#tv-mode)

## General

| Field | Meaning |
|---|---|
| `name` | Title of the page |
| `lang` | Language tag for dates, such as `en-GB` or `pt-PT`. Texts exist in English and Portuguese |
| `text` | Replaces built-in texts, for other languages. The keys are in `TEXT` at the top of `engine.js` |
| `lat`, `lon` | Position for the sun. City level is enough |
| `bearing` | Compass direction of the plan's right side (+x), 0 to 360 |
| `outdoor`, `status` | Texts for the menu and header |
| `wallColor` | Default wall colour |
| `note` | Replaces the footer |
| `palette` | Colours of the TV mode: `a`, `b`, `c` or `d`. See [TV mode](#tv-mode) |
| `confirm` | Actions that ask first in TV mode. Default `['garage', 'off', 'clean']` |
| `slideshow` | Seconds on each page when the auto-rotate button of the TV mode is on. Default 15 |

Colours are always six-digit hex, such as `#d9d5cc`.

## Floors

A home on one level puts `rooms`, `walls`, `items`, `outside`, `covered`, `callouts`, `custom` and `robot` directly in `HOUSE`. With more levels, put them in `floors` instead, lowest first. The page gets one button per floor.

```js
floors: [
 {name:'Ground floor', rooms:{...}, walls:[...], items:[...], callouts:[...]},
 {name:'First floor',  rooms:{...}, walls:[...], items:[...]}
]
```

Room ids must be different on every floor. All floors share the same x and y, so a wall that continues upstairs has the same numbers. The limit of 24 rectangles is per floor.

## Rooms

`rooms` is an object. The key is the room id used elsewhere.

```js
living: {name:'Living room', rects:[[3.4,3.6,10,8]], floor:'wood', lamp:[6.6,5.8], blind:70, on:false}
```

| Field | Meaning |
|---|---|
| `rects` | One or more `[x0, y0, x1, y1]`. Use several for an L-shaped room. At most 24 per floor |
| `floor` | `wood`, `tile`, `granite`, `carpet`, `concrete`, or `[colour, material]` |
| `lamp` | `[x, y]` of the ceiling light. Without it the room cannot be switched on |
| `on` | Light on at the start |
| `blind` | 0 is closed, 100 is open. Leave it out if there is no blind |
| `daylight` | 0 to 1, for rooms without a blind. Default 0.3 |
| `label` | `[x, y]` for the name |
| `small` | Hides the name on phones |

`outside` lists floors outside the rooms, such as a balcony or landing: `{rect:[...], floor:'concrete'}`. `covered` lists rectangles under a roof but outside the rooms, `[x0, y0, x1, y1]`, such as a porch: they keep the high sun out.

## Walls, windows and doors

A wall runs along one axis: `{y:0, from:0, to:10}` is horizontal and `{x:0, from:0, to:8}` is vertical.

| Field | Meaning |
|---|---|
| `h` | `back` (2.7 m), `mid` (0.8), `low` (0.36), or a number. Use `back` at the top and left of the plan, `low` at the bottom and right |
| `thick` | Default 0.12 |
| `color` | Optional |
| `doors` | `{from, to}`. `frame:false` draws only the opening, or give a frame colour |
| `windows` | `{from, to, sill, head, room}`. `room` ties it to that room's blind. Also `curtain:true`, `frosted:true`, `frame` |

Sunlight enters through windows only, whatever height the walls are drawn at. Missing windows make a room dark, and an outer wall that is missing lets sun in.

## Items

`{type, x, y, w, d, face}`: `x, y` is the corner nearest the top left of the plan, `w` is the size along x and `d` the size along y, as measured on the plan. `face` is where its front looks: `s` (down, default), `n`, `e` (right) or `w`. Turning an item does not swap `w` and `d`: a 2.2 m sofa against the left wall is `{type:'sofa', x:.1, y:.8, w:.9, d:2.2, face:'e'}`.

| Type | Extra fields |
|---|---|
| `sofa` | `color`, `cushions` (list of colours), `chaise:'left'` or `'right'` |
| `armchair` | `color` |
| `bed` | `wood`, `color`, `blanket`, `pillow`. The head is at the back |
| `cot`, `nightstand` | `color`. A nightstand with `room` lights up with that room |
| `wardrobe`, `dresser`, `shelf` | `color`, `h`. Dresser: `tv:true`. Shelf: `empty:true`. Wardrobe: `plain:true` for painted, `top` |
| `tv` | `color` of the unit |
| `desk` | `color`, `legs`, `screen:false`, `chair:false` |
| `table` | `color`, `legs`, `round`, `plain`, `chairs`, `chairColor`, `bowl`. `sides:2` puts two chairs on every side |
| `coffeeTable` | `color`, `round:false` |
| `counter` | `color`, `top`, `plain`, `tall:true`, `hob:false`, `sink:false` |
| `fridge` | `color` |
| `toilet`, `bidet`, `bath`, `shower` | |
| `basin` | `color`, `mirror:false`, `room` for the mirror light |
| `plant` | `h`, `pot` |
| `floorLamp` | `room` to light up with that room |
| `rug` | `color`, `inner` |
| `art` | `z`, `h`, `color`, `frame` |
| `christmasTree` | Shown in December only |
| `lift`, `door` | Door: `color`, `frame` |
| `robot` | Dock of the vacuum. `color`, `dockHeight` |
| `stairs` | Climb from the front to the back, one step per 0.28 m of `d`. Draw only the first half or they hide the room behind. `down:true` on the floor above |
| `rail` | Glass railing. `h`, `color` |
| `fireplace` | `lit:false`, `h`, `color` |
| `treadmill`, `exerciseBike` | `color` |
| `car`, `bicycle` | `color`. `face` is where the front points |
| `lounger`, `barbecue` | `color`. Barbecue: `lit` |
| `pool` | `border`, `edge`, `color`, `steps:false`. Glows at night |
| `tree`, `shrub`, `stone` | `h`, `color`. Tree: `greens`, a list of three colours |
| `box`, `soft` | Anything else: `z`, `h`, `color`. `soft` has rounded edges |

## Robot vacuum

`robot: {dock:[x,y], cleaning:[x,y], color}`. Adds the clean button.

## Callouts

`{at:[x,y,z], title, sub, tone, lift, left}`. `lift` is the length of the line in pixels, negative to go down. `left:true` puts the text on the left. `tone` is `ok`, `warm` or `bad`. `title`, `sub` and `tone` may be functions of the state: `s => s.lights.kitchen ? 'Light on' : 'Light off'`. On phones they become a list.

## Building view

Optional. Positions along the front are in metres from its left edge, as seen from the street.

| Field | Meaning |
|---|---|
| `faces` | Compass direction the front looks at |
| `width`, `depth`, `floors` | Size |
| `myFloor` | 0 is the first row of windows above the ground level |
| `color`, `recess`, `trim` | Brick, balcony back wall, concrete |
| `facade` | `{type:'window' or 'balcony', from, to, room}`. `room` links the user's own floor to that room's light and blind |
| `door`, `garage` | Position of the door, and `[from, to]` of the garage |
| `cars` | `{at, color, suv}` |
| `callouts` | As above. `at` is `[along the front, depth, height]` |

## Detached house

`building: {type:'house', ...}` draws a house in its garden instead of a block of flats. It uses the same x and y as the plan. `z` is in metres from the ground floor, so a street below the house is negative. The camera sees the sides facing down (`s`) and right (`e`) on the plan. See `assets/house.example-detached.js`.

| Field | Meaning |
|---|---|
| `site` | `[x0, y0, x1, y1]` of the garden to show. Without it, a margin around the house |
| `color`, `trim`, `ground` | Walls, window frames, grass |
| `volumes` | `{rect, z:[from, to], color, material}`: solid blocks. Leave a gap for a porch or a covered balcony. `material:6` is brick |
| `roofs` | `{rect, z, overhang, color}` is flat. Add `rise` and `ridge:'x'` or `'y'` for a pitched one |
| `openings` | `{side:'s' or 'e', at, from, to, z:[bottom, top], room}`: a window on the wall standing at `at`. `room` links its light and blind. `type:'door'` or `'garage'`, `panes`, `color` |
| `pergolas` | `{rect, z, step, posts:'front'}` |
| `terrain` | See below |
| `drives` | `{rect, z:[start, end], along:'x' or 'y'}`: a ramp. One number for a level one. The ground follows it |
| `slabs` | `{rect, z}`: terrace, path, steps |
| `paving` | `{rect, color}`: colours the ground, for a street or pavement |
| `walls` | `{x or y, from, to, h}`: garden walls that follow the ground. `top` fixes the height instead. Leave a gap for the gate |
| `items` | Any furniture type. They stand on the ground unless they have a `z` |
| `lamps` | `[x, y]` of the lights that come on at night. Keep to three or four |
| `callouts`, `custom` | As elsewhere, with these heights |

### Ground heights

`terrain: {points:[[x, y, z], ...], flats:[{rect, z, blend}]}`. `points` are spot heights and the ground is smooth between them. `flats` are level areas, such as the platform the house stands on, and `blend` is how many metres they take to meet the ground around them. For a level garden leave `terrain` out.

Plans often give heights above sea level. Take the height of the ground floor away from each: with the floor at 20.00, a gate at 18.70 is -1.30.

## Cards and pages

`cards: [{title, value, unit, note, warn}]` under the house. `pages: [{icon, title, sub, ...}]` in the menu. A page shows whichever of these it has, in this order:

| Field | Shows |
|---|---|
| `cards` | Same format as above |
| `ac` | `[{name, now, set, on, mode}]`: air conditioning with minus, plus and on/off. Names must be unique. `mode` is optional, `'heat'`, `'cool'` or `'auto'`, and gives the card its colour and symbol on a TV; without it, the two temperatures decide |
| `columns` | `{title, items:[[label, number]], color}`: columns, for example per day |
| `bars` | `{title, unit, items:[[label, number]], color}`: horizontal bars |
| `rows` | `[[label, value, class]]`: a plain list |

 Icons: `home`, `bulb`, `temp`, `car`, `bolt`, `garage`, `blind`, `robot`, `info`. The class `g` is green and `w` is orange.

## Custom shapes

`custom: (m, s) => { ... }` draws anything the list lacks, in metres:
`m.box(x0, y0, z0, x1, y1, z1, color)`, `m.soft(...)` with rounded edges, and `m.cyl(x, y, radius, z0, z1, color)`. `s` is the state.

## TV mode

Add `?tv=1` to the page's address for a layout made for a television and a remote control. Without it the page does not change.

- The arrows move between buttons and OK presses them. The picture of the house does not react.
- `confirm` lists the actions that ask first: `garage`, `off`, `clean`, `blinds`. The question opens on Cancel.
- The house is drawn at a lower quality, because TVs have slow graphics chips. The numbers are in `DRAW`, near the top of `engine.js`.
- The layout fills the whole screen, whatever its shape. If a TV cuts the edges, raise the `padding` of `#app` at the top of `tv.css`.
- A question closes by itself after 30 seconds, or as soon as its button changes.
- On a computer, the arrow keys, Enter and Escape do the same as the remote.

### Colours

All TV colours are in `assets/palette.css`, with a note beside each one. Choose a palette with `palette: 'b'` in the house file, or try one with `?tv=1&palette=b`. To change a colour, edit its line and build the page again.

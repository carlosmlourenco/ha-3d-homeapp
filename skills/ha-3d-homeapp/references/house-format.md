# House file format

The file is JavaScript and starts with `window.HOUSE = {`. All positions are in metres. On the plan, `x` grows to the right and `y` grows downwards. The camera looks from the bottom right corner.

## Contents
- [General](#general)
- [Rooms](#rooms)
- [Walls, windows and doors](#walls-windows-and-doors)
- [Items](#items)
- [Robot vacuum](#robot-vacuum)
- [Callouts](#callouts)
- [Building view](#building-view)
- [Cards and pages](#cards-and-pages)
- [Custom shapes](#custom-shapes)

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

Colours are always six-digit hex, such as `#d9d5cc`.

## Rooms

`rooms` is an object. The key is the room id used elsewhere.

```js
living: {name:'Living room', rects:[[3.4,3.6,10,8]], floor:'wood', lamp:[6.6,5.8], blind:70, on:false}
```

| Field | Meaning |
|---|---|
| `rects` | One or more `[x0, y0, x1, y1]`. Use several for an L-shaped room. At most 24 in the whole house |
| `floor` | `wood`, `tile`, `granite`, `carpet`, `concrete`, or `[colour, material]` |
| `lamp` | `[x, y]` of the ceiling light. Without it the room cannot be switched on |
| `on` | Light on at the start |
| `blind` | 0 is closed, 100 is open. Leave it out if there is no blind |
| `daylight` | 0 to 1, for rooms without a blind. Default 0.3 |
| `label` | `[x, y]` for the name |
| `small` | Hides the name on phones |

`outside` lists floors outside the rooms, such as a balcony or landing: `{rect:[...], floor:'concrete'}`.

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
| `table` | `color`, `legs`, `round`, `plain`, `chairs`, `chairColor`, `bowl` |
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
| `box`, `soft` | Anything else: `z`, `h`, `color`. `soft` has rounded edges |

## Robot vacuum

`robot: {dock:[x,y], cleaning:[x,y], color}`. Adds the clean button.

## Callouts

`{at:[x,y,z], title, sub, tone, lift, left}`. `lift` is the length of the line in pixels, negative to go down. `left:true` puts the text on the left. `tone` is `ok` or `warm`. `title`, `sub` and `tone` may be functions of the state: `s => s.lights.kitchen ? 'Light on' : 'Light off'`. On phones they become a list.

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

## Cards and pages

`cards: [{title, value, unit, note, warn}]` under the house. `pages: [{icon, title, sub, ...}]` in the menu. A page shows whichever of these it has, in this order:

| Field | Shows |
|---|---|
| `cards` | Same format as above |
| `ac` | `[{name, now, set, on}]`: air conditioning with minus, plus and on/off. Names must be unique |
| `columns` | `{title, items:[[label, number]], color}`: columns, for example per day |
| `bars` | `{title, unit, items:[[label, number]], color}`: horizontal bars |
| `rows` | `[[label, value, class]]`: a plain list |

 Icons: `home`, `bulb`, `temp`, `car`, `bolt`, `garage`, `blind`, `robot`, `info`. The class `g` is green and `w` is orange.

## Custom shapes

`custom: (m, s) => { ... }` draws anything the list lacks, in metres:
`m.box(x0, y0, z0, x1, y1, z1, color)`, `m.soft(...)` with rounded edges, and `m.cyl(x, y, radius, z0, z1, color)`. `s` is the state.

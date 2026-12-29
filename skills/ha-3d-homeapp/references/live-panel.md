# Live panel

One engine for every home, one private house file per home.

1. `python3 scripts/build_live.py OUTPUT` makes the panel folder. It holds nothing about the home. Copy it to `/config/www/` in Home Assistant.
2. The house file is a normal house file plus `live`. Store it in Home Assistant's frontend system data, key `home3d-house`, as `{code: "..."}`. The panel reads it after the login. Never put it in `/config/www/`: that folder is open to anyone.
3. Open `/local/FOLDER/index.html`, or add `?tv=1` for a TV.

`live` fields: `lights` (room to list of entities, the first one is switched on), `allLights`, `groups` (group to the lights inside it), `blinds` (room to cover), `ac` (`name`, `entity`, `modes`, `fixed` for a system without a set temperature), `garage` (`sensor`, `command`), `vacuum`, `weather`, `history` (doors with a last-opened time), `extra` (function, for what else changes the drawing) and `entities` (everything else the page shows).

Texts in the house file may be functions that use `HA.st(id)`, `HA.at(id, attribute)`, `HA.num(id, unit, decimals)`, `HA.val(id)` and `HA.opened(id)`.

Pages also take `groups` (facts with a picture), `cameras`, `garage: true`, `rowsTitle` and `barsFirst`. `scene` on a floor or building replaces the drawing with the home's own. `look: 'soft'` gives round corners and plain letters. `people` shows who is home.

Commands: the page changes only when Home Assistant confirms. The garage asks first, and sends nothing if its sensor has no data or changed meanwhile.

Tests: `node tests/live.test.cjs`, against a pretend Home Assistant.

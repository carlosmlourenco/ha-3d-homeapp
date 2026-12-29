# ha-3d-homeapp

Your own home in 3D, for your Home Assistant dashboard. Give Claude a floor plan (a robot vacuum map is enough, an architect's PDF is better) and a few photos. You get a page in the style of the Tesla and Starlink apps, where the house reacts to:

- the real position of the sun, day and night;
- sun, clouds and rain;
- blinds, open or closed;
- lights, room by room, also seen from the street.

**[Try the live demo](https://ha-3d-homeapp.cmflourenco.workers.dev/example-home)**

[![Example home, inside](mockups/example-inside.png)](https://ha-3d-homeapp.cmflourenco.workers.dev/example-home)

![Example home, building at night in the rain](mockups/example-building.png)

### Houses

Several floors, a garden with its real slopes, a drive, a pool and a pitched or flat roof. This house is invented too: download [example-house.html](mockups/example-house.html) and open it in a browser.

![Example house, outside](mockups/example-house-outside.png)

![Example house, ground floor](mockups/example-house-ground.png)

![Example house, first floor](mockups/example-house-first.png)

### Rooms

![Rooms, with lights and blinds](mockups/example-rooms.png)

### Climate

![Climate, with air conditioning controls](mockups/example-climate.png)

### Energy

![Energy, by day and by use](mockups/example-energy.png)

### On a TV

Add `?tv=1` to the address for a layout made for a TV remote, in one of three [palettes](skills/ha-3d-homeapp/assets/palette.css). There is a small [Android TV app](android-tv) that opens it.

![TV mode](mockups/example-tv.png)

This is an invented flat. Try it in the [live demo](https://ha-3d-homeapp.cmflourenco.workers.dev/example-home), or download [example-home.html](mockups/example-home.html) and open it in a browser. All mockups are in the [mockups](mockups) folder.

## What it is today

A mockup: one HTML file, with no libraries and no internet connection. The buttons change the page only. It is not connected to Home Assistant yet. The page has a hook for real data, described in the skill.

To prepare the connection, see [Connecting to Home Assistant](skills/ha-3d-homeapp/references/connect-home-assistant.md): MCP for Claude, tokens, and the two places where the panel can live.

It needs a browser with WebGL2.

## Install

In Claude Code:

```
/plugin marketplace add carlosmlourenco/ha-3d-homeapp
/plugin install ha-3d-homeapp@ha-3d-homeapp
```

Or copy the folder `skills/ha-3d-homeapp` to `~/.claude/skills/`.

## Use

Say something like:

> Make a 3D panel of my home for Home Assistant. Here is my vacuum map and some photos.

Claude asks for what is missing, shows a first version and corrects it with you.

## Without Claude

Copy `skills/ha-3d-homeapp/assets/house.example.js` for a flat, or `house.example-detached.js` for a house, describe your home using the [house format](skills/ha-3d-homeapp/references/house-format.md), then run:

```
python3 skills/ha-3d-homeapp/scripts/build.py my-house.js my-home.html
```

## Privacy

Your house file and page show the layout of your home. Do not publish them, and do not attach them to issues here. This repository ignores files that start with `my-house` or `my-home`.

## License

MIT

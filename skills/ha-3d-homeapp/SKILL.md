---
name: ha-3d-homeapp
description: Build a 3D dashboard mockup of someone's own home, a flat or a house with several floors and a garden, for Home Assistant, in the style of the Tesla and Starlink apps, from a floor plan, architect's PDF or robot vacuum map plus a few photos. The house reacts to the real sun position, day and night, rain, blinds and lights. Use this skill whenever the user wants a 3D floor plan, a "dollhouse" view, a Tesla-style home panel, an isometric house, or a more visual Home Assistant dashboard, even if they only say "make my dashboard look like my house".
---

# 3D home panel

You turn a plan and photos into one HTML page showing the user's home in 3D. The renderer is already written. Your work is to describe the home in a house file, check it against the photos, and correct it with the user.

The result is a mockup: its buttons change the page and nothing else. Say so to the user. See "Connecting real data" for the next step.

## Files

- `assets/engine.js`: renderer and page. Leave it alone unless the house format cannot express something.
- `assets/palette.css`: every colour of the TV mode. `assets/tv.css` and `assets/tv.js`: its layout and remote control.
- `assets/house.example.js`: a complete invented flat. Copy it as a starting point.
- `assets/house.example-detached.js`: an invented house with two floors, garden, pool and a sloping drive. Start here for a house.
- `references/house-format.md`: every field and furniture type. Read it before writing a house file.
- `scripts/build.py`: joins everything into one page. `python3 scripts/build.py my-house.js panel.html`
- `scripts/plan_grid.py`: draws a grid in metres over an architect's PDF, to read positions from.
- `scripts/sun.py`: where the sun was at a given place and time, used to find the bearing.

## Steps

### 1. Collect
Ask for these together, and start with whatever arrives:
- A plan. A robot vacuum map is enough; an architect's PDF is better. Ask for one known measure (a door is about 0.8 m) to set the scale.
- One or two photos per room, taken from the doorway, and one of the street side if they want the building view.
- City, floor number, and which rooms have lights, blinds and heating.

If Home Assistant tools are connected, read the areas, lights and covers instead of asking. Only read; a mockup needs no changes there.

### 2. First version from the plan
Write the house file with rooms, walls, windows and basic furniture, build it and show it. A rough version early gets better corrections than questions do.

Choose the plan's rotation first. The camera looks from the bottom right corner of the plan, so walls at the top and left are drawn tall (`back`), inner walls at `mid`, and walls at the bottom and right `low`. Rotate the plan so that the main rooms are not hidden.

#### From an architect's PDF
1. Look at the whole page first. One sheet often holds several floors, and they may be drawn side by side or one above the other. Count them and tell the user what you found.
2. Read the scale, then run `scripts/plan_grid.py` without `--origin` to find the outer corner of the house on the paper. Run it again with `--origin` and `--area` for each part, and read the numbers off the grid. Check two written dimensions against it.
3. Find the same corner on every floor and use it as the origin of each, so that the floors line up.
4. Use the names and areas written on the plan. Heights of windows and roofs are rarely on it: say which ones you assumed.
5. Look for spot heights, ramps and steps. A house is seldom on level ground, and the user will notice.
6. Look for a north arrow. If there is none, ask; do not guess from the garden.

#### Houses
Describe each level in `floors` and the outside in `building` with `type:'house'`. Do the inside first. Then add volumes, roofs, openings, ground heights, drive and garden, in that order, and look at the page after each.

### 3. Match the photos
For each photo, work out where the camera stood and which way it looked before placing anything. Doors and windows seen in the photo settle it. A window seen through a doorway belongs to the room behind the door, which is an easy mistake. When a photo and the plan disagree, ask.

### 4. Find the bearing
Sunlight only looks right if `bearing` is right. A phone compass indoors can be wrong by 10 degrees or more because of metal nearby, so prefer the sun:
1. Ask for a photo with the sun visible through a window, with the time it was taken.
2. Run `python3 scripts/sun.py LAT LON 2026-03-14T09:30+00:00` to get the sun's azimuth. Mind the UTC offset.
3. Estimate how far the sun is from straight out of the window. If it is N degrees to the left, the window faces azimuth + N. To the right, azimuth - N.
4. Convert to `bearing`, which is the compass direction of the plan's right side.

A second photo from another time is a good check. Tell the user the margin of error.

### 5. Check before showing
Open the page in a browser and look at screenshots of:
- morning sun, evening, and night in the rain with some lights on;
- blinds open and closed;
- every floor, and the building or outside view, if there is one;
- a phone width of 375 px.

Read the console: an unknown furniture type is reported there. In a console you can set any state, for example `HOME3D.set({hour: 21, weather: 'rain', view: 'bld'})`.

Compare with the photos again, then list for the user what you invented or guessed.

## Privacy

The page and the house file describe a real home: layout, entrance, and when lights are on. Keep them on the user's machine. Use city level coordinates. Before the user shares anything, remind them that the house file, the page, photos and screenshots all count. Files in Home Assistant's `www` folder are served at `/local/` without login, so do not suggest that folder for a home reachable from the internet.

## Connecting real data

This is not included. The page exposes `HOME3D.set({...})`, which accepts new lights, blinds and weather, so a connection only has to call it when states change. Read `references/connect-home-assistant.md` first. It covers MCP, tokens and the two places where the panel can live: a dashboard inside Home Assistant or a separate page that uses the Home Assistant login. Explain both and let the user choose. Never write an access token into the page. Agree on the approach with the user before building it, and ask before any button controls a real device, especially doors and garages.

# KHARDUNG — Leh–Ladakh 3D Motorcycle Expedition Simulator

A realistic 3D browser motorcycle expedition game built with **Three.js**, procedural PBR textures, and a **Web Audio API** sound synthesizer.

## Play Live
- Deployed via **GitHub Pages**: https://nandyrinku2000-max.github.io/khardung-ladakh-bike/

## Features
- **6 Articulated 3D Motorcycle Classes:** Roadster 350, Indus Bobber 42, Meteor 650 (Cruiser), Zanskar 450 ADV, Spiti Scrambler 400, Tanglang GT 650 (Sport / Café)
- **9 Authentic Leh–Ladakh Zones & Road Conditions:** Atal Tunnel & Sissu, Pagal Nala (Mud & Slush + Glacial Water Crossings + Landslide Zone), Baralacha La (Snow & Black Ice), Gata Loops (21 Hairpins), More Plains (High Desert Sand), Tanglang La (Loose Gravel), Leh Valley (Night Highway), Khardung La (5,359m), and Pangong Tso (Turquoise Lake)
- **8 Dynamic Weather & Time Modes:** Expedition Auto, Clear Sun, Golden Hour, Mountain Fog, Heavy Rain (thunder & visor droplets), Snow Blizzard, Hailstorm, Dust Storm, and Starry Night
- **Procedural Web Audio:** Per-bike crank-angle exhaust pulses, decel pops, echoing dual-tone horn, electric starter, surface tire/splash audio, mountain wind, rain/hail/thunder, and Tibetan singing bowl pass chimes
- **3 Camera Modes:** Chase, Helmet / Cockpit POV, and Scenic

## Controls
- `W` / `↑` — Throttle
- `S` / `↓` / `Space` — Brake
- `A` / `D` — Steer
- `E` / `Q` (`Shift`) — Manual Gear Up / Down
- `C` — Switch Camera
- `H` — Echoing Horn
- `L` — Toggle Headlight
- `R` — Refuel & Chai at Maggi Dhaba
- `M` — Mute Sound

## Local Development
```bash
npm install
node build.js
```
The self-contained bundle outputs to `dist/index.html` (and is copied to `docs/index.html` for GitHub Pages).

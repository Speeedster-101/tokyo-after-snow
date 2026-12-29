# TOKYO AFTER SNOW

A playable browser-based winter driving prototype built with Three.js and Rapier 3D.

## Run locally

1. Install Node.js 20 or newer.
2. Clone this repository and open its folder in a terminal.
3. Run:

   ```bash
   npm install
   npm run dev
   ```

4. Open the local URL printed by Vite (usually `http://localhost:5173`).

For a production build:

```bash
npm run build
npm run preview
```

## Controls

- W: throttle
- S: brake / reverse
- A / D: steering
- Space: handbrake
- C: cycle chase, cockpit and hood cameras
- R: reset vehicle
- Esc: pause / resume

## Included prototype systems

- Two selectable procedural coupe models with distinct dimensions, engine output and handling values.
- Rapier rigid-body chassis physics, throttle, braking, reverse, steering, lateral tyre force, handbrake and weather-dependent grip.
- Procedural Tokyo-inspired street grid, building blocks, windows, signs, elevated road, lamps, sidewalks and road markings.
- Snow and rain particle fields, fog, wet/dry road material changes and four time-of-day lighting presets.
- Low / medium / high rendering presets.
- Functional garage, vehicle selection, game-mode selection, weather, time and quality menus.

## Honest prototype scope

This is a first playable prototype, not a finished AAA simulator. The E36 and 350Z are procedural visual interpretations, not licensed manufacturer CAD models or scanned assets. The cockpit is represented by basic interior geometry. The physics are a lightweight arcade/sim hybrid: the chassis uses Rapier, while tyre forces, steering and drivetrain response are approximated in JavaScript. Wheel meshes rotate and front wheels steer, but this version does not yet implement full suspension raycasts, a detailed gearbox/differential, deformable snow, traffic, pedestrians, tunnels, or production-grade collision meshes.

## Replacing the procedural cars

The vehicle builder is `makeCar()` in `src/main.js`. Replace its generated root with a GLB loaded via `GLTFLoader` while preserving the root origin at the chassis centre and the same wheel pivot conventions. Use assets you have permission to use. Keep model scale in metres and forward direction along local negative Z.

## Notes

- The project requires internet access on first install for npm packages. The optional Google Fonts import also requires internet; system fallbacks are provided.
- A desktop browser with WebGL 2 support is recommended. Lower graphics quality if frame rate is low.
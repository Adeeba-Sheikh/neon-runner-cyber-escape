# NEON RUNNER — Cyber Escape

A browser-based 3D cyberpunk endless runner built with **Three.js**, **Vite**, and the **Web Audio API**.

## Features

- **3D Animated Runner**: Loads `female-runner-animated.glb` (65-joint Mixamo rig) with smoothly blended procedural **Idle**, **Sprint**, **Jump**, **Slide**, and **Crash** animations plus lane-switch banking.
- **3-Lane Endless Gameplay**: Responsive left/right lane switching, jump, slide (including mid-air fast-fall into slide), escalating speed/difficulty, smart multi-lane obstacle waves, coin combos, distance counter, and `localStorage` best-score tracking.
- **Power-Ups**:
  - **Shield**: Energy dome that absorbs one obstacle collision with a shatter burst.
  - **Magnet**: Magnetic aura ring that pulls nearby coins toward the player.
  - **Speed Boost**: Thruster aura, FOV kick, speed lines, and bonus score multiplier.
- **Cyberpunk City Environment**: Three-lane neon highway, scrolling overhead gantries, pooled animated skyscrapers, horizon glow, atmospheric fog, and particle bursts.
- **Procedural Audio**: Built-in Web Audio API synthesizer for footsteps, lane switches, jumps, slides, combo-pitched coin pickups, power-ups, collisions, and a dynamic synthwave soundtrack with mute toggle (`M` or HUD button).
- **Polished UI**: Main menu, live HUD (`SCORE`, `DIST`, `COINS`, `BEST`, stackable power-up timers), Pause overlay, and Game Over summary screen.

## Project Structure

```text
neon-runner-cyber-escape/
├── .gitignore
├── README.md
└── neon-runner/                 # Vite + Three.js application root
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── public/
    │   └── models/
    │       └── female-runner-animated.glb
    └── src/
        ├── audio.js
        ├── characterAnimator.js
        ├── environment.js
        ├── main.js
        ├── pickupsAndObstacles.js
        └── style.css
```

## Controls

- **A / Left Arrow**: Move left
- **D / Right Arrow**: Move right
- **W / Up Arrow / Space**: Jump
- **S / Down Arrow**: Slide (or fast-fall into slide mid-air)
- **Esc**: Pause / Resume
- **M**: Mute / Unmute audio
- **Touch**: Swipe left, right, up, or down

## Local Development

```bash
cd neon-runner
npm install
npm run dev
```

## Production Build

```bash
cd neon-runner
npm run build
npm run preview
```

The production bundle is generated in `neon-runner/dist`.

## Deploying on Vercel

1. Import this GitHub repository into Vercel.
2. Set **Root Directory** to `neon-runner`.
3. Keep the auto-detected Vite settings:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

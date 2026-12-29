# Flood Escape

A 2D vertical survival platformer built with pure **HTML**, **CSS**, and **JavaScript** on a responsive HTML5 `<canvas>`.

## Project Structure

```text
flood escape/
├── index.html          # Main page, canvas element, and UI overlays
├── css/
│   └── style.css       # Dark theme, responsive layout, HUD, and touch controls
└── js/
    ├── config.js       # Game constants, physics tuning, and color palette
    ├── audio.js        # Lightweight Web Audio sound effects manager
    ├── particles.js    # Dust, orb sparkle, crumble, and splash particles
    ├── level.js        # Procedural sector generator (platforms, orbs, exit)
    ├── player.js       # Movement, coyote time, jump buffer, wall-jump physics
    ├── water.js        # Rising floodwater simulation with animated waves
    ├── renderer.js     # Responsive HiDPI canvas renderer
    └── main.js         # Game loop, state machine, input handling, and HUD
```

## How to Play

Open `index.html` directly in any modern browser.

- **Move:** `A` / `D` or `Left` / `Right` Arrow
- **Jump / Wall-Jump:** `W`, `Space`, or `Up` Arrow
- **Restart:** `R`
- **Pause:** `P` or `Esc`
- **Touch Devices:** On-screen left, right, and jump buttons appear automatically.

Climb platforms, collect glowing orbs for bonus points, avoid crumbling ledges, and reach the **EXIT** hatch before the rising flood catches you!

# Flood Escape

A 2D vertical survival platformer built with pure **HTML**, **CSS**, and **JavaScript** on a responsive HTML5 `<canvas>`.

## Architecture

The JavaScript codebase is cleanly separated into configuration, I/O services, game logic, rendering, and bootstrap wiring (using classic `<script>` modules so it runs directly from `index.html` or any static server with zero CORS or build setup):

```text
flood escape/
├── index.html          # Main page, canvas element, overlays, and script load order
├── css/
│   └── style.css       # Dark theme, responsive layout, HUD, and touch controls
└── js/
    ├── config.js       # Configuration: physics, scoring, water, storage keys, colors
    ├── audio.js        # Service: Web Audio sound effects & mute toggle
    ├── input.js        # Service: keyboard & touch input state manager
    ├── ui.js           # Service: DOM overlay transitions, HUD, button bindings
    ├── particles.js    # Game logic: particle simulation (no canvas calls)
    ├── level.js        # Game logic: procedural sector generator
    ├── player.js       # Game logic: movement, coyote time, jump buffer, wall-jump
    ├── water.js        # Game logic: rising floodwater simulation & wave math
    ├── game.js         # Game logic: state machine, scoring, collisions, camera
    ├── loop.js         # Engine: single-instance requestAnimationFrame loop with delta-time
    ├── renderer.js     # Rendering: pure HTML5 Canvas 2D renderer (HiDPI-aware)
    └── main.js         # Bootstrap: connects all modules and starts the game loop
```

## How to Play

Open `index.html` directly in any modern browser.

- **Move:** `A` / `D` or `Left` / `Right` Arrow
- **Jump / Wall-Jump:** `W`, `Space`, or `Up` Arrow
- **Restart:** `R`
- **Pause:** `P` or `Esc`
- **Touch Devices:** On-screen left, right, and jump buttons appear automatically.

Climb platforms, collect glowing orbs for bonus points, avoid crumbling ledges, and reach the **EXIT** hatch before the rising flood catches you!

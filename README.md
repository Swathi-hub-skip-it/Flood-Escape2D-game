# Flood Escape

Flood Escape is a single-screen, 2D vertical survival platformer built with HTML, CSS, JavaScript, and the Canvas 2D API. Climb through a failing building, avoid moving hazards, and reach the roof before the flood catches you.

## Run the game

Open `index.html` in a current desktop or mobile browser. No build step, package installation, server, or external asset is required. The game uses classic scripts and generates its sound effects with the Web Audio API.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | `A` / `D` or Left / Right Arrow | Left and right buttons |
| Jump | `W`, `Space`, or Up Arrow | Jump button |
| Wall jump | Jump while touching a shaft wall | Jump while touching a shaft wall |
| Pause / resume | `P` or `Esc` | Pause button |
| Restart the run | `R` | Restart button on pause / result screens |

Jump buffering and a short coyote-time window make ledge jumps more forgiving. Sound effects can be muted with the SFX button.

## Campaign

- **Sector 1 — Lower Shaft:** Learn the climb, use the moving debris lane as a timing challenge, and reach the upper exit.
- **Sector 2 — Flood Core:** Cross narrow and moving platforms, avoid three moving hazards, activate both escape targets (A and B), then reach the core exit. The exit remains locked until both targets are active.

The flood rises faster in Sector 2. Orbs add score, climbing height contributes to the score, and completing a sector awards an exit bonus. The score and survival timer carry between sectors; restarting or starting a new run resets run statistics. Best score is saved locally when browser storage is available.

## Screens and HUD

The main menu starts a run. Pause and result screens support resume, restart, replay, and return to menu actions. The HUD shows sector, current and best score, survival time, flood height, climb progress, and target status when applicable. Victory and defeat screens show the run result and survival time.

## Architecture

```text
index.html          Canvas, HUD, overlays, and script order
css/style.css       Responsive menu, HUD, touch controls, and screen styling
js/config.js        Physics, level layouts, scoring, colors, and water tuning
js/audio.js         Small synthesized Web Audio effects
js/input.js         Keyboard and pointer/touch controls
js/ui.js            DOM screen and HUD updates
js/particles.js     Bounded particle simulation
js/level.js         Level entity and building-layout generation
js/player.js        Movement, collision, buffered/coyote jumps, and wall jumps
js/water.js         Rising water, waves, and bubbles
js/game.js          Game state, scoring, hazards, and level transitions
js/loop.js          Single requestAnimationFrame loop with clamped delta time
js/renderer.js      HiDPI-aware Canvas 2D rendering
js/main.js          Bootstrap and module wiring
```

## Verification checklist

There is no package-based test runner. For a browser smoke test:

1. Start a run and confirm the HUD timer, flood, and climb progress update.
2. Climb Sector 1 and verify the exit screen advances to Sector 2.
3. In Sector 2, activate A and B separately; verify the exit unlocks only after both.
4. Reach the core exit and confirm the final victory screen and survival time.
5. Pause and resume; confirm the flood and moving hazards stay frozen while paused.
6. Restart with `R` and with the on-screen restart button; confirm the run timer and score reset.
7. Let the flood or a moving hazard catch the player; confirm the defeat screen and result stats.

## Performance and compatibility

The game uses no external images or audio files. Canvas backing resolution is capped at 2× device pixel ratio, water bubbles and rain are fixed-count, and transient particles are capped and compacted in place. Animations are small Canvas/CSS effects; reduced-motion preferences disable CSS animation and transition effects. A browser with Canvas 2D and Web Audio support is recommended; the game remains playable when audio is unavailable.

# Rocket Run

Tiny rocket. Big chaos.

Collect glowing neon-green cubes for points while dodging rubber ducks, giant bananas, toy hammers, and a rogue soccer ball. The longer you stay alive, the faster and more absurd it gets.

## How to play

- **Goal**: Survive as long as you can and chase a high score.
- **Collect**: Fly through the **neon-green cubes** to gain points and a little boost.
- **Dodge**: Avoid the **rubber ducks**, **bananas**, **toy hammers**, and **soccer ball** obstacles.
- **Speed-up**: Game speed and spawn rates gradually increase, turning the playfield into controlled chaos.

### Controls

- **Move**: `WASD` or **Arrow keys**
- **Start / Restart**: `Space`

## Running the game

This is a pure HTML5 canvas game — no build step required.

### Easiest: open directly

1. Open the `index.html` file in a modern browser (Chrome, Edge, Safari, or Firefox).
2. You should see the title card and the rocket idling in space.
3. Press `Space` to launch.

### Optional: run a local server (Node.js)

If you prefer a local HTTP server:

```bash
npm install
npm run start
```

Then open the printed local URL (usually `http://localhost:3000` or `http://localhost:5000`) in your browser.

## Structure

- **`index.html`**: Page shell, HUD, and layout.
- **`game.js`**: All game logic (input, physics, spawning, collision, rendering).
- **`package.json`**: Optional helper scripts and dev dependency (`serve`) for static hosting.


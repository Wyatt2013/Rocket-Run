(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const hudScore = document.getElementById("score");
  const hudSpeed = document.getElementById("speed");
  const panelState = document.getElementById("panel-state");
  const panelMessage = document.getElementById("panel-message");
  const hintKey = document.getElementById("hint-key");
  const difficultyLabel = document.getElementById("difficulty");

  // --- Layout & resize ---
  function resizeCanvas() {
    const root = document.getElementById("game-root");
    const rect = root.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  // --- Input ---
  const keys = new Set();
  
  function handleStart() {
    console.log("handleStart called, gameState:", gameState);
    if (gameState !== "playing") {
      console.log("Starting game...");
      startGame();
    }
  }

  // Set up event listeners after DOM is ready
  function setupInput() {
    document.addEventListener("keydown", (e) => {
      // Start / restart with Space
      if (e.key === " " || e.key === "Spacebar" || e.code === "Space") {
        e.preventDefault();
        e.stopPropagation();
        console.log("Space pressed!");
        handleStart();
        return;
      }

      // Pause / resume with P
      if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        if (gameState === "playing") {
          gameState = "paused";
          if (panelState) panelState.textContent = "Paused";
        } else if (gameState === "paused") {
          gameState = "playing";
          if (panelState) panelState.textContent = "Running";
        }
        return;
      }

      // Prevent default for movement keys
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d", "W", "A", "S", "D"].includes(e.key)) {
        e.preventDefault();
      }
      keys.add(e.key);
    });

    document.addEventListener("keyup", (e) => {
      keys.delete(e.key);
    });

    // Click to start as fallback
    canvas.addEventListener("click", (e) => {
      console.log("Canvas clicked!");
      handleStart();
    });
    
    const gameRoot = document.getElementById("game-root");
    if (gameRoot) {
      gameRoot.addEventListener("click", (e) => {
        console.log("Game root clicked!");
        handleStart();
      });
      gameRoot.style.cursor = "pointer";
    }
  }

  // Set up input handlers
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupInput);
  } else {
    setupInput();
  }

  // --- Game state ---
  let gameState = "menu"; // 'menu' | 'playing' | 'paused' | 'gameover'
  let lastTime = 0;
  let rocket;
  let stars = [];
  let cubes = [];
  let obstacles = [];
  let score = 0;
  let speedFactor = 1;
  let elapsed = 0;
  let spawnCubeTimer = 0;
  let spawnObstacleTimer = 0;

  const WORLD_MARGIN = 32;

  function resetWorld() {
    const root = document.getElementById("game-root");
    const rect = root.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    rocket = {
      x: width * 0.22,
      y: height * 0.5,
      w: 32,
      h: 20,
      vx: 0,
      vy: 0,
      maxSpeed: 420,
      accel: 1800,
      drag: 0.9,
    };

    stars = [];
    const starCount = Math.floor((width * height) / 9000);
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        speed: 40 + Math.random() * 140,
        size: Math.random() * 1.6 + 0.4,
        twinkle: Math.random() * Math.PI * 2,
      });
    }

    cubes = [];
    obstacles = [];
    score = 0;
    speedFactor = 1;
    elapsed = 0;
    spawnCubeTimer = 0;
    spawnObstacleTimer = 0;
  }

  function startGame() {
    console.log("startGame called, current state:", gameState);
    resetWorld();
    gameState = "playing";
    console.log("Game state set to:", gameState);
    if (panelState) {
      panelState.textContent = "Running";
    }
    if (panelMessage) {
      panelMessage.innerHTML =
        'Collect cubes, dodge chaos.<br /><span style="opacity:0.8;">The tempo will keep rising.</span>';
    }
    if (hintKey) {
      hintKey.textContent = "Stay sharp";
    }
  }

  function endGame() {
    gameState = "gameover";
    if (panelState) {
      panelState.textContent = "Crashed";
    }
    if (panelMessage) {
      panelMessage.innerHTML = `Final score: <strong>${Math.floor(
        score
      )}</strong><br /><span style="opacity:0.8;">Press Space to try again.</span>`;
    }
    if (hintKey) {
      hintKey.textContent = "Space";
    }
  }

  // --- Entity helpers ---
  function spawnCube() {
    const root = document.getElementById("game-root");
    const rect = root.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const size = 18 + Math.random() * 8;
    const y = WORLD_MARGIN + Math.random() * (height - WORLD_MARGIN * 2);
    cubes.push({
      x: width + size + 10,
      y,
      size,
      vx: -(180 + Math.random() * 80) * speedFactor,
      wobblePhase: Math.random() * Math.PI * 2,
    });
  }

  const OBSTACLE_TYPES = [
    { id: "teddy", color: "#d7a87b", label: "🧸" },
    { id: "banana", color: "#ffe88a", label: "🍌" },
    { id: "hammer", color: "#ff9fb0", label: "🔨" },
    { id: "ball", color: "#9ad1ff", label: "⚽" },
  ];


  function spawnObstacle() {
    const root = document.getElementById("game-root");
    const rect = root.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    // Make obstacles very large and obvious
    const baseSize = 120 + Math.random() * 60;
    const type = OBSTACLE_TYPES[Math.floor(Math.random() * OBSTACLE_TYPES.length)];
    const y = WORLD_MARGIN + Math.random() * (height - WORLD_MARGIN * 2);
    const wobble = (Math.random() - 0.5) * 80;
    obstacles.push({
      x: width + baseSize + 20,
      y,
      size: baseSize,
      type,
      vx: -(210 + Math.random() * 120) * speedFactor,
      vy: wobble,
      wobblePhase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 1.6,
      angle: Math.random() * Math.PI * 2,
    });
  }

  function updateDifficultyUI() {
    if (speedFactor < 1.4) {
      hudSpeed.textContent = "Cruising speed";
      if (difficultyLabel) difficultyLabel.textContent = "Gentle drift";
    } else if (speedFactor < 1.9) {
      hudSpeed.textContent = "Picking up";
      if (difficultyLabel) difficultyLabel.textContent = "Asteroid traffic";
    } else if (speedFactor < 2.5) {
      hudSpeed.textContent = "White-knuckle";
      if (difficultyLabel) difficultyLabel.textContent = "Banana storm";
    } else {
      hudSpeed.textContent = "Full chaos!";
      if (difficultyLabel) difficultyLabel.textContent = "Rubber duck apocalypse";
    }
  }

  // --- Physics & update ---
  function update(dt) {
    if (gameState !== "playing") return;

    const root = document.getElementById("game-root");
    const rect = root.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    elapsed += dt;
    // speedFactor grows over time, with soft cap
    const targetSpeed = 1 + Math.min(2.2, Math.log10(1 + elapsed * 0.45));
    speedFactor += (targetSpeed - speedFactor) * 0.7 * dt;
    updateDifficultyUI();

    // Rocket control
    let inputX = 0;
    let inputY = 0;
    if (keys.has("ArrowUp") || keys.has("w") || keys.has("W")) inputY -= 1;
    if (keys.has("ArrowDown") || keys.has("s") || keys.has("S")) inputY += 1;
    if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A")) inputX -= 1;
    if (keys.has("ArrowRight") || keys.has("d") || keys.has("D")) inputX += 1;

    const mag = Math.hypot(inputX, inputY) || 1;
    inputX /= mag;
    inputY /= mag;

    rocket.vx += inputX * rocket.accel * dt;
    rocket.vy += inputY * rocket.accel * dt;

    // Drag
    rocket.vx *= 1 - (1 - rocket.drag) * dt * 60;
    rocket.vy *= 1 - (1 - rocket.drag) * dt * 60;

    // Clamp speed
    const vmag = Math.hypot(rocket.vx, rocket.vy);
    if (vmag > rocket.maxSpeed) {
      rocket.vx = (rocket.vx / vmag) * rocket.maxSpeed;
      rocket.vy = (rocket.vy / vmag) * rocket.maxSpeed;
    }

    rocket.x += rocket.vx * dt;
    rocket.y += rocket.vy * dt;

    // Boundaries
    rocket.x = Math.max(WORLD_MARGIN, Math.min(width - WORLD_MARGIN, rocket.x));
    rocket.y = Math.max(WORLD_MARGIN, Math.min(height - WORLD_MARGIN, rocket.y));

    // Stars parallax
    for (const s of stars) {
      s.x -= (s.speed * (0.4 + speedFactor * 0.35)) * dt;
      s.twinkle += dt * (1.2 + Math.random() * 0.3);
      if (s.x < -8) {
        s.x = width + 4;
        s.y = Math.random() * height;
        s.speed = 40 + Math.random() * 140;
      }
    }

    // Spawn logic
    spawnCubeTimer -= dt;
    spawnObstacleTimer -= dt;
    const cubeInterval = Math.max(0.25, 0.9 - speedFactor * 0.18);
    const obstacleInterval = Math.max(0.28, 1.1 - speedFactor * 0.22);
    if (spawnCubeTimer <= 0) {
      spawnCube();
      spawnCubeTimer = cubeInterval * (0.6 + Math.random() * 0.7);
    }
    if (spawnObstacleTimer <= 0) {
      spawnObstacle();
      spawnObstacleTimer = obstacleInterval * (0.6 + Math.random() * 0.8);
    }

    // Update cubes
    for (const c of cubes) {
      c.x += c.vx * dt;
      c.wobblePhase += dt * 4;
      c.y += Math.sin(c.wobblePhase) * 12 * dt;
    }
    cubes = cubes.filter((c) => c.x > -80);

    // Update obstacles
    for (const o of obstacles) {
      o.x += o.vx * dt;
      o.angle += o.spin * dt;
      o.wobblePhase += dt * 1.4;
      o.y += Math.sin(o.wobblePhase) * dt * o.vy;
    }
    obstacles = obstacles.filter((o) => o.x > -120);

    // Collisions
    const rocketBB = {
      x: rocket.x - rocket.w * 0.48,
      y: rocket.y - rocket.h * 0.5,
      w: rocket.w * 0.96,
      h: rocket.h,
    };

    // Collect cubes
    for (let i = cubes.length - 1; i >= 0; i--) {
      const c = cubes[i];
      const cubeBB = {
        x: c.x - c.size * 0.5,
        y: c.y - c.size * 0.5,
        w: c.size,
        h: c.size,
      };
      if (aabbOverlap(rocketBB, cubeBB)) {
        cubes.splice(i, 1);
        const gain = 12 + speedFactor * 10;
        score += gain;
        // Tiny burst of forward thrust on collect
        rocket.vx += 40 + Math.random() * 40;
      }
    }

    // Hit obstacles
    for (const o of obstacles) {
      const r = o.size * 0.5;
      const obsBB = {
        x: o.x - r,
        y: o.y - r,
        w: r * 2,
        h: r * 2,
      };
      if (aabbOverlap(rocketBB, obsBB)) {
        endGame();
        break;
      }
    }

    // Score tick over time
    score += dt * 4 * speedFactor;
    hudScore.textContent = `Score: ${Math.floor(score)}`;
  }

  function aabbOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // --- Rendering ---
  function renderBackground() {
    const root = document.getElementById("game-root");
    const rect = root.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#050814");
    grad.addColorStop(0.45, "#050616");
    grad.addColorStop(1, "#02030a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle nebula glow
    const nebula = ctx.createRadialGradient(
      width * 0.7,
      height * 0.2,
      10,
      width * 0.7,
      height * 0.2,
      Math.max(width, height) * 0.6
    );
    nebula.addColorStop(0, "rgba(0, 220, 255, 0.24)");
    nebula.addColorStop(0.6, "rgba(87, 0, 180, 0.02)");
    nebula.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, width, height);

    // Stars
    for (const s of stars) {
      const tw = (Math.sin(s.twinkle) + 1) * 0.5;
      const alpha = 0.2 + tw * 0.7;
      ctx.fillStyle = `rgba(240,248,255,${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * (0.6 + tw * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderRocket() {
    const { x, y, w, h } = rocket;

    // Soft glow around the rocket body
    const haloRadius = Math.max(w, h) * 1.6;
    const haloGrad = ctx.createRadialGradient(x, y, 0, x, y, haloRadius);
    haloGrad.addColorStop(0, "rgba(90, 255, 230, 0.75)");
    haloGrad.addColorStop(0.4, "rgba(26, 233, 210, 0.45)");
    haloGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(x, y, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Engine glow
    const engineLength = 24 + Math.random() * 10 * (speedFactor - 0.6);
    const pulse = 0.6 + Math.random() * 0.4;
    const grad = ctx.createLinearGradient(x - w * 0.6 - engineLength, y, x - w * 0.6, y);
    grad.addColorStop(0, `rgba(80, 240, 255, 0)`);
    grad.addColorStop(0.45, `rgba(80, 240, 255, ${0.35 * pulse})`);
    grad.addColorStop(1, `rgba(255, 255, 255, ${0.9 * pulse})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.6 - engineLength, y - h * 0.22);
    ctx.lineTo(x - w * 0.6 - engineLength, y + h * 0.22);
    ctx.lineTo(x - w * 0.6, y + h * 0.3);
    ctx.lineTo(x - w * 0.6, y - h * 0.3);
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.save();
    const bank = Math.max(-0.9, Math.min(0.9, rocket.vy / rocket.maxSpeed));
    ctx.translate(x, y);
    ctx.rotate(bank * -0.5);

    // Teal body with a subtle highlight
    const bodyGrad = ctx.createLinearGradient(-w * 0.2, -h * 0.7, w * 0.8, h * 0.7);
    bodyGrad.addColorStop(0, "#35f0e8");
    bodyGrad.addColorStop(0.45, "#d7fffb");
    bodyGrad.addColorStop(1, "#19bfc4");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, -h * 0.5);
    ctx.quadraticCurveTo(w * 0.4, 0, -w * 0.35, h * 0.5);
    ctx.quadraticCurveTo(-w * 0.58, 0, -w * 0.35, -h * 0.5);
    ctx.fill();

    // Nose
    ctx.fillStyle = "#ff4fa6";
    ctx.beginPath();
    ctx.moveTo(w * 0.38, 0);
    ctx.lineTo(w * 0.05, -h * 0.38);
    ctx.lineTo(w * 0.05, h * 0.38);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = "#1f3a66";
    ctx.beginPath();
    ctx.ellipse(-w * 0.02, -h * 0.08, w * 0.18, h * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fins
    ctx.fillStyle = "#ff4fa6";
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, h * 0.25);
    ctx.lineTo(-w * 0.05, h * 0.58);
    ctx.lineTo(-w * 0.02, h * 0.22);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-w * 0.35, -h * 0.25);
    ctx.lineTo(-w * 0.05, -h * 0.58);
    ctx.lineTo(-w * 0.02, -h * 0.22);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function renderCubes() {
    for (const c of cubes) {
      const size = c.size;
      const x = c.x;
      const y = c.y;
      const half = size / 2;

      // Glow
      const glowGrad = ctx.createRadialGradient(x, y, 0, x, y, size * 0.8);
      glowGrad.addColorStop(0, "rgba(125,255,107,0.9)");
      glowGrad.addColorStop(0.45, "rgba(110,255,140,0.5)");
      glowGrad.addColorStop(1, "rgba(80,255,170,0)");
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(x, y, size * 0.8, 0, Math.PI * 2);
      ctx.fill();

      // Cube body
      ctx.save();
      ctx.translate(x, y);
      const tilt = Math.sin(c.wobblePhase * 0.8) * 0.2;
      ctx.rotate(tilt);
      const faceGrad = ctx.createLinearGradient(-half, -half, half, half);
      faceGrad.addColorStop(0, "#6bff7b");
      faceGrad.addColorStop(0.5, "#5dffb0");
      faceGrad.addColorStop(1, "#4effdf");
      ctx.fillStyle = faceGrad;
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-half, -half, size, size, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function renderObstacles() {
    for (const o of obstacles) {
      const r = o.size * 0.5;
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.angle);

      // Just the emoji itself – no shape behind it
      const fontSize = Math.max(48, o.size);
      ctx.font = `${fontSize}px system-ui, Apple Color Emoji, "Segoe UI Emoji"`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(o.type.label, 0, 0);

      ctx.restore();
    }
  }


  function shadeColor(hex, percent) {
    const num = parseInt(hex.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const r = (num >> 16) + amt;
    const g = ((num >> 8) & 0x00ff) + amt;
    const b = (num & 0x0000ff) + amt;
    return (
      "#" +
      (
        0x1000000 +
        (r < 0 ? 0 : r > 255 ? 255 : r) * 0x10000 +
        (g < 0 ? 0 : g > 255 ? 255 : g) * 0x100 +
        (b < 0 ? 0 : b > 255 ? 255 : b)
      )
        .toString(16)
        .slice(1)
    );
  }

  // --- Main loop ---
  function loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0);
    lastTime = timestamp;

    update(dt);
    renderBackground();
    if (rocket) {
      renderCubes();
      renderObstacles();
      renderRocket();
    }

    // On-screen pause indicator
    if (gameState === "paused") {
      const root = document.getElementById("game-root");
      const rect = root.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      ctx.save();
      ctx.fillStyle = "rgba(2, 6, 20, 0.45)";
      ctx.fillRect(0, 0, width, height);

      ctx.font = "700 40px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI'";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#e5f7ff";
      ctx.fillText("PAUSED", width / 2, height / 2);
      ctx.restore();
    }

    // Start screen message
    if (gameState === "menu") {
      const root = document.getElementById("game-root");
      const rect = root.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      ctx.save();
      ctx.font = "700 32px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI'";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#e5f7ff";
      ctx.fillText("PRESS SPACE TO START", width / 2, height / 2);
      ctx.font = "400 18px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI'";
      ctx.fillStyle = "#9acfff";
      ctx.fillText("or click anywhere", width / 2, height / 2 + 40);
      ctx.restore();
    }

    requestAnimationFrame(loop);
  }

  // Initialize world for menu state
  resetWorld();
  updateDifficultyUI();
  
  // Auto-start after page loads (you can press space or click to start manually too)
  setTimeout(() => {
    if (gameState === "menu") {
      console.log("Auto-starting game...");
      startGame();
    }
  }, 1000);
  
  requestAnimationFrame(loop);
})();


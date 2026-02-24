const STORAGE_KEY = "tower-bloxx-best";

const screens = {
  menu: document.getElementById("menu-screen"),
  game: document.getElementById("game-screen"),
  pause: document.getElementById("pause-screen"),
  records: document.getElementById("records-screen"),
  gameOver: document.getElementById("game-over-screen"),
};

const ui = {
  score: document.getElementById("score"),
  bestScore: document.getElementById("best-score"),
  recordValue: document.getElementById("record-value"),
  finalScore: document.getElementById("final-score"),
};

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const game = {
  running: false,
  paused: false,
  score: 0,
  best: Number(localStorage.getItem(STORAGE_KEY) || 0),
  stack: [],
  moving: null,
  swayPhase: 0,
  lastTime: 0,
  animationId: 0,
};

const COLORS = ["#2563eb", "#10b981", "#f97316", "#8b5cf6", "#f43f5e", "#14b8a6"];

function showScreen(baseScreen, overlay = null) {
  Object.values(screens).forEach((screen) => screen.classList.remove("active"));
  baseScreen.classList.add("active");
  if (overlay) {
    baseScreen.classList.add("active");
    overlay.classList.add("active");
  }
}

function resetOverlays() {
  [screens.pause, screens.records, screens.gameOver].forEach((s) => s.classList.remove("active"));
}

function updateBestUI() {
  ui.bestScore.textContent = game.best;
  ui.recordValue.textContent = game.best;
}

function initGame() {
  game.running = true;
  game.paused = false;
  game.score = 0;
  game.stack = [];
  game.swayPhase = 0;
  ui.score.textContent = "0";
  resetOverlays();

  const baseWidth = 180;
  const baseHeight = 24;
  game.stack.push({
    x: (canvas.width - baseWidth) / 2,
    y: canvas.height - 50,
    w: baseWidth,
    h: baseHeight,
    color: "#334155",
  });

  spawnMovingBlock();
  game.lastTime = performance.now();
  cancelAnimationFrame(game.animationId);
  game.animationId = requestAnimationFrame(loop);
}

function spawnMovingBlock() {
  const last = game.stack[game.stack.length - 1];
  const width = Math.max(70, last.w - 2);
  const height = 24;
  const y = last.y - height;
  game.moving = {
    x: 20,
    y,
    w: width,
    h: height,
    vx: 190 + Math.min(game.score * 4, 120),
    dir: 1,
    drop: false,
    vy: 0,
    driftX: 0,
    color: COLORS[game.score % COLORS.length],
  };
}

function dropBlock() {
  if (!game.running || game.paused || !game.moving || game.moving.drop) return;
  game.moving.drop = true;
  game.moving.vy = 0;
  game.moving.driftX = game.moving.dir * 65;
}

function loop(time) {
  const dt = Math.min(0.033, (time - game.lastTime) / 1000);
  game.lastTime = time;

  if (!game.running || game.paused) {
    game.animationId = requestAnimationFrame(loop);
    draw();
    return;
  }

  update(dt);
  draw();
  game.animationId = requestAnimationFrame(loop);
}

function update(dt) {
  const m = game.moving;
  if (!m) return;

  if (!m.drop) {
    m.x += m.vx * m.dir * dt;
    const leftBound = 10;
    const rightBound = canvas.width - m.w - 10;
    if (m.x < leftBound) {
      m.x = leftBound;
      m.dir = 1;
    }
    if (m.x > rightBound) {
      m.x = rightBound;
      m.dir = -1;
    }
    game.swayPhase += dt * 5;
    return;
  }

  m.vy += 760 * dt;
  m.y += m.vy * dt;
  m.x += m.driftX * dt;

  const target = game.stack[game.stack.length - 1];
  if (m.y + m.h >= target.y) {
    m.y = target.y - m.h;
    const overlap = Math.min(m.x + m.w, target.x + target.w) - Math.max(m.x, target.x);

    if (overlap <= 8) {
      endGame();
      return;
    }

    const miss = Math.abs(target.x + target.w / 2 - (m.x + m.w / 2));
    const points = Math.max(5, Math.round(25 - miss / 4));
    game.score += points;
    ui.score.textContent = String(game.score);

    const newX = Math.max(target.x, m.x);
    game.stack.push({
      x: newX,
      y: m.y,
      w: overlap,
      h: m.h,
      color: m.color,
    });

    if (game.stack.length > 22) {
      game.stack.shift();
      game.stack.forEach((block) => (block.y += m.h));
    }

    spawnMovingBlock();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (const block of game.stack) {
    drawBlock(block.x, block.y, block.w, block.h, block.color);
  }

  if (game.moving) {
    const wobble = !game.moving.drop ? Math.sin(game.swayPhase) * 5 : 0;
    drawBlock(game.moving.x + wobble, game.moving.y, game.moving.w, game.moving.h, game.moving.color);

    if (!game.moving.drop) {
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(game.moving.x + game.moving.w / 2, 0);
      ctx.lineTo(game.moving.x + game.moving.w / 2, game.moving.y);
      ctx.stroke();
    }
  }
}

function drawBlock(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#ffffff22";
  ctx.fillRect(x + 4, y + 4, Math.max(0, w - 8), 5);
}

function endGame() {
  game.running = false;
  ui.finalScore.textContent = game.score;

  if (game.score > game.best) {
    game.best = game.score;
    localStorage.setItem(STORAGE_KEY, String(game.best));
    updateBestUI();
  }

  screens.gameOver.classList.add("active");
}

function pauseGame() {
  if (!game.running) return;
  game.paused = true;
  screens.pause.classList.add("active");
}

function resumeGame() {
  game.paused = false;
  screens.pause.classList.remove("active");
}

function openMenu() {
  game.running = false;
  game.paused = false;
  showScreen(screens.menu);
}

document.getElementById("start-btn").addEventListener("click", () => {
  showScreen(screens.game);
  initGame();
});

document.getElementById("records-btn").addEventListener("click", () => {
  showScreen(screens.menu, screens.records);
});

document.getElementById("back-from-records").addEventListener("click", () => {
  screens.records.classList.remove("active");
});

document.getElementById("exit-btn").addEventListener("click", () => {
  alert("Спасибо за игру! Закрой вкладку, чтобы выйти.");
});

document.getElementById("pause-btn").addEventListener("click", pauseGame);
document.getElementById("resume-btn").addEventListener("click", resumeGame);
document.getElementById("pause-menu-btn").addEventListener("click", openMenu);

document.getElementById("restart-btn").addEventListener("click", () => {
  screens.gameOver.classList.remove("active");
  initGame();
});

document.getElementById("gameover-menu-btn").addEventListener("click", openMenu);

canvas.addEventListener("click", dropBlock);
window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    dropBlock();
  }
  if (event.code === "Escape") {
    if (game.running && !game.paused) pauseGame();
    else if (game.running && game.paused) resumeGame();
  }
});

updateBestUI();
showScreen(screens.menu);

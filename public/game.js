
(() => {
"use strict";


const canvas = document.getElementById("ocean");
const ctx = canvas.getContext("2d");
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;

const TILE = 850;
const GARBAGE_COUNT = 8;
const NORMAL_SPEED = 260;
const BOOST_SPEED = 520;
const BOOST_DURATION = 6;
const TREASURE_REWARD = 50;
const SUBMARINE_SCORE = 500;

const oceanOptions = {
  pacific: {
    name: "Pacific Ocean",
    description: "Explore the vast Pacific and protect its marine life.",
    backgroundImage: "images/pacific.png",
    backgroundTint: "rgba(0, 155, 220, 0.18)",
    sand: ["#e9ca8a", "#9d704b"],
    garbage: ["bottle", "bag", "can"],
    garbageName: "plastic bottles, bags and metal cans"
  },
  atlantic: {
    name: "Atlantic Ocean",
    description: "Clean the deep blue Atlantic Ocean.",
    backgroundImage: "images/atlantic.png",
    backgroundTint: "rgba(35, 75, 190, 0.24)",
    sand: ["#d9c79a", "#77745e"],
    garbage: ["can", "net", "bottle"],
    garbageName: "metal cans, fishing nets and plastic bottles"
  },
  indian: {
    name: "Indian Ocean",
    description: "Protect the warm waters of the Indian Ocean.",
    backgroundImage: "images/ocean-background.jpg",
    backgroundTint: "rgba(0, 190, 145, 0.2)",
    sand: ["#f0d195", "#a77a4e"],
    garbage: ["can", "bag", "bottle"],
    garbageName: "metal cans, bags and water bottles"
  },
  antarctic: {
    name: "Antarctic Ocean",
    description: "Clean the icy Antarctic waters.",
    backgroundImage: "images/antarctic.png",
    backgroundTint: "rgba(150, 220, 255, 0.3)",
    sand: ["#d9e7e8", "#849ca3"],
    garbage: ["net", "can", "rope"],
    garbageName: "fishing nets, metal cans and rope"
  },
  arctic: {
    name: "Arctic Ocean",
    description: "Keep the cold Arctic Ocean clean.",
    backgroundImage: "images/arctic.png",
    backgroundTint: "rgba(75, 125, 255, 0.26)",
    sand: ["#d4dce0", "#78899a"],
    garbage: ["bottle", "wrapper", "rope"],
    garbageName: "plastic bottles, food wrappers and rope"
  }
};

const requestedOcean = new URLSearchParams(
  window.location.search
).get("ocean")?.toLowerCase();
const oceanId = Object.prototype.hasOwnProperty.call(
  oceanOptions,
  requestedOcean
)
  ? requestedOcean
  : "pacific";
const ocean = oceanOptions[oceanId];

const assetPaths = {
  ocean: "images/ocean-background.jpg",
  fish: "images/player-fish.png",
  shark: "images/killer-fish.png",
  coral: "images/coral.png",
  seaweed: "images/seaweed.png",
  bottle: "images/bottle.png",
  bag: "images/plastic-bag.png",
  can: "images/can.png",
  treasure: "images/treasure-box.png"
};

const images = {};

for (const [key, path] of Object.entries(assetPaths)) {
  images[key] = new Image();
  images[key].src = path;
}

const oceanBackground = new Image();
oceanBackground.src = ocean.backgroundImage;

function ready(key) {
  return images[key]?.complete &&
         images[key].naturalWidth > 0;
}

let W, H;
let player;
let camera;
let sharks = [];
let submarine = null;
let submarineTriggered = false;
let completedTreasures = 0;
let level = 1;

let score = 0;
let hearts = 3;
let running = false;
let paused = false;
let invincible = 0;

let pointerX = 0;
let pointerY = 0;
let lastTime = performance.now();

let chunks = new Map();
let collected = new Set();

let boostTime = 0;
let boostPickup = null;
let nextBoost = 50;
let pendingBoosts = 0;

let treasure = null;
let nextTreasure = 100;
let pendingTreasures = 0;

let puzzleOpen = false;
let puzzleClosing = false;
let puzzleAnswer = null;
let puzzleRequest = 0;
let puzzleTimer = null;

let effects = [];
let seaAnimals = [];
let soundEnabled = true;
let audioContext = null;
let hintUntil = 0;

const zones = [
  "Coral Reef",
  "Kelp Forest",
  "Deep Ocean",
  "Shipwreck Waters"
];

// CANVAS SETUP

function resize() {
  W = window.innerWidth;
  H = window.innerHeight;

  const dpr = Math.min(
    window.devicePixelRatio || 1,
    2
  );

  canvas.width = W * dpr;
  canvas.height = H * dpr;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();


// HELPERS


function rand(x, y, n = 0) {
  const value = Math.sin(
    x * 127.1 + y * 311.7 + n * 74.7
  ) * 43758.5453;

  return value - Math.floor(value);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function screen(x, y) {
  return {
    x: x - camera.x + W / 2,
    y: y - camera.y + H / 2
  };
}

function zoneIndex() {
  return (
    (Math.floor(player.x / 2200) % 4) + 4
  ) % 4;
}

function notify(message, duration = 2500) {
  $("hint").textContent = message;
  hintUntil = performance.now() + duration;
}

// ==========================================
// SOUND
// ==========================================

function initAudio() {
  if (!soundEnabled) return;

  try {
    const AudioClass =
      window.AudioContext ||
      window.webkitAudioContext;

    if (!AudioClass) return;

    if (!audioContext) {
      audioContext = new AudioClass();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }
  } catch (error) {
    console.warn("Audio unavailable", error);
  }
}

function updateSubmarine(dt) {
  if (!submarine) return;

  submarine.y = H * 0.22;

  if (submarine.phase === "arriving") {
    submarine.x = Math.min(
      W * 0.22,
      submarine.x + 420 * dt
    );

    if (submarine.x >= W * 0.22) {
      submarine.phase = "attacking";
    }
  }

  for (let i = submarine.shots.length - 1; i >= 0; i--) {
    const shot = submarine.shots[i];
    const target = screen(player.x, player.y);
    const dx = target.x - shot.x;
    const dy = target.y - shot.y;
    const dist = Math.hypot(dx, dy);
    const move = 1000 * dt;

    if (dist <= move + 18) {
      submarine.shots = [];
      hearts--;
      submarine.cooldown = 2;
      notify(`🚤 Torpedo hit! ${hearts} hearts left`, 2500);

      if (hearts <= 0) {
        endGame();
      }
      return;
    }

    shot.x += dx / dist * move;
    shot.y += dy / dist * move;
  }

  if (submarine.phase === "attacking") {
    submarine.cooldown -= dt;

    if (submarine.shots.length === 0 && submarine.cooldown <= 0) {
      submarine.shots.push({
        x: submarine.x + 62,
        y: submarine.y
      });
    }
  }

}

function playSound(type) {
  if (!soundEnabled) return;

  initAudio();
  if (!audioContext) return;

  const sounds = {
    collect: [620, 920, 0.12],
    boost: [440, 1000, 0.3],
    treasure: [520, 780, 0.25],
    success: [660, 1100, 0.3],
    wrong: [220, 130, 0.25],
    shark: [180, 60, 0.45],
    gameover: [330, 90, 0.6]
  };

  const [start, end, duration] =
    sounds[type] || sounds.collect;

  const now = audioContext.currentTime;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = "sine";

  osc.frequency.setValueAtTime(start, now);
  osc.frequency.exponentialRampToValueAtTime(
    end,
    now + duration
  );

  gain.gain.setValueAtTime(0.05, now);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    now + duration
  );

  osc.connect(gain);
  gain.connect(audioContext.destination);

  osc.start(now);
  osc.stop(now + duration);
}

function createSoundButton() {
  if ($("soundToggle")) return;

  const btn = document.createElement("button");
  btn.id = "soundToggle";
  btn.textContent = "🔊 Sound ON";

  Object.assign(btn.style, {
    position: "fixed",
    right: "16px",
    bottom: "18px",
    zIndex: "1000",
    padding: "11px 16px",
    borderRadius: "30px",
    background: "rgba(0,45,75,.85)",
    border: "1px solid white",
    color: "white",
    fontWeight: "bold",
    cursor: "pointer"
  });

  btn.onclick = () => {
    soundEnabled = !soundEnabled;
    btn.textContent = soundEnabled
      ? "🔊 Sound ON"
      : "🔇 Sound OFF";

    if (soundEnabled) playSound("collect");
  };

  document.body.appendChild(btn);
}

// ==========================================
// BACKGROUND FISH AND TURTLES
// ==========================================

function createSeaAnimals() {
  seaAnimals = [];

  for (let i = 0; i < 12; i++) {
    seaAnimals.push({
      type: "fish",
      x: rand(i, 1) * 3000 - 1500,
      y: rand(i, 2) * 1500 - 750,
      size: 15 + rand(i, 3) * 17,
      speed: 18 + rand(i, 4) * 28,
      direction: i % 2 === 0 ? 1 : -1,
      phase: rand(i, 5) * TAU,
      color: [
        "#ffb347",
        "#f5dd69",
        "#79d8ff",
        "#ff8aa8",
        "#9ef0dc"
      ][i % 5]
    });
  }

  for (let i = 0; i < 4; i++) {
    seaAnimals.push({
      type: "turtle",
      x: rand(i, 11) * 3000 - 1500,
      y: rand(i, 12) * 1300 - 650,
      size: 28 + rand(i, 13) * 15,
      speed: 10 + rand(i, 14) * 13,
      direction: i % 2 === 0 ? 1 : -1,
      phase: rand(i, 15) * TAU
    });
  }
}

function updateSeaAnimals(dt, time) {
  for (const a of seaAnimals) {
    a.x += a.direction * a.speed * dt;
    a.y += Math.sin(time + a.phase) * 4 * dt;

    if (a.x > player.x + 1500)
      a.x = player.x - 1500;

    if (a.x < player.x - 1500)
      a.x = player.x + 1500;

    if (a.y > player.y + 900)
      a.y = player.y - 900;

    if (a.y < player.y - 900)
      a.y = player.y + 900;
  }
}

function drawSmallFish(a, time) {
  const p = screen(a.x, a.y);

  if (
    p.x < -100 || p.x > W + 100 ||
    p.y < -100 || p.y > H + 100
  ) return;

  ctx.save();

  ctx.translate(
    p.x,
    p.y + Math.sin(time * 2 + a.phase) * 4
  );

  ctx.scale(a.direction, 1);

  const s = a.size;

  ctx.fillStyle = a.color;

  // Tail
  ctx.beginPath();
  ctx.moveTo(-s * 0.65, 0);
  ctx.lineTo(-s * 1.2, -s * 0.45);
  ctx.lineTo(-s * 1.2, s * 0.45);
  ctx.closePath();
  ctx.fill();

  // Body
  ctx.beginPath();
  ctx.ellipse(
    0, 0,
    s * 0.8, s * 0.45,
    0, 0, TAU
  );
  ctx.fill();

  // Fin
  ctx.beginPath();
  ctx.moveTo(-s * 0.2, -s * 0.2);
  ctx.lineTo(0, -s * 0.65);
  ctx.lineTo(s * 0.25, -s * 0.2);
  ctx.closePath();
  ctx.fill();

  // Eye
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(s * 0.43, -s * 0.1, s * 0.12, 0, TAU);
  ctx.fill();

  ctx.fillStyle = "#182c38";
  ctx.beginPath();
  ctx.arc(s * 0.47, -s * 0.1, s * 0.06, 0, TAU);
  ctx.fill();

  ctx.restore();
}

function drawSubmarine(time) {
  if (!submarine) return;

  for (const shot of submarine.shots) {
    ctx.save();
    ctx.translate(shot.x, shot.y);
    ctx.rotate(Math.atan2(
      screen(player.x, player.y).y - shot.y,
      screen(player.x, player.y).x - shot.x
    ));
    ctx.fillStyle = "#ffd166";
    ctx.shadowColor = "#ffb703";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -5);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(
    submarine.x,
    submarine.y + Math.sin(time * 4) * 4
  );
  ctx.fillStyle = "#164e63";
  ctx.strokeStyle = "#b8f3ff";
  ctx.lineWidth = 3;
  ctx.shadowColor = "rgba(45, 212, 255, 0.65)";
  ctx.shadowBlur = 18;

  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 22, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(-18, -35, 29, 15);
  ctx.beginPath();
  ctx.arc(-10, -27, 8, Math.PI, TAU);
  ctx.fill();

  ctx.fillStyle = "#d9faff";
  ctx.beginPath();
  ctx.arc(-8, -27, 3.5, 0, TAU);
  ctx.arc(2, -27, 3.5, 0, TAU);
  ctx.fill();

  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.moveTo(60, -4);
  ctx.lineTo(72, 0);
  ctx.lineTo(60, 4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawTurtle(a, time) {
  const p = screen(a.x, a.y);

  if (
    p.x < -100 || p.x > W + 100 ||
    p.y < -100 || p.y > H + 100
  ) return;

  ctx.save();

  ctx.translate(
    p.x,
    p.y + Math.sin(time + a.phase) * 6
  );

  ctx.scale(a.direction, 1);

  const s = a.size;
  const flap = Math.sin(time * 3 + a.phase);

  // Flippers
  ctx.fillStyle = "#70c89c";

  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(0, side * s * 0.3);
    ctx.rotate(side * flap * 0.16);

    ctx.beginPath();
    ctx.ellipse(
      -s * 0.1,
      side * s * 0.55,
      s * 0.27,
      s * 0.5,
      side * 0.35,
      0,
      TAU
    );
    ctx.fill();
    ctx.restore();
  }

  // Head
  ctx.beginPath();
  ctx.ellipse(
    s * 0.8, 0,
    s * 0.32, s * 0.3,
    0, 0, TAU
  );
  ctx.fill();

  // Shell
  ctx.fillStyle = "#2c8b63";
  ctx.beginPath();
  ctx.ellipse(
    0, 0,
    s * 0.75, s * 0.55,
    0, 0, TAU
  );
  ctx.fill();

  ctx.strokeStyle = "#a8d97d";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.ellipse(
    0, 0,
    s * 0.58, s * 0.4,
    0, 0, TAU
  );
  ctx.stroke();

  // Shell pattern
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, -s * 0.25);
  ctx.lineTo(s * 0.25, s * 0.25);
  ctx.moveTo(-s * 0.3, s * 0.25);
  ctx.lineTo(s * 0.25, -s * 0.25);
  ctx.stroke();

  // Eye
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(s * 0.94, -s * 0.1, s * 0.085, 0, TAU);
  ctx.fill();

  ctx.fillStyle = "#173c2c";
  ctx.beginPath();
  ctx.arc(s * 0.96, -s * 0.1, s * 0.045, 0, TAU);
  ctx.fill();

  ctx.restore();
}

function drawSeaAnimals(time) {
  for (const animal of seaAnimals) {
    if (animal.type === "fish") {
      drawSmallFish(animal, time);
    } else {
      drawTurtle(animal, time);
    }
  }
}

// ==========================================
// MULTIPLE KILLER FISH
// ==========================================

function spawnKillerFish(count) {
  sharks = [];

  for (let i = 0; i < count; i++) {
    const fromLeft = i % 2 === 0;
    const side = fromLeft ? -1 : 1;
    const row = Math.floor(i / 2);

    sharks.push({
      x: player.x +
        side * (W / 2 + 180 + row * 100),

      y: player.y +
        (row % 2 === 0 ? -100 : 120),

      angle: fromLeft ? 0 : Math.PI,
      facing: fromLeft ? 1 : -1,
      speed: 115 + row * 8
    });
  }

  notify(
    `🦈 ${count} Killer Fish are coming!`,
    3000
  );
}

function updateSharks(dt) {
  for (const shark of sharks) {
    const sd = distance(shark, player);

    if (sd > 1500) {
      const side = shark.facing > 0 ? -1 : 1;

      shark.x = player.x +
        side * (W / 2 + 200);

      shark.y = player.y +
        (Math.random() - 0.5) * 350;

    } else if (sd > 0) {
      const vx = (player.x - shark.x) / sd;
      const vy = (player.y - shark.y) / sd;

      shark.x += vx * shark.speed * dt;
      shark.y += vy * shark.speed * dt;

      shark.angle = Math.atan2(vy, vx);

      if (Math.abs(vx) > 0.03) {
        shark.facing = vx > 0 ? 1 : -1;
      }
    }

    // Shark collision
    if (
      distance(shark, player) < 70 &&
      invincible <= 0
    ) {
      hearts--;
      invincible = 2.5;

      playSound("shark");

      const angle = Math.atan2(
        shark.y - player.y,
        shark.x - player.x
      );

      shark.x += Math.cos(angle) * 220;
      shark.y += Math.sin(angle) * 220;

      notify(
        `🦈 Shark attack! ${hearts} hearts left`
      );

      if (hearts <= 0) {
        endGame();
        break;
      }
    }
  }
}

// RESET GAME fish place iku change pannum

function reset() {
  puzzleRequest++;

  if (puzzleTimer !== null) {
    clearTimeout(puzzleTimer);
    puzzleTimer = null;
  }

  player = {
    x: 0,
    y: 0,
    angle: 0,
    facing: 1
  };

  camera = { x: 0, y: 0 };

  completedTreasures = 0;
  level = 1;

// Game starts with 1 Killer Fish
sharks = [{
  x: player.x + 650,
  y: player.y + 160,
  angle: Math.PI,
  facing: -1,
  speed: 125
}];
submarine = null;
submarineTriggered = false;

  pointerX = W / 2;
  pointerY = H / 2;

  score = 0;
  hearts = 3;

  chunks.clear();
  collected.clear();

  boostTime = 0;
  boostPickup = null;
  nextBoost = 50;
  pendingBoosts = 0;

  treasure = null;
  nextTreasure = 100;
  pendingTreasures = 0;

  puzzleOpen = false;
  puzzleClosing = false;
  puzzleAnswer = null;

  running = false;
  paused = false;
  invincible = 0;

  effects = [];

  createSeaAnimals();

  $("startOverlay").classList.remove("hidden");
  $("levelUpOverlay").classList.add("hidden");
  $("puzzleOverlay").classList.add("hidden");
  $("gameOverOverlay").classList.add("hidden");

  $("hint").textContent =
    `Collect ${ocean.garbageName} • Avoid sharks • Explore ocean`;

  lastTime = performance.now();

  updateHUD();
}


// HUD screen la heart score speed show pannum


function updateHUD() {
  $("score").textContent = score;

  $("hearts").textContent =
    "❤️".repeat(hearts) +
    "🖤".repeat(3 - hearts);

  $("oceanName").textContent = ocean.name;
  $("selectedOceanTitle").textContent = ocean.name;
  $("selectedOceanDescription").textContent =
    `${ocean.description} Collect ${ocean.garbageName} to clean it.`;
  $("level").textContent = level;
  $("zone").textContent = zones[zoneIndex()];

  if (boostTime > 0) {
    $("boostStatus").textContent =
      "⚡ ×2 SPEED ACTIVE";

  } else if (boostPickup) {
    $("boostStatus").textContent =
      "⚡ Collect ×2 SPEED Button!";

  } else {
    $("boostStatus").textContent =
      `⚡ Next Boost: ${nextBoost}`;
  }

  $("boostStatus").classList.toggle(
    "active",
    boostTime > 0
  );

  $("pauseBtn").textContent =
    paused ? "▶ Resume" : "⏸ Pause";
}

// GARBAGE GENERATION


function getChunk(cx, cy) {
  const key = `${cx},${cy}`;

  if (chunks.has(key)) {
    return chunks.get(key);
  }

  const trash = [];

  for (let i = 0; i < GARBAGE_COUNT; i++) {
    trash.push({
      id: `${key}:${i}`,

      x: cx * TILE + 70 +
        rand(cx * 13 + i, cy, 1) *
        (TILE - 140),

      y: cy * TILE + 70 +
        rand(cx, cy * 19 + i, 2) *
        (TILE - 140),

      type: ocean.garbage[i % ocean.garbage.length]
    });
  }

  const data = { trash };
  chunks.set(key, data);

  return data;
}

function nearby() {
  const cx = Math.floor(player.x / TILE);
  const cy = Math.floor(player.y / TILE);

  const result = [];

  for (let x = cx - 2; x <= cx + 2; x++) {
    for (let y = cy - 2; y <= cy + 2; y++) {
      result.push(getChunk(x, y));
    }
  }

  if (chunks.size > 90) {
    for (const key of chunks.keys()) {
      const [x, y] = key.split(",").map(Number);

      if (
        Math.abs(x - cx) > 4 ||
        Math.abs(y - cy) > 4
      ) {
        chunks.delete(key);
      }
    }
  }

  return result;
}


// PARTICLES AND COLLECTION EFFECTS 


function spawnEffect(x, y, points = 5) {
  if (points > 0) {
    effects.push({
      type: "text",
      x,
      y: y - 30,
      text: `+${points}`,
      life: 1.1,
      maxLife: 1.1
    });
  }

  for (let i = 0; i < 15; i++) {
    const angle = Math.random() * TAU;
    const speed = 40 + Math.random() * 110;
    const life = 0.5 + Math.random() * 0.6;

    effects.push({
      type: i % 3 === 0
        ? "bubble"
        : "sparkle",

      x,
      y,

      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 35,

      radius: 2 + Math.random() * 5,
      life,
      maxLife: life
    });
  }
}

function updateEffects(dt) {
  for (const e of effects) {
    e.life -= dt;

    if (e.type === "text") {
      e.y -= 42 * dt;
    } else {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vy += 35 * dt;
    }
  }

  effects = effects
    .filter(e => e.life > 0)
    .slice(-250);
}

function drawEffects() {
  ctx.save();

  for (const e of effects) {
    const p = screen(e.x, e.y);

    ctx.globalAlpha = Math.max(
      0,
      e.life / e.maxLife
    );

    if (e.type === "text") {
      ctx.font = "bold 25px Arial";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe66d";
      ctx.shadowColor = "#ffe66d";
      ctx.shadowBlur = 12;
      ctx.fillText(e.text, p.x, p.y);

    } else if (e.type === "bubble") {
      ctx.strokeStyle = "#c8faff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, e.radius, 0, TAU);
      ctx.stroke();

    } else {
      ctx.fillStyle = "#ffe57b";
      ctx.beginPath();
      ctx.arc(p.x, p.y, e.radius, 0, TAU);
      ctx.fill();
    }
  }

  ctx.restore();
}


// SPEED BOOST


function spawnBoost() {
  if (
    pendingBoosts <= 0 ||
    boostPickup ||
    boostTime > 0
  ) return;

  pendingBoosts--;

  boostPickup = {
    x: player.x +
      (player.facing >= 0 ? 160 : -160),
    y: player.y - 45
  };

  notify("⚡ ×2 SPEED appeared!");
}

function collectBoost() {
  if (!boostPickup) return;

  const p = boostPickup;

  boostPickup = null;
  boostTime = BOOST_DURATION;

  spawnEffect(p.x, p.y, 0);
  playSound("boost");

  notify("⚡ ×2 SPEED ACTIVATED!");
}

function updateBoost(dt) {
  if (boostTime <= 0) return;

  boostTime = Math.max(
    0,
    boostTime - dt
  );

  if (boostTime === 0) {
    notify("⚡ Boost finished!");
    spawnBoost();
  }
}


// TREASURE BOX


function spawnTreasure() {
  if (
    pendingTreasures <= 0 ||
    treasure ||
    puzzleOpen
  ) return;

  pendingTreasures--;

  treasure = {
    x: player.x +
      (player.facing >= 0 ? 180 : -180),
    y: player.y + 70
  };

  notify("🎁 Treasure Box appeared!");
}

function addPoints(points) {
  if (points <= 0) return;

  score += points;

  if (score >= SUBMARINE_SCORE && !submarineTriggered) {
    submarineTriggered = true;
    submarine = {
      x: -140,
      y: H * 0.22,
      phase: "arriving",
      cooldown: 0,
      shots: []
    };
    notify("🚤 Submarine incoming! It's targeting your fish.", 4000);
  }

  while (score >= nextBoost) {
    pendingBoosts++;
    nextBoost += 100;
  }

  while (score >= nextTreasure) {
    pendingTreasures++;
    nextTreasure += 200;
  }

  spawnBoost();
  spawnTreasure();

  updateHUD();
}



// FISH API PUZZLE

function showFallbackPuzzle() {
  puzzleAnswer =
    3 + Math.floor(Math.random() * 7);

  $("fishPuzzle").textContent =
    Array(puzzleAnswer).fill("🐟").join(" ");

  $("puzzleMessage").textContent =
    "Offline fish counting puzzle";
}

async function openPuzzle() {
  puzzleOpen = true;
  puzzleClosing = false;
  puzzleAnswer = null;

  const requestId = ++puzzleRequest;

  $("answer").value = "";
  $("fishPuzzle").textContent = "🐟";

  $("puzzleMessage").textContent =
    "Loading Fish API puzzle...";

  $("puzzleOverlay").classList.remove("hidden");

  try {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      8000
    );

    let response;

    try {
      response = await fetch(
        "/api/fish-puzzle",
        {
          signal: controller.signal,
          cache: "no-store"
        }
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new Error("Fish API unavailable");
    }

    const data = await response.json();

    if (
      typeof data.question !== "string" ||
      !Number.isInteger(Number(data.fish)) ||
      Number(data.fish) < 0
    ) {
      throw new Error("Invalid Fish API data");
    }

    const url = new URL(data.question);

    // Both API image domains are supported
    const allowedDomains = [
      "marcconrad.com",
      "www.marcconrad.com",
      "sanfoh.com",
      "www.sanfoh.com"
    ];

    if (
      url.protocol !== "https:" ||
      !allowedDomains.includes(url.hostname)
    ) {
      throw new Error("Unexpected puzzle image URL");
    }

    const img = new Image();

    img.alt = "Fish API Puzzle";
    img.style.maxWidth = "100%";
    img.style.maxHeight = "220px";
    img.style.objectFit = "contain";

    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url.href;
    });

    if (
      requestId !== puzzleRequest ||
      !puzzleOpen
    ) return;

    puzzleAnswer = Number(data.fish);

    $("fishPuzzle").replaceChildren(img);

    $("puzzleMessage").textContent =
      "Count the fish and enter your answer!";

  } catch (error) {
    if (
      requestId !== puzzleRequest ||
      !puzzleOpen
    ) return;

    console.warn("Fish API error:", error);
    showFallbackPuzzle();
  }
}

function submitPuzzle() {
  if (
    !puzzleOpen ||
    puzzleClosing ||
    puzzleAnswer === null
  ) return;

  const raw = $("answer").value.trim();
  const answer = Number(raw);

  if (
    raw === "" ||
    !Number.isInteger(answer) ||
    answer < 0
  ) {
    $("puzzleMessage").textContent =
      "Enter a valid number";
    return;
  }

  if (answer === puzzleAnswer) {
    puzzleClosing = true;

    $("puzzleMessage").textContent =
      "Correct! +50 points 🎉";

    playSound("success");

    spawnEffect(
      player.x,
      player.y,
      TREASURE_REWARD
    );

    // Award 50 points
    addPoints(TREASURE_REWARD);

    // ====================================
    // INCREASE KILLER FISH AFTER TREASURE
    // ====================================

    completedTreasures++;
    const reachedNewLevel = level < 3;

    if (reachedNewLevel) {
      level++;
      $("newLevel").textContent = level;
    }

    updateHUD();

    const killerFishCount =
      completedTreasures * 2;

    // Wait until puzzle closes to spawn
    puzzleTimer = setTimeout(() => {
      puzzleTimer = null;

      $("puzzleOverlay").classList.add("hidden");

      puzzleOpen = false;
      puzzleClosing = false;

      spawnKillerFish(killerFishCount);
      spawnTreasure();

      if (reachedNewLevel) {
        paused = true;
        $("levelUpOverlay").classList.remove("hidden");
        updateHUD();
      }

    }, 800);

  } else {
    playSound("wrong");

    $("puzzleMessage").textContent =
      "Wrong answer! Try again.";
  }
}


// MYSQL SCORE SAVING


async function saveGameScore() {
  try {

    const response = await fetch("/api/scores", {

      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        score: score,
        treasure_box: completedTreasures
      })

    });

    const data = await response.json();

    if (response.ok && data.success) {
      console.log("Score saved to MySQL!");
    } else {
      console.error("Score not saved:", data.message);
    }

  } catch (error) {

    console.error("Database connection error:", error);

  }
}

// ==========================================
// MAIN GAME UPDATE
// ==========================================

function update(dt, time) {
  if (!running || paused || puzzleOpen) return;

  const targetX =
    pointerX - W / 2 + camera.x;

  const targetY =
    pointerY - H / 2 + camera.y;

  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);

  const speed = boostTime > 0
    ? BOOST_SPEED
    : NORMAL_SPEED;

  if (dist > 5) {
    const move = Math.min(
      dist,
      speed * dt
    );

    player.x += dx / dist * move;
    player.y += dy / dist * move;

    const desiredAngle = Math.atan2(dy, dx);

    const diff = Math.atan2(
      Math.sin(desiredAngle - player.angle),
      Math.cos(desiredAngle - player.angle)
    );

    player.angle += diff * Math.min(1, dt * 8);

    if (Math.abs(dx) > 3) {
      player.facing = dx > 0 ? 1 : -1;
    }
  }

  camera.x +=
    (player.x - camera.x) *
    Math.min(1, dt * 3.5);

  camera.y +=
    (player.y - camera.y) *
    Math.min(1, dt * 3.5);

  updateSeaAnimals(dt, time);
  updateBoost(dt);
  updateEffects(dt);

  invincible = Math.max(
    0,
    invincible - dt
  );

  // Garbage collection
  for (const chunk of nearby()) {
    for (const g of chunk.trash) {
      if (
        !collected.has(g.id) &&
        distance(player, g) < 42
      ) {
        collected.add(g.id);

        addPoints(5);
        spawnEffect(g.x, g.y, 5);
        playSound("collect");
      }
    }
  }

  // Speed pickup
  if (
    boostPickup &&
    distance(player, boostPickup) < 60
  ) {
    collectBoost();
  }

  // Treasure pickup
  if (
    treasure &&
    distance(player, treasure) < 65
  ) {
    const p = treasure;

    treasure = null;

    spawnEffect(p.x, p.y, 0);
    playSound("treasure");

    openPuzzle();
  }

  // Multiple killer fish
  if (!puzzleOpen) {
    updateSubmarine(dt);
    if (running) updateSharks(dt);
  }

  updateHUD();
}

// OCEAN BACKGROUND


function drawBackground(time) {
  const gradient = ctx.createLinearGradient(
    0, 0, 0, H
  );

  const colors = [
    ["#048bad", "#00344e"],
    ["#057f7a", "#002c3f"],
    ["#06466e", "#001b35"],
    ["#086b81", "#00283e"]
  ][zoneIndex()];

  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(1, colors[1]);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  const img = oceanBackground.complete &&
    oceanBackground.naturalWidth > 0
    ? oceanBackground
    : images.ocean;

  if (img.complete && img.naturalWidth > 0) {

    const scale = Math.max(
      H / img.height,
      W / img.width
    );

    const iw = img.width * scale;
    const ih = img.height * scale;

    const offset = (
      (camera.x * 0.12) % iw + iw
    ) % iw;

    for (
      let x = -offset - iw;
      x < W + iw;
      x += iw
    ) {
      ctx.drawImage(
        img,
        x,
        (H - ih) / 2,
        iw + 1,
        ih
      );
    }
  }

  ctx.fillStyle = ocean.backgroundTint;
  ctx.fillRect(0, 0, W, H);

  // Sunlight rays
  ctx.save();
  ctx.globalCompositeOperation = "screen";

  for (let i = 0; i < 7; i++) {
    const x =
      i * W / 6 +
      Math.sin(time * 0.15 + i) * 35;

    const light = ctx.createLinearGradient(
      x, 0, x + 130, H
    );

    light.addColorStop(
      0,
      "rgba(200,245,255,.13)"
    );

    light.addColorStop(
      1,
      "rgba(200,245,255,0)"
    );

    ctx.fillStyle = light;

    ctx.beginPath();
    ctx.moveTo(x - 20, 0);
    ctx.lineTo(x + 25, 0);
    ctx.lineTo(x + 180, H);
    ctx.lineTo(x - 130, H);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}


// WATER BUBBLES


const waterBubbles = Array.from(
  { length: 110 },
  (_, i) => ({
    x: rand(i, 2) * 3000,
    y: rand(i, 3) * 1800,
    radius: 1 + rand(i, 4) * 3,
    speed: 8 + rand(i, 5) * 22
  })
);

function drawWaterBubbles(time) {
  ctx.save();

  ctx.strokeStyle =
    "rgba(210,250,255,.4)";

  for (const b of waterBubbles) {
    const x = (
      (b.x - camera.x * 0.2) % W + W
    ) % W;

    const y = (
      (b.y - time * b.speed) % H + H
    ) % H;

    ctx.beginPath();
    ctx.arc(x, y, b.radius, 0, TAU);
    ctx.stroke();
  }

  ctx.restore();
}

// ==========================================
// SEABED AND CORAL
// ==========================================

function drawSeabed(time) {
  const floorY = H - 43;

  const sand = ctx.createLinearGradient(
    0, floorY, 0, H
  );

  sand.addColorStop(0, ocean.sand[0]);
  sand.addColorStop(1, ocean.sand[1]);

  ctx.fillStyle = sand;
  ctx.fillRect(0, floorY, W, 43);

  const spacing = 155;

  const start = Math.floor(
    (camera.x - W / 2) / spacing
  ) - 1;

  const count =
    Math.ceil(W / spacing) + 3;

  for (let i = 0; i < count; i++) {
    const index = start + i;

    const x =
      index * spacing - camera.x + W / 2;

    const type = Math.abs(index) % 3 === 0
      ? "coral"
      : "seaweed";

    const size = 90 + rand(index, 3) * 55;

    const w = type === "coral"
      ? size * 1.25
      : size * 0.95;

    const h = type === "coral"
      ? size
      : size * 1.3;

    ctx.save();
    ctx.translate(x, H - 39);

    if (type === "seaweed") {
      const sway =
        Math.sin(time * 1.6 + index) *
        0.035;

      ctx.transform(
        1, 0, sway, 1, 0, 0
      );
    }

    if (ready(type)) {
      ctx.drawImage(
        images[type],
        -w / 2,
        -h,
        w,
        h
      );

    } else {
      ctx.strokeStyle = type === "coral"
        ? "#ed8b81"
        : "#229e77";

      ctx.lineWidth = 8;
      ctx.lineCap = "round";

      for (let j = -2; j <= 2; j++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);

        ctx.quadraticCurveTo(
          j * 14,
          -h * 0.5,
          j * 17,
          -h
        );

        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

// ==========================================
// DRAW GARBAGE
// ==========================================

function drawTrash(g, time) {
  const p = screen(g.x, g.y);

  if (
    p.x < -70 || p.x > W + 70 ||
    p.y < -70 || p.y > H + 70
  ) return;

  ctx.save();

  ctx.translate(
    p.x + Math.sin(time + g.x) * 3,
    p.y + Math.cos(time + g.y) * 4
  );

  ctx.rotate(
    Math.sin(time + g.x) * 0.06
  );

  if (ready(g.type)) {
    ctx.drawImage(
      images[g.type],
      -24, -28, 48, 56
    );

  } else {
    const emoji = {
      bottle: "🧴",
      bag: "🛍️",
      can: "🥫",
      net: "🕸️",
      rope: "🪢",
      wrapper: "🍬"
    };

    ctx.font = "38px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(
      emoji[g.type],
      0,
      0
    );
  }

  ctx.restore();
}

// ==========================================
// DRAW PLAYER AND KILLER FISH
// ==========================================

function drawFish(obj, name, w, h, time) {
  const p = screen(obj.x, obj.y);

  ctx.save();
  ctx.translate(p.x, p.y);

  if (
    obj === player &&
    invincible > 0 &&
    Math.floor(time * 12) % 2 === 0
  ) {
    ctx.globalAlpha = 0.35;
  }

  if (obj.facing < 0) {
    ctx.scale(-1, 1);
  }

  const swim = Math.sin(
    time * (name === "shark" ? 6 : 10)
  );

  ctx.scale(
    1 + swim * 0.025,
    1 - swim * 0.018
  );

  if (ready(name)) {
    ctx.drawImage(
      images[name],
      -w / 2,
      -h / 2,
      w,
      h
    );

  } else {
    ctx.fillStyle = name === "fish"
      ? "#ff9b35"
      : "#738a9c";

    // Body
    ctx.beginPath();

    ctx.ellipse(
      0, 0,
      w * 0.4,
      h * 0.35,
      0, 0, TAU
    );

    ctx.fill();

    // Tail
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, 0);
    ctx.lineTo(-w * 0.65, -h * 0.3);
    ctx.lineTo(-w * 0.65, h * 0.3);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = "white";
    ctx.beginPath();

    ctx.arc(
      w * 0.23,
      -h * 0.08,
      h * 0.085,
      0,
      TAU
    );

    ctx.fill();

    ctx.fillStyle = "#12242d";
    ctx.beginPath();

    ctx.arc(
      w * 0.25,
      -h * 0.08,
      h * 0.045,
      0,
      TAU
    );

    ctx.fill();
  }

  ctx.restore();
}

// ==========================================
// DRAW SPEED BUTTON
// ==========================================

function drawBoostButton(time) {
  if (!boostPickup) return;

  const p = screen(
    boostPickup.x,
    boostPickup.y
  );

  ctx.save();

  ctx.translate(
    p.x,
    p.y + Math.sin(time * 3) * 5
  );

  ctx.shadowBlur = 25;
  ctx.shadowColor = "#ffe45c";
  ctx.fillStyle = "#ffcb23";

  ctx.beginPath();
  ctx.arc(0, 0, 35, 0, TAU);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#fff5aa";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = "bold 23px Arial";
  ctx.fillStyle = "#242424";
  ctx.fillText("×2", 0, 0);

  ctx.font = "bold 13px Arial";
  ctx.fillStyle = "white";
  ctx.fillText("SPEED", 0, 54);

  ctx.restore();
}

// ==========================================
// DRAW TREASURE BOX
// ==========================================

function drawTreasure() {
  if (!treasure) return;

  const p = screen(
    treasure.x,
    treasure.y
  );

  ctx.save();

  ctx.shadowBlur = 28;
  ctx.shadowColor = "#ffd35a";

  if (ready("treasure")) {
    ctx.drawImage(
      images.treasure,
      p.x - 57.5,
      p.y - 45,
      115,
      90
    );

  } else {
    ctx.font = "75px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🧰", p.x, p.y + 25);
  }

  ctx.restore();
}

// ==========================================
// DRAW SPEED GLOW
// ==========================================

function drawBoostGlow(time) {
  if (boostTime <= 0) return;

  const p = screen(
    player.x,
    player.y
  );

  ctx.save();

  const radius = 65 + Math.sin(time * 9) * 3;
  const progress = boostTime / BOOST_DURATION;

  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(
    p.x,
    p.y,
    radius,
    0,
    TAU
  );
  ctx.strokeStyle = "rgba(255, 223, 77, .22)";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(
    p.x,
    p.y,
    radius,
    -Math.PI / 2,
    -Math.PI / 2 + TAU * progress
  );
  ctx.strokeStyle = "rgba(255, 223, 77, .9)";
  ctx.shadowBlur = 20;
  ctx.shadowColor = "#ffe15b";
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();
}

// ==========================================
// MAIN DRAW
// ==========================================

function draw(time) {
  ctx.clearRect(0, 0, W, H);

  drawBackground(time);
  drawWaterBubbles(time);

  // Animated background fishes and turtles
  drawSeaAnimals(time);

  drawSeabed(time);

  // Draw garbage
  for (const chunk of nearby()) {
    for (const g of chunk.trash) {
      if (!collected.has(g.id)) {
        drawTrash(g, time);
      }
    }
  }

  drawBoostButton(time);
  drawTreasure();

  // Draw all killer fish
  for (const shark of sharks) {
    drawFish(
      shark,
      "shark",
      195,
      92,
      time
    );
  }

  // Draw player
  drawFish(
    player,
    "fish",
    115,
    70,
    time
  );

  drawBoostGlow(time);
  drawEffects();
  drawSubmarine(time);

  if (
    hintUntil &&
    performance.now() > hintUntil
  ) {
    hintUntil = 0;

    $("hint").textContent =
      `Collect ${ocean.garbageName} • Avoid sharks • Explore ocean`;
  }
}


// GAME OVER


function endGame() {
  if (!running) return;

  running = false;

  playSound("gameover");

  $("finalScore").textContent = score;

  $("gameOverOverlay").classList.remove(
    "hidden"
  );

  saveGameScore();
}

// ==========================================
// GAME LOOP
// ==========================================

function frame(now) {
  const dt = Math.min(
    (now - lastTime) / 1000,
    0.05
  );

  lastTime = now;

  update(dt, now / 1000);
  draw(now / 1000);

  requestAnimationFrame(frame);
}

// ==========================================
// MOUSE AND TOUCH CONTROLS
// ==========================================

function updatePointer(event) {
  pointerX = event.clientX;
  pointerY = event.clientY;
}

canvas.addEventListener(
  "pointermove",
  updatePointer
);

canvas.addEventListener(
  "pointerdown",
  updatePointer
);

// ==========================================
// BUTTON EVENTS
// ==========================================

$("startBtn").onclick = () => {
  initAudio();

  running = true;
  lastTime = performance.now();

  $("startOverlay").classList.add("hidden");
};

$("pauseBtn").onclick = () => {
  if (!running || puzzleOpen) return;

  paused = !paused;
  updateHUD();
};

$("continueLevelBtn").onclick = () => {
  paused = false;
  $("levelUpOverlay").classList.add("hidden");
  updateHUD();
};

$("homeBtn").onclick = () => {
  location.href = "home.html";
};

$("backBtn").onclick = () => {
  location.href = "home.html";
};

$("restartBtn").onclick = () => {
  initAudio();
  reset();

  running = true;

  $("startOverlay").classList.add("hidden");
};

$("answerBtn").onclick = submitPuzzle;

$("answer").addEventListener(
  "keydown",
  event => {
    if (event.key === "Enter") {
      submitPuzzle();
    }
  }
);

// start game

createSoundButton();
reset();
requestAnimationFrame(frame);

})();


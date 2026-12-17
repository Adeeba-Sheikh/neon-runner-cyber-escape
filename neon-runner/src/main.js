import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import './style.css';
import { soundManager } from './audio.js';
import { CharacterAnimator } from './characterAnimator.js';
import { createEnvironment } from './environment.js';
import { createAssetFactory } from './pickupsAndObstacles.js';

// ==========================================
// DOM REFERENCES
// ==========================================
const gameEl = document.querySelector('#game');
const scoreEl = document.querySelector('#score');
const distanceEl = document.querySelector('#distance');
const coinsEl = document.querySelector('#coins');
const bestScoreEl = document.querySelector('#bestScore');
const menuBestScoreEl = document.querySelector('#menuBestScore');

const startScreen = document.querySelector('#startScreen');
const pauseScreen = document.querySelector('#pauseScreen');
const gameOverScreen = document.querySelector('#gameOverScreen');
const speedFlash = document.querySelector('#speedFlash');

const soundBtn = document.querySelector('#soundBtn');
const pauseBtn = document.querySelector('#pauseBtn');
const startBtn = document.querySelector('#startBtn');
const resumeBtn = document.querySelector('#resumeBtn');
const pauseRestartBtn = document.querySelector('#pauseRestartBtn');
const pauseMenuBtn = document.querySelector('#pauseMenuBtn');
const restartBtn = document.querySelector('#restartBtn');
const gameOverMenuBtn = document.querySelector('#gameOverMenuBtn');

const shieldBadge = document.querySelector('#shieldBadge');
const shieldTimerEl = document.querySelector('#shieldTimer');
const shieldBarEl = document.querySelector('#shieldBar');

const magnetBadge = document.querySelector('#magnetBadge');
const magnetTimerEl = document.querySelector('#magnetTimer');
const magnetBarEl = document.querySelector('#magnetBar');

const boostBadge = document.querySelector('#boostBadge');
const boostTimerEl = document.querySelector('#boostTimer');
const boostBarEl = document.querySelector('#boostBar');

const comboStatusEl = document.querySelector('#comboStatus');
const newRecordBadge = document.querySelector('#newRecordBadge');

// ==========================================
// SCENE, CAMERA & RENDERER
// ==========================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060816);
scene.fog = new THREE.FogExp2(0x070a1c, 0.0155);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  185
);
camera.position.set(0, 4.4, 9.4);
camera.lookAt(0, 1.35, -6.5);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
gameEl.prepend(renderer.domElement);

const clock = new THREE.Clock();
const lanes = [-2.2, 0, 2.2];
const BEST_SCORE_KEY = 'neon_runner_best_score';

const environment = createEnvironment(scene);
const assets = createAssetFactory();
const animator = new CharacterAnimator();

// ==========================================
// PLAYER & POWER-UP AURAS
// ==========================================
const player = new THREE.Group();
const GROUND_Y = 0.02;
player.position.set(0, GROUND_Y, 3.2);
scene.add(player);

// Subtle cyan/magenta rim light so the 3D character stands out clearly
const playerRimLight = new THREE.PointLight(0x45e8ff, 4.5, 6);
playerRimLight.position.set(0, 2.1, 1.6);
player.add(playerRimLight);

// Grounded neon shadow/alignment ring on the track
const groundMarker = new THREE.Mesh(
  new THREE.RingGeometry(0.32, 0.52, 24),
  new THREE.MeshBasicMaterial({
    color: 0x00eaff,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide
  })
);
groundMarker.rotation.x = -Math.PI / 2;
groundMarker.position.set(0, 0.025, 3.2);
scene.add(groundMarker);

// Shield bubble visual
const shieldVisual = new THREE.Group();
const shieldShell = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.05, 1),
  new THREE.MeshBasicMaterial({
    color: 0x00eaff,
    wireframe: true,
    transparent: true,
    opacity: 0.52
  })
);
const shieldGlow = new THREE.Mesh(
  new THREE.SphereGeometry(0.98, 20, 14),
  new THREE.MeshBasicMaterial({
    color: 0x00d8ff,
    transparent: true,
    opacity: 0.14
  })
);
shieldVisual.add(shieldShell, shieldGlow);
shieldVisual.position.y = 1.05;
shieldVisual.visible = false;
player.add(shieldVisual);

// Magnet aura ring
const magnetVisual = new THREE.Mesh(
  new THREE.TorusGeometry(0.92, 0.04, 8, 32),
  new THREE.MeshBasicMaterial({
    color: 0xff38cc,
    transparent: true,
    opacity: 0.72
  })
);
magnetVisual.rotation.x = Math.PI / 2;
magnetVisual.position.y = 0.95;
magnetVisual.visible = false;
player.add(magnetVisual);

// Speed boost aura ring
const boostVisual = new THREE.Mesh(
  new THREE.TorusGeometry(0.76, 0.045, 8, 28),
  new THREE.MeshBasicMaterial({
    color: 0xffd84d,
    transparent: true,
    opacity: 0.78
  })
);
boostVisual.rotation.x = Math.PI / 2;
boostVisual.position.y = 0.35;
boostVisual.visible = false;
player.add(boostVisual);

// Load 3D Female Character GLB
let characterLoaded = false;
const characterLoader = new GLTFLoader();

characterLoader.load(
  '/models/female-runner-animated.glb',
  (gltf) => {
    const character = gltf.scene;

    // Normalize scale & ground contact
    const rawBox = new THREE.Box3().setFromObject(character);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    const targetHeight = 2.05;
    const scale = targetHeight / Math.max(rawSize.y, 0.001);
    character.scale.setScalar(scale);

    const scaledBox = new THREE.Box3().setFromObject(character);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);

    character.position.x -= center.x;
    character.position.z -= center.z;
    character.position.y -= scaledBox.min.y;
    character.rotation.y = Math.PI; // Face -Z down the cyber highway

    character.traverse((obj) => {
      if (obj.isMesh || obj.isSkinnedMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
      }
    });

    player.add(character);
    animator.bindSkeleton(character);
    animator.setState(running ? 'run' : 'idle');
    characterLoaded = true;
  },
  undefined,
  (error) => {
    console.error('Character loading failed:', error);
  }
);

// ==========================================
// GAME STATE
// ==========================================
const POWERUP_DURATIONS = {
  shield: 10,
  magnet: 8,
  boost: 5
};

const obstacles = [];
const pickups = [];
const powerups = [];

let lane = 1;
let targetX = lanes[1];
let verticalVelocity = 0;
let jumping = false;
let sliding = false;
let slideTimer = 0;
let queuedSlide = false;

let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
let running = false;
let paused = false;

let score = 0;
let distance = 0;
let coins = 0;
let bestScore = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
let speed = 18;

let spawnTimer = 0.8;
let pickupTimer = 1.1;
let powerupTimer = 7.5;
let elapsed = 0;

let shieldTime = 0;
let magnetTime = 0;
let boostTime = 0;
let invulnTime = 0;

let combo = 0;
let comboTimer = 0;
let cameraShake = 0;

// ==========================================
// HUD & SOUND UI HELPERS
// ==========================================
function syncSoundButton() {
  const muted = soundManager.isMuted();
  soundBtn.textContent = muted ? '🔇' : '🔊';
  soundBtn.classList.toggle('muted', muted);
  soundBtn.setAttribute('aria-label', muted ? 'Sound Off' : 'Sound On');
}

function updateHUD() {
  const s = Math.floor(score);
  scoreEl.textContent = String(s).padStart(5, '0');
  distanceEl.textContent = `${Math.floor(distance)}m`;
  coinsEl.textContent = String(coins);

  const displayedBest = Math.max(bestScore, s);
  bestScoreEl.textContent = String(displayedBest).padStart(5, '0');
  menuBestScoreEl.textContent = String(bestScore).padStart(5, '0');
}

function updatePowerupHUD() {
  // Shield
  if (shieldTime > 0) {
    shieldBadge.classList.remove('hidden');
    shieldTimerEl.textContent = `${Math.ceil(shieldTime)}s`;
    shieldBarEl.style.width = `${(shieldTime / POWERUP_DURATIONS.shield) * 100}%`;
  } else {
    shieldBadge.classList.add('hidden');
  }

  // Magnet
  if (magnetTime > 0) {
    magnetBadge.classList.remove('hidden');
    magnetTimerEl.textContent = `${Math.ceil(magnetTime)}s`;
    magnetBarEl.style.width = `${(magnetTime / POWERUP_DURATIONS.magnet) * 100}%`;
  } else {
    magnetBadge.classList.add('hidden');
  }

  // Speed Boost
  if (boostTime > 0) {
    boostBadge.classList.remove('hidden');
    boostTimerEl.textContent = `${Math.ceil(boostTime)}s`;
    boostBarEl.style.width = `${(boostTime / POWERUP_DURATIONS.boost) * 100}%`;
    speedFlash.classList.remove('hidden');
  } else {
    boostBadge.classList.add('hidden');
    speedFlash.classList.add('hidden');
  }

  if (combo > 1) {
    comboStatusEl.classList.remove('hidden');
    comboStatusEl.textContent = `${Math.min(combo, 5)}x COIN COMBO`;
  } else {
    comboStatusEl.classList.add('hidden');
  }
}

function clearWorldEntities() {
  for (const o of obstacles) scene.remove(o.group);
  for (const p of pickups) scene.remove(p);
  for (const p of powerups) scene.remove(p.group);
  obstacles.length = 0;
  pickups.length = 0;
  powerups.length = 0;
}

// ==========================================
// GAME FLOW
// ==========================================
function resetGame() {
  clearWorldEntities();

  lane = 1;
  targetX = lanes[1];
  player.position.set(0, GROUND_Y, 3.2);
  groundMarker.position.x = 0;

  verticalVelocity = 0;
  jumping = false;
  sliding = false;
  slideTimer = 0;
  queuedSlide = false;

  score = 0;
  distance = 0;
  coins = 0;
  speed = 18;

  spawnTimer = 0.9;
  pickupTimer = 1.2;
  powerupTimer = 7.5;
  elapsed = 0;

  shieldTime = 0;
  magnetTime = 0;
  boostTime = 0;
  invulnTime = 0;

  combo = 0;
  comboTimer = 0;
  cameraShake = 0;

  shieldVisual.visible = false;
  magnetVisual.visible = false;
  boostVisual.visible = false;

  updateHUD();
  updatePowerupHUD();
}

function startGame() {
  soundManager.ensureContext();
  resetGame();

  startScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');

  mode = 'playing';
  running = true;
  paused = false;
  pauseBtn.style.visibility = 'visible';

  animator.setState('run');
  soundManager.startMusic();
  clock.getDelta();
}

function returnToMenu() {
  resetGame();
  mode = 'menu';
  running = false;
  paused = false;
  pauseBtn.style.visibility = 'hidden';

  pauseScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');

  animator.setState('idle');
  soundManager.stopMusic();
  updateHUD();
}

function endGame() {
  mode = 'gameover';
  running = false;
  paused = false;
  pauseBtn.style.visibility = 'hidden';

  soundManager.stopMusic();
  soundManager.playCollision();
  cameraShake = 0.45;
  animator.setState('crash');
  environment.spawnBurst(
    new THREE.Vector3(player.position.x, player.position.y + 1, player.position.z),
    0xff2ec7,
    18,
    1.4
  );

  const finalScoreVal = Math.floor(score);
  const isNewRecord = finalScoreVal > bestScore;
  if (isNewRecord) {
    bestScore = finalScoreVal;
    localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
  }

  document.querySelector('#finalScore').textContent = finalScoreVal;
  document.querySelector('#finalBestScore').textContent = bestScore;
  document.querySelector('#finalDistance').textContent = `${Math.floor(distance)}m`;
  document.querySelector('#finalCoins').textContent = coins;
  newRecordBadge.classList.toggle('hidden', !isNewRecord);

  updateHUD();
  gameOverScreen.classList.remove('hidden');
}

function togglePause() {
  if (mode !== 'playing' && mode !== 'paused') return;

  paused = !paused;
  mode = paused ? 'paused' : 'playing';
  pauseScreen.classList.toggle('hidden', !paused);

  if (paused) {
    soundManager.stopMusic();
  } else {
    soundManager.startMusic();
    clock.getDelta();
  }
}

// ==========================================
// PLAYER CONTROLS
// ==========================================
function moveLane(dir) {
  if (!running || paused) return;
  const nextLane = THREE.MathUtils.clamp(lane + dir, 0, 2);
  if (nextLane !== lane) {
    lane = nextLane;
    targetX = lanes[lane];
    soundManager.playLaneSwitch();
  }
}

function jump() {
  if (!running || paused || jumping) return;

  if (sliding) {
    sliding = false;
    slideTimer = 0;
  }
  queuedSlide = false;
  jumping = true;
  verticalVelocity = 10.4;
  animator.setState('jump');
  soundManager.playJump();
}

function slide() {
  if (!running || paused) return;

  if (jumping) {
    // Fast-fall + queue slide on landing for snappy pro-runner feel
    verticalVelocity = Math.min(verticalVelocity, -15);
    queuedSlide = true;
    return;
  }

  if (sliding) return;
  sliding = true;
  slideTimer = 0.72;
  animator.setState('slide');
  soundManager.playSlide();
  environment.spawnBurst(
    new THREE.Vector3(player.position.x, 0.15, player.position.z + 0.3),
    0x00eaff,
    6,
    0.6
  );
}

function stopSlide() {
  sliding = false;
  if (running && !jumping) {
    animator.setState('run');
  }
}

// ==========================================
// INPUT LISTENERS
// ==========================================
window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
    e.preventDefault();
  }
  if (e.repeat) return;

  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') moveLane(-1);
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') moveLane(1);
  if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w' || e.key === ' ') jump();
  if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') slide();
  if (e.key === 'Escape' && (mode === 'playing' || mode === 'paused')) togglePause();
  if (e.key.toLowerCase() === 'm') {
    soundManager.toggleMute();
    syncSoundButton();
  }
});

soundBtn.addEventListener('click', () => {
  soundManager.toggleMute();
  syncSoundButton();
});
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);
resumeBtn.addEventListener('click', togglePause);
pauseRestartBtn.addEventListener('click', startGame);
pauseMenuBtn.addEventListener('click', returnToMenu);
gameOverMenuBtn.addEventListener('click', returnToMenu);

// Touch swipe controls
let touchStart = null;
renderer.domElement.addEventListener(
  'touchstart',
  (e) => {
    const t = e.changedTouches[0];
    touchStart = { x: t.clientX, y: t.clientY };
  },
  { passive: true }
);

renderer.domElement.addEventListener(
  'touchend',
  (e) => {
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;

    if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) {
      if (Math.abs(dx) > Math.abs(dy)) {
        moveLane(dx > 0 ? 1 : -1);
      } else if (dy < 0) {
        jump();
      } else {
        slide();
      }
    }
    touchStart = null;
  },
  { passive: true }
);

// ==========================================
// SPAWNING & COLLISIONS
// ==========================================
function addObstacle(laneIdx, z, type) {
  const obs = assets.createObstacle(lanes[laneIdx], z, type);
  scene.add(obs.group);
  obstacles.push(obs);
}

function addCoin(laneIdx, z, y = 1.08) {
  const coin = assets.createCoin(lanes[laneIdx], z, y);
  scene.add(coin);
  pickups.push(coin);
}

function spawnWave() {
  const types = ['barrier', 'overhead', 'block'];
  const laneA = Math.floor(Math.random() * 3);
  const typeA = types[Math.floor(Math.random() * types.length)];
  addObstacle(laneA, -66, typeA);

  // Escalating pattern: after 16s, sometimes block a second lane while keeping >= 1 safe path
  if (elapsed > 16 && Math.random() < Math.min(0.45, (elapsed - 16) * 0.012)) {
    const laneB = (laneA + 1 + Math.floor(Math.random() * 2)) % 3;
    const typeB = types[Math.floor(Math.random() * 2)]; // barrier or overhead so player always has options
    addObstacle(laneB, -66, typeB);
  }

  // Coin trails & jump arcs
  if (typeA === 'barrier' && Math.random() > 0.45) {
    // Rewarding jump arc directly over the barrier
    for (let i = -2; i <= 2; i++) {
      const arcY = 1.15 + (1 - (i * i) / 5) * 1.1;
      addCoin(laneA, -66 + i * 2.1, arcY);
    }
  } else if (Math.random() > 0.35) {
    const safeLane = (laneA + 1 + Math.floor(Math.random() * 2)) % 3;
    for (let i = 0; i < 4; i++) {
      addCoin(safeLane, -56 - i * 2.6, 1.08);
    }
  }
}

function spawnPowerup() {
  const types = ['shield', 'magnet', 'boost'];
  const type = types[Math.floor(Math.random() * types.length)];
  const pickLane = Math.floor(Math.random() * 3);
  const pu = assets.createPowerup(lanes[pickLane], -64, type);
  scene.add(pu.group);
  powerups.push(pu);
}

function activatePowerup(type) {
  if (type === 'shield') {
    shieldTime = POWERUP_DURATIONS.shield;
    shieldVisual.visible = true;
    environment.spawnBurst(
      new THREE.Vector3(player.position.x, player.position.y + 1, player.position.z),
      0x00eaff,
      14
    );
  } else if (type === 'magnet') {
    magnetTime = POWERUP_DURATIONS.magnet;
    magnetVisual.visible = true;
    environment.spawnBurst(
      new THREE.Vector3(player.position.x, player.position.y + 1, player.position.z),
      0xff38cc,
      14
    );
  } else if (type === 'boost') {
    boostTime = POWERUP_DURATIONS.boost;
    boostVisual.visible = true;
    environment.spawnBurst(
      new THREE.Vector3(player.position.x, player.position.y + 1, player.position.z),
      0xffd84d,
      14
    );
  }

  soundManager.playPowerup(type);
  updatePowerupHUD();
}

function collidesWithObstacle(o) {
  const closeZ = Math.abs(o.group.position.z - player.position.z) < 0.88;
  const sameLane = Math.abs(o.group.position.x - player.position.x) < 0.82;
  if (!closeZ || !sameLane) return false;

  if (o.type === 'overhead') return !sliding;
  if (o.type === 'barrier') return !jumping || player.position.y < 0.92;
  return !jumping || player.position.y < 1.68;
}

function collectCoin(index) {
  const coin = pickups[index];
  environment.spawnBurst(coin.position.clone(), 0xffe066, 7, 0.7);
  scene.remove(coin);
  pickups.splice(index, 1);

  coins++;
  combo++;
  comboTimer = 3.2;

  const multiplier = Math.min(combo, 5);
  score += 12 * multiplier;
  soundManager.playCoin(combo);

  updateHUD();
  updatePowerupHUD();
}

// ==========================================
// MAIN LOOP
// ==========================================
syncSoundButton();
pauseBtn.style.visibility = 'hidden';
updateHUD();
updatePowerupHUD();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.04);

  if (running && !paused) {
    elapsed += dt;

    // Progressive difficulty curve
    speed = Math.min(34, 18 + elapsed * 0.24);
    const boostMult = boostTime > 0 ? 1.45 : 1;
    const worldSpeed = speed * boostMult;
    soundManager.setIntensity((speed - 18) / 16 + (boostTime > 0 ? 0.35 : 0));

    // Power-up countdowns
    shieldTime = Math.max(0, shieldTime - dt);
    magnetTime = Math.max(0, magnetTime - dt);
    boostTime = Math.max(0, boostTime - dt);
    invulnTime = Math.max(0, invulnTime - dt);

    shieldVisual.visible = shieldTime > 0;
    magnetVisual.visible = magnetTime > 0;
    boostVisual.visible = boostTime > 0;

    // Distance & score accumulation
    distance += worldSpeed * dt * 0.65;
    score += dt * worldSpeed * (boostTime > 0 ? 2.1 : 1.4);

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 0;
    }

    updateHUD();
    updatePowerupHUD();

    // Smooth lateral lane interpolation + banking lean
    const prevX = player.position.x;
    player.position.x += (targetX - player.position.x) * Math.min(1, dt * 14);
    const lateralVel = (player.position.x - prevX) / Math.max(dt, 0.001);
    animator.setLaneLean(THREE.MathUtils.clamp(-lateralVel * 0.09, -0.5, 0.5));
    groundMarker.position.x = player.position.x;

    // Vertical jump physics
    if (jumping) {
      player.position.y += verticalVelocity * dt;
      verticalVelocity -= 26 * dt;

      if (player.position.y <= GROUND_Y) {
        player.position.y = GROUND_Y;
        jumping = false;
        verticalVelocity = 0;
        if (queuedSlide) {
          queuedSlide = false;
          slide();
        } else {
          animator.setState('run');
        }
      }
    }

    // Slide timer
    if (sliding) {
      slideTimer -= dt;
      if (slideTimer <= 0) stopSlide();
    }

    // Ground shadow marker scales inversely with height
    const heightScale = Math.max(0.55, 1 - (player.position.y - GROUND_Y) * 0.22);
    groundMarker.scale.setScalar(heightScale);

    // Aura animations
    if (shieldVisual.visible) {
      shieldVisual.rotation.y += dt * 1.8;
      shieldVisual.rotation.x += dt * 0.7;
    }
    if (magnetVisual.visible) {
      magnetVisual.rotation.z += dt * 3.5;
      magnetVisual.scale.setScalar(1 + Math.sin(elapsed * 8) * 0.08);
    }
    if (boostVisual.visible) {
      boostVisual.rotation.z -= dt * 5;
      boostVisual.scale.setScalar(1 + Math.sin(elapsed * 14) * 0.12);
    }

    // Environment scrolling & particles
    environment.update(dt, worldSpeed, elapsed, boostTime > 0);

    // Spawn waves
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnWave();
      spawnTimer = Math.max(0.88, 1.55 - elapsed * 0.0065) + Math.random() * 0.32;
    }

    // Obstacle updates & collisions
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.group.position.z += worldSpeed * dt;

      if (invulnTime <= 0 && collidesWithObstacle(o)) {
        if (shieldTime > 0) {
          shieldTime = 0;
          invulnTime = 0.55;
          shieldVisual.visible = false;
          cameraShake = 0.28;

          environment.spawnBurst(
            new THREE.Vector3(o.group.position.x, 1.0, o.group.position.z),
            0x00eaff,
            18,
            1.3
          );
          soundManager.playShieldBreak();

          scene.remove(o.group);
          obstacles.splice(i, 1);
          updatePowerupHUD();
          continue;
        }

        endGame();
        break;
      }

      if (o.group.position.z > 13) {
        scene.remove(o.group);
        obstacles.splice(i, 1);
      }
    }

    if (running) {
      // Bonus coin streams
      pickupTimer -= dt;
      if (pickupTimer <= 0) {
        const pickLane = Math.floor(Math.random() * 3);
        for (let i = 0; i < 5; i++) {
          addCoin(pickLane, -52 - i * 2.4, 1.08);
        }
        pickupTimer = 2.6 + Math.random() * 1.4;
      }

      // Power-up spawns
      powerupTimer -= dt;
      if (powerupTimer <= 0) {
        spawnPowerup();
        powerupTimer = 11.5 + Math.random() * 6.5;
      }

      // Update coins + Magnet attraction
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i];
        p.position.z += worldSpeed * dt;
        p.rotation.y += dt * 3.4;

        if (
          magnetTime > 0 &&
          p.position.z > -16 &&
          p.position.z < player.position.z + 2
        ) {
          p.position.x += (player.position.x - p.position.x) * Math.min(1, dt * 11);
          p.position.y += ((player.position.y + 1.05) - p.position.y) * Math.min(1, dt * 11);
          p.position.z += (player.position.z - p.position.z) * Math.min(1, dt * 4);
        }

        const closeZ = Math.abs(p.position.z - player.position.z) < 0.95;
        const closeX = Math.abs(p.position.x - player.position.x) < 0.85;
        const closeY = Math.abs(p.position.y - (player.position.y + 1.0)) < 1.35;

        if (closeZ && closeX && closeY) {
          collectCoin(i);
          continue;
        }

        if (p.position.z > 13) {
          scene.remove(p);
          pickups.splice(i, 1);
        }
      }

      // Update power-ups
      for (let i = powerups.length - 1; i >= 0; i--) {
        const p = powerups[i];
        p.group.position.z += worldSpeed * dt;
        p.group.rotation.y += dt * 2.6;
        p.ring1.rotation.z += dt * 2.2;
        p.ring2.rotation.x += dt * 2.8;
        p.group.position.y = 1.25 + Math.sin(elapsed * 4.5 + i) * 0.14;

        const closeZ = Math.abs(p.group.position.z - player.position.z) < 1.05;
        const closeX = Math.abs(p.group.position.x - player.position.x) < 1.0;

        if (closeZ && closeX) {
          activatePowerup(p.type);
          scene.remove(p.group);
          powerups.splice(i, 1);
          continue;
        }

        if (p.group.position.z > 13) {
          scene.remove(p.group);
          powerups.splice(i, 1);
        }
      }
    }
  } else if (mode === 'menu') {
    // Gentle atmospheric motion in main menu background
    elapsed += dt;
    environment.update(dt, 6.5, elapsed, false);
  } else if (mode === 'gameover') {
    environment.updateParticles(dt);
  }

  // Update character skeleton animation (except when paused)
  if (!paused) {
    animator.update(dt, {
      speedFactor: (speed / 18) * (boostTime > 0 ? 1.25 : 1),
      onFootstep:
        running && !jumping && !sliding
          ? () => {
              soundManager.playFootstep();
            }
          : null
    });
  }

  // Smooth third-person camera follow + dynamic boost FOV + collision shake
  const targetFov = boostTime > 0 && running ? 68 : 60;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
    camera.updateProjectionMatrix();
  }

  cameraShake = Math.max(0, cameraShake - dt * 1.4);
  const shakeX = cameraShake > 0 ? (Math.random() - 0.5) * cameraShake : 0;
  const shakeY = cameraShake > 0 ? (Math.random() - 0.5) * cameraShake : 0;

  const camTargetX = player.position.x * 0.42;
  camera.position.x += (camTargetX - camera.position.x) * Math.min(1, dt * 8);
  camera.position.y = 4.35 + (player.position.y - GROUND_Y) * 0.35 + shakeY;
  camera.position.x += shakeX;
  camera.lookAt(player.position.x * 0.3, 1.35 + (player.position.y - GROUND_Y) * 0.25, -6.5);

  renderer.render(scene, camera);
}

animate();

// ==========================================
// RESIZE HANDLER
// ==========================================
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
});

// Expose read-only inspection helper for verification
window.__NEON_RUNNER__ = {
  getState: () => ({
    mode,
    running,
    paused,
    characterLoaded,
    animState: animator.state,
    lane,
    playerPos: {
      x: Number(player.position.x.toFixed(2)),
      y: Number(player.position.y.toFixed(2)),
      z: Number(player.position.z.toFixed(2))
    },
    score: Math.floor(score),
    distance: Math.floor(distance),
    coins,
    bestScore,
    speed: Number(speed.toFixed(2)),
    powerups: { shieldTime, magnetTime, boostTime },
    muted: soundManager.isMuted(),
    obstacleCount: obstacles.length,
    pickupCount: pickups.length
  })
};

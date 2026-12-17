
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import './style.css';

// ==========================================
// NEON RUNNER - POWER-UP UPDATE
// ==========================================

const game = document.querySelector('#game');
const scoreEl = document.querySelector('#score');
const coinsEl = document.querySelector('#coins');
const startScreen = document.querySelector('#startScreen');
const pauseScreen = document.querySelector('#pauseScreen');
const gameOverScreen = document.querySelector('#gameOverScreen');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070817);
scene.fog = new THREE.Fog(0x070817, 22, 100);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(0, 5.2, 10.5);
camera.lookAt(0, 1.2, -5);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

game.prepend(renderer.domElement);

const clock = new THREE.Clock();
const lanes = [-2.2, 0, 2.2];

const mat = (color, emissive = 0x000000, intensity = 0) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: intensity,
    roughness: 0.65,
    metalness: 0.18
  });

const cyan = mat(0x00dfff, 0x00cfff, 2.1);
const pink = mat(0xff36c7, 0xff16bd, 1.8);
const yellow = mat(0xffd84d, 0xffb700, 1.5);
const roadMat = mat(0x11152a);
const white = mat(0xe9f5ff);

// POWER-UP MATERIALS
const shieldMat = mat(0x24eaff, 0x00dfff, 3);
const magnetMat = mat(0xff36c7, 0xff16bd, 3);
const boostMat = mat(0xffd84d, 0xffb700, 3);

// ==========================================
// LIGHTING
// ==========================================

scene.add(new THREE.HemisphereLight(0x8daaff, 0x16102c, 1.45));

const keyLight = new THREE.DirectionalLight(0xb4c9ff, 1.7);
keyLight.position.set(-5, 12, 7);
keyLight.castShadow = true;
scene.add(keyLight);

const cyanLight = new THREE.PointLight(0x00dfff, 18, 30);
cyanLight.position.set(-5, 5, -8);
scene.add(cyanLight);

const pinkLight = new THREE.PointLight(0xff20c8, 14, 28);
pinkLight.position.set(5, 4, -18);
scene.add(pinkLight);

// ==========================================
// ROAD
// ==========================================

const road = new THREE.Mesh(
  new THREE.BoxGeometry(7.4, 0.25, 150),
  roadMat
);

road.position.set(0, -0.18, -48);
road.receiveShadow = true;
scene.add(road);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(250, 220),
  mat(0x080b1a)
);

floor.rotation.x = -Math.PI / 2;
floor.position.set(0, -0.34, -45);
scene.add(floor);

const laneLines = [];

for (const x of [-1.1, 1.1]) {
  const line = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.025, 150),
    cyan
  );
  line.position.set(x, -0.035, -48);
  scene.add(line);
}

for (const x of [-3.72, 3.72]) {
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.08, 150),
    pink
  );
  edge.position.set(x, 0, -48);
  scene.add(edge);
}

for (let z = 8; z > -120; z -= 8) {
  const dash = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.035, 2.1),
    cyan
  );
  dash.position.set(0, 0, z);
  scene.add(dash);
  laneLines.push(dash);
}

// ==========================================
// PLAYER
// ==========================================

const player = new THREE.Group();
scene.add(player);
player.position.set(0, 0.12, 3.2);

// ANIMATED FEMALE CHARACTER
let characterMixer = null;
let characterActions = {};
let activeCharacterAction = null;
let characterRig = {};
let characterBaseRotations = {};
let characterRunTime = 0;

function updateCharacterRunAnimation(dt) {
    if (!characterRig.mixamorigHips) return;

    const bones = characterRig;
    characterRunTime += dt * 10;

    const swing = Math.sin(characterRunTime) * 0.45;
    const bounce = Math.abs(Math.sin(characterRunTime * 2)) * 0.035;

    // Reset bones to their original pose every frame
    for (const name in bones) {
        const bone = bones[name];
        const base = characterBaseRotations[name];

        if (base) {
            bone.rotation.copy(base);
        }
    }

    const hips = bones.mixamorigHips;
    const spine = bones.mixamorigSpine;
    const spine1 = bones.mixamorigSpine1;
    const spine2 = bones.mixamorigSpine2;

    const leftArm = bones.mixamorigLeftArm;
    const rightArm = bones.mixamorigRightArm;
    const leftForeArm = bones.mixamorigLeftForeArm;
    const rightForeArm = bones.mixamorigRightForeArm;

    const leftLeg = bones.mixamorigLeftUpLeg;
    const rightLeg = bones.mixamorigRightUpLeg;
    const leftKnee = bones.mixamorigLeftLeg;
    const rightKnee = bones.mixamorigRightLeg;

    if (running && !paused && !sliding && !jumping) {
        if (leftArm) leftArm.rotation.x += swing;
        if (rightArm) rightArm.rotation.x -= swing;

        if (leftForeArm) leftForeArm.rotation.x -= 0.15;
        if (rightForeArm) rightForeArm.rotation.x -= 0.15;

        if (leftLeg) leftLeg.rotation.x -= swing;
        if (rightLeg) rightLeg.rotation.x += swing;

        if (hips) hips.position.y += bounce;
    }

    // Jump pose
    if (jumping) {
        if (leftArm) leftArm.rotation.x -= 0.8;
        if (rightArm) rightArm.rotation.x -= 0.8;

        if (leftLeg) leftLeg.rotation.x -= 0.35;
        if (rightLeg) rightLeg.rotation.x -= 0.35;
    }

    // Crouching slide pose
    if (sliding) {
        if (hips) hips.rotation.x -= 0.35;
        if (spine) spine.rotation.x += 0.25;
        if (spine1) spine1.rotation.x += 0.15;
        if (spine2) spine2.rotation.x += 0.10;

        if (leftLeg) leftLeg.rotation.x += 0.85;
        if (rightLeg) rightLeg.rotation.x += 0.85;

        if (leftKnee) leftKnee.rotation.x -= 0.65;
        if (rightKnee) rightKnee.rotation.x -= 0.65;

        if (leftArm) leftArm.rotation.x -= 0.3;
        if (rightArm) rightArm.rotation.x -= 0.3;
    }
}

function playCharacterAnimation(name) {
    const nextAction = characterActions[name];

    if (!nextAction || activeCharacterAction === nextAction) return;

    if (activeCharacterAction) {
        activeCharacterAction.fadeOut(0.2);
    }

    nextAction.reset();
    nextAction.fadeIn(0.2);
    nextAction.play();

    activeCharacterAction = nextAction;
}

const characterLoader = new GLTFLoader();


characterLoader.load(
    '/models/female-runner-animated.glb',
    (gltf) => {
        const character = gltf.scene;

        const box = new THREE.Box3().setFromObject(character);
        const size = new THREE.Vector3();
        box.getSize(size);

        const targetHeight = 2.15;
        const scale = targetHeight / size.y;

        character.scale.setScalar(scale);

        const scaledBox = new THREE.Box3().setFromObject(character);
        character.position.y -= scaledBox.min.y;
        character.rotation.y = Math.PI;

        character.traverse((obj) => {
            if (obj.isSkinnedMesh) {
                obj.skeleton.bones.forEach((bone) => {
                    characterRig[bone.name] = bone;
                    characterBaseRotations[bone.name] = bone.rotation.clone();
                });
            }
        });

        console.log("Character rig ready:", Object.keys(characterRig));

        player.add(character);

        characterMixer = new THREE.AnimationMixer(character);

        gltf.animations.forEach((clip) => {
            const action = characterMixer.clipAction(clip);

            if (['Jump', 'Slide'].includes(clip.name)) {
                action.setLoop(THREE.LoopOnce);
                action.clampWhenFinished = true;
            }

            characterActions[clip.name] = action;
        });

        playCharacterAnimation(running ? 'Sprint' : 'Idle');

        console.log(
            "Female character loaded!",
            gltf.animations.map((a) => a.name)
        );
    }
);


    undefined,

    (error) => {
        console.error('Character loading failed:', error);
    }
);
// SHIELD VISUAL
const shieldVisual = new THREE.Mesh(
  new THREE.SphereGeometry(0.95, 24, 16),
  new THREE.MeshBasicMaterial({
    color: 0x00dfff,
    wireframe: true,
    transparent: true,
    opacity: 0.5
  })
);

shieldVisual.position.y = 1.05;
shieldVisual.visible = false;
player.add(shieldVisual);

// ==========================================
// POWER-UP HUD
// ==========================================

const powerupHUD = document.createElement('div');
powerupHUD.id = 'powerupStatus';

powerupHUD.innerHTML = `
  <div id="powerupName">READY</div>
  <div class="powerup-track">
    <div id="powerupBar"></div>
  </div>
  <div id="comboStatus"></div>
`;

game.appendChild(powerupHUD);

const powerupName = document.querySelector('#powerupName');
const powerupBar = document.querySelector('#powerupBar');
const comboStatus = document.querySelector('#comboStatus');

function updatePowerupHUD() {
  let name = 'READY';
  let remaining = 0;
  let duration = 1;

  if (shieldTime > 0) {
    name = '🛡 SHIELD ACTIVE';
    remaining = shieldTime;
    duration = 10;
  } else if (magnetTime > 0) {
    name = '🧲 MAGNET ACTIVE';
    remaining = magnetTime;
    duration = 8;
  } else if (boostTime > 0) {
    name = '⚡ SPEED BOOST';
    remaining = boostTime;
    duration = 5;
  }

  powerupName.textContent = name;
  powerupBar.style.width = `${(remaining / duration) * 100}%`;

  comboStatus.textContent =
    combo > 1 ? `🔥 ${combo}x COIN COMBO` : '';
}

// ==========================================
// CITY BUILDINGS
// ==========================================

const buildings = [];

function makeBuilding(x, z) {
  const h = 3 + Math.random() * 9;
  const w = 2 + Math.random() * 2.5;

  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 3 + Math.random() * 3),
    mat(0x121a38)
  );

  mesh.position.set(x, h / 2 - 0.3, z);
  scene.add(mesh);

  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, h * 0.72, 0.07),
    Math.random() > 0.5 ? cyan : pink
  );

  strip.position.set(x - w / 2 - 0.04, h * 0.45, z - 1.55);
  scene.add(strip);

  buildings.push({ mesh, strip, x, h });
}

for (let z = -100; z < 15; z += 10) {
  makeBuilding(-7.2 - Math.random() * 2, z);
  makeBuilding(7.2 + Math.random() * 2, z - 4);
}

// ==========================================
// OBSTACLES AND PICKUPS
// ==========================================

const obstacles = [];
const pickups = [];
const powerups = [];

function makeObstacle(lane, z, type) {
  const group = new THREE.Group();
  let mesh;

  if (type === 'barrier') {
    mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.85, 0.55),
      pink
    );
    mesh.position.y = 0.52;

  } else if (type === 'overhead') {
    const postL = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.55, 0.2),
      cyan
    );

    const postR = postL.clone();

    postL.position.set(-0.55, 1.1, 0);
    postR.position.set(0.55, 1.1, 0);

    const top = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.22, 0.25),
      pink
    );

    top.position.y = 1.9;
    group.add(postL, postR, top);
    mesh = group;

  } else {
    mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.8, 0.7),
      mat(0x7545ff, 0x4e18ff, 1.4)
    );

    mesh.position.y = 0.95;
  }

  if (mesh !== group) {
    mesh.castShadow = true;
    group.add(mesh);
  }

  group.position.set(lanes[lane], 0, z);
  scene.add(group);

  obstacles.push({ group, type });
}

function makePickup(lane, z) {
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.34, 0),
    yellow
  );

  gem.position.set(lanes[lane], 1.15, z);
  gem.rotation.z = Math.PI / 4;

  scene.add(gem);
  pickups.push(gem);
}

// ==========================================
// POWER-UP CREATION
// ==========================================

function makePowerup(lane, z, type) {
  const group = new THREE.Group();

  let colorMaterial;

  if (type === 'shield') colorMaterial = shieldMat;
  if (type === 'magnet') colorMaterial = magnetMat;
  if (type === 'boost') colorMaterial = boostMat;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.09, 8, 24),
    colorMaterial
  );

  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    colorMaterial
  );

  group.add(core);

  const light = new THREE.PointLight(
    type === 'shield' ? 0x00dfff :
    type === 'magnet' ? 0xff36c7 : 0xffd84d,
    4,
    5
  );

  group.add(light);

  group.position.set(lanes[lane], 1.2, z);

  scene.add(group);
  powerups.push({ group, type });
}

function activatePowerup(type) {
  if (type === 'shield') {
    shieldTime = 10;
    shieldVisual.visible = true;
  }

  if (type === 'magnet') {
    magnetTime = 8;
  }

  if (type === 'boost') {
    boostTime = 5;
  }

  updatePowerupHUD();
}

// ==========================================
// GAME VARIABLES
// ==========================================

let lane = 1;
let targetX = 0;

let verticalVelocity = 0;
let jumping = false;
let sliding = false;
let slideTimer = 0;

let running = false;
let paused = false;

let score = 0;
let coins = 0;
let speed = 18;

let spawnTimer = 0;
let pickupTimer = 0;
let powerupTimer = 8;
let elapsed = 0;

let shieldTime = 0;
let magnetTime = 0;
let boostTime = 0;

let combo = 0;
let comboTimer = 0;

// ==========================================
// HUD
// ==========================================

function updateHUD() {
  scoreEl.textContent = String(Math.floor(score)).padStart(5, '0');
  coinsEl.textContent = String(coins);
}

function clearObjects() {
  for (const o of obstacles) scene.remove(o.group);
  for (const p of pickups) scene.remove(p);
  for (const p of powerups) scene.remove(p.group);

  obstacles.length = 0;
  pickups.length = 0;
  powerups.length = 0;
}

// ==========================================
// RESET AND GAME CONTROL
// ==========================================

function resetGame() {
  clearObjects();

  lane = 1;
  targetX = 0;

  player.position.set(0, 0.12, 3.2);

  verticalVelocity = 0;
  jumping = false;
  sliding = false;
  slideTimer = 0;

  stopSlide();

  score = 0;
  coins = 0;
  speed = 18;

  spawnTimer = 0.8;
  pickupTimer = 1.2;
  powerupTimer = 8;
  elapsed = 0;

  shieldTime = 0;
  magnetTime = 0;
  boostTime = 0;

  combo = 0;
  comboTimer = 0;

  shieldVisual.visible = false;

  updateHUD();
  updatePowerupHUD();
}

function startGame() {
  resetGame();

  startScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');

  paused = false;
  running = true;
  playCharacterAnimation('Sprint');

 

  clock.getDelta();
}

function endGame() {
  running = false;

  document.querySelector('#finalScore').textContent = Math.floor(score);
  document.querySelector('#finalCoins').textContent = coins;

  gameOverScreen.classList.remove('hidden');
}

function togglePause() {
  if (!running && !paused) return;

  paused = !paused;

  pauseScreen.classList.toggle('hidden', !paused);

  if (!paused) clock.getDelta();
}

// ==========================================
// PLAYER CONTROLS
// ==========================================

function moveLane(dir) {
  if (!running || paused) return;

  lane = THREE.MathUtils.clamp(lane + dir, 0, 2);
  targetX = lanes[lane];
}

function jump() {
  if (!running || paused || jumping || sliding) return;

  jumping = true;
  verticalVelocity = 9.2;
  playCharacterAnimation('Jump');
}

function slide() {
  if (!running || paused || jumping || sliding) return;

  sliding = true;
  slideTimer = 0.72;

  playCharacterAnimation('Slide');
}

function stopSlide() {
  sliding = false;

  playCharacterAnimation('Sprint');
}

// ==========================================
// KEYBOARD
// ==========================================

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
    e.preventDefault();
  }

  if (e.repeat) return;

  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') moveLane(-1);
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') moveLane(1);

  if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w' || e.key === ' ') {
    jump();
  }

  if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
    slide();
  }

  if (e.key === 'Escape' && (running || paused)) togglePause();
});

// BUTTONS

document.querySelector('#startBtn').addEventListener('click', startGame);
document.querySelector('#restartBtn').addEventListener('click', startGame);
document.querySelector('#pauseBtn').addEventListener('click', togglePause);
document.querySelector('#resumeBtn').addEventListener('click', togglePause);

// ==========================================
// TOUCH CONTROLS
// ==========================================

let touchStart = null;

renderer.domElement.addEventListener('touchstart', e => {
  const t = e.changedTouches[0];

  touchStart = {
    x: t.clientX,
    y: t.clientY
  };
}, { passive: true });

renderer.domElement.addEventListener('touchend', e => {
  if (!touchStart) return;

  const t = e.changedTouches[0];

  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;

  if (Math.max(Math.abs(dx), Math.abs(dy)) > 25) {
    if (Math.abs(dx) > Math.abs(dy)) {
      moveLane(dx > 0 ? 1 : -1);
    } else if (dy < 0) {
      jump();
    } else {
      slide();
    }
  }

  touchStart = null;
}, { passive: true });

// ==========================================
// SPAWNING
// ==========================================

function spawnWave() {
  const blockedLane = Math.floor(Math.random() * 3);

  const type = ['barrier', 'overhead', 'block'][
    Math.floor(Math.random() * 3)
  ];

  makeObstacle(blockedLane, -62, type);

  if (Math.random() > 0.42) {
    const safeLane = (blockedLane + 1 + Math.floor(Math.random() * 2)) % 3;

    for (let i = 0; i < 4; i++) {
      makePickup(safeLane, -54 - i * 2.5);
    }
  }
}

function spawnPowerup() {
  const types = ['shield', 'magnet', 'boost'];
  const type = types[Math.floor(Math.random() * types.length)];

  const pickLane = Math.floor(Math.random() * 3);

  makePowerup(pickLane, -58, type);
}

// ==========================================
// COLLISION DETECTION
// ==========================================

function collidesWithObstacle(o) {
  const closeZ = Math.abs(o.group.position.z - player.position.z) < 0.85;
  const sameLane = Math.abs(o.group.position.x - player.position.x) < 0.85;

  if (!closeZ || !sameLane) return false;

  if (o.type === 'overhead') return !sliding;

  if (o.type === 'barrier') {
    return !jumping || player.position.y < 1.0;
  }

  return !jumping || player.position.y < 1.55;
}

// ==========================================
// COIN COLLECTION AND COMBO
// ==========================================

function collectCoin(index) {
  const p = pickups[index];

  scene.remove(p);
  pickups.splice(index, 1);

  coins++;

  combo++;
  comboTimer = 3;

  const multiplier = Math.min(combo, 5);

  score += 10 * multiplier;

  updateHUD();
  updatePowerupHUD();
}

// ==========================================
// MAIN ANIMATION
// ==========================================

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.04);
  updateCharacterRunAnimation(dt);
  // UPDATE FEMALE CHARACTER ANIMATIONS
  if (characterMixer) {
  characterMixer.update(dt);
  }
  // UPDATE FEMALE CHARACTER ANIMATIONS
  

  if (running && !paused) {
    elapsed += dt;

    // DIFFICULTY
    speed = Math.min(31, 18 + elapsed * 0.22);

    // POWER-UP TIMERS
    shieldTime = Math.max(0, shieldTime - dt);
    magnetTime = Math.max(0, magnetTime - dt);
    boostTime = Math.max(0, boostTime - dt);

    if (shieldTime <= 0) {
      shieldVisual.visible = false;
    }

    const worldSpeed = speed * (boostTime > 0 ? 1.45 : 1);

    score += dt * worldSpeed * 1.4;

    // COMBO TIMER
    if (comboTimer > 0) {
      comboTimer -= dt;

      if (comboTimer <= 0) {
        combo = 0;
      }
    }

    updateHUD();
    updatePowerupHUD();

    // PLAYER MOVEMENT
    player.position.x +=
      (targetX - player.position.x) * Math.min(1, dt * 13);

    if (jumping) {
      player.position.y += verticalVelocity * dt;
      verticalVelocity -= 24 * dt;

      if (player.position.y <= 0.12) {
        player.position.y = 0.12;
        jumping = false;
        verticalVelocity = 0;
      }
    }

    if (sliding) {
      slideTimer -= dt;

      if (slideTimer <= 0) stopSlide();
    }

    
   

    // SHIELD ANIMATION
    if (shieldVisual.visible) {
      shieldVisual.rotation.y += dt * 1.5;
      shieldVisual.rotation.x += dt * 0.5;
    }

    // ROAD MOVEMENT
    for (const d of laneLines) {
      d.position.z += worldSpeed * dt;

      if (d.position.z > 12) d.position.z -= 128;
    }

    // BUILDINGS
    for (const b of buildings) {
      b.mesh.position.z += worldSpeed * dt * 0.72;
      b.strip.position.z += worldSpeed * dt * 0.72;

      if (b.mesh.position.z > 18) {
        b.mesh.position.z -= 115;

        b.h = 3 + Math.random() * 9;

        b.mesh.geometry.dispose();

        b.mesh.geometry = new THREE.BoxGeometry(
          2 + Math.random() * 2.5,
          b.h,
          3.5
        );

        b.mesh.position.y = b.h / 2 - 0.3;

        b.strip.scale.y = b.h * 0.72;
        b.strip.position.y = b.h * 0.45;
      }
    }

    // OBSTACLE SPAWNING
    spawnTimer -= dt;

    if (spawnTimer <= 0) {
      spawnWave();

      spawnTimer =
        Math.max(1.05, 1.65 - elapsed * 0.006) +
        Math.random() * 0.35;
    }

    // OBSTACLE MOVEMENT AND SHIELD
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];

      o.group.position.z += worldSpeed * dt;

      if (collidesWithObstacle(o)) {
        if (shieldTime > 0) {
          shieldTime = 0;
          shieldVisual.visible = false;

          scene.remove(o.group);
          obstacles.splice(i, 1);

          updatePowerupHUD();
          continue;
        }

        endGame();
        break;
      }

      if (o.group.position.z > 12) {
        scene.remove(o.group);
        obstacles.splice(i, 1);
      }
    }

    if (!running) {
      renderer.render(scene, camera);
      return;
    }

    // NORMAL COIN SPAWNING
    pickupTimer -= dt;

    if (pickupTimer <= 0) {
      const pickLane = Math.floor(Math.random() * 3);

      for (let i = 0; i < 5; i++) {
        makePickup(pickLane, -48 - i * 2.3);
      }

      pickupTimer = 2.8 + Math.random() * 1.4;
    }

    // POWER-UP SPAWNING
    powerupTimer -= dt;

    if (powerupTimer <= 0) {
      spawnPowerup();
      powerupTimer = 13 + Math.random() * 7;
    }

    // COIN MOVEMENT AND MAGNET
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];

      p.position.z += worldSpeed * dt;

      p.rotation.y += dt * 3.2;
      p.rotation.x += dt * 1.3;

      // MAGNET EFFECT
      if (
        magnetTime > 0 &&
        Math.abs(p.position.z - player.position.z) < 7 &&
        Math.abs(p.position.x - player.position.x) < 4
      ) {
        p.position.x +=
          (player.position.x - p.position.x) * dt * 5;

        p.position.y +=
          ((player.position.y + 1.1) - p.position.y) * dt * 5;
      }

      const closeZ =
        Math.abs(p.position.z - player.position.z) < 0.9;

      const closeX =
        Math.abs(p.position.x - player.position.x) < 0.8;

      const closeY =
        Math.abs(p.position.y - (player.position.y + 1.1)) < 1.3;

      if (closeZ && closeX && closeY) {
        collectCoin(i);
        continue;
      }

      if (p.position.z > 12) {
        scene.remove(p);
        pickups.splice(i, 1);
      }
    }

    // POWER-UP COLLECTION
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];

      p.group.position.z += worldSpeed * dt;
      p.group.rotation.y += dt * 2.5;
      p.group.position.y = 1.2 + Math.sin(elapsed * 4 + i) * 0.12;

      const closeZ =
        Math.abs(p.group.position.z - player.position.z) < 1;

      const closeX =
        Math.abs(p.group.position.x - player.position.x) < 1;

      if (closeZ && closeX) {
        activatePowerup(p.type);

        scene.remove(p.group);
        powerups.splice(i, 1);
        continue;
      }

      if (p.group.position.z > 12) {
        scene.remove(p.group);
        powerups.splice(i, 1);
      }
    }
  }

  renderer.render(scene, camera);
}

animate();

// ==========================================
// WINDOW RESIZE
// ==========================================

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.7)
  );
});

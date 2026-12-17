import * as THREE from 'three';

/**
 * Cyberpunk city road, pooled animated skyscrapers, neon gantries,
 * atmospheric horizon, and pooled GPU-friendly particle & speed-line effects.
 */
export function createEnvironment(scene) {
  const stdMat = (color, emissive = 0x000000, intensity = 0, roughness = 0.55, metalness = 0.25) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: intensity,
      roughness,
      metalness
    });

  const cyanMat = stdMat(0x00eaff, 0x00d8ff, 2.2, 0.3, 0.5);
  const pinkMat = stdMat(0xff2ec7, 0xff16bd, 2.0, 0.3, 0.5);
  const violetMat = stdMat(0x8c52ff, 0x6a28ff, 1.8, 0.3, 0.5);
  const amberMat = stdMat(0xffd84d, 0xffa800, 1.8, 0.3, 0.5);

  const roadSurfaceMat = new THREE.MeshStandardMaterial({
    color: 0x0d1226,
    roughness: 0.38,
    metalness: 0.45
  });

  const shoulderMat = stdMat(0x131936, 0x080c20, 0.4, 0.65, 0.3);

  // ---- LIGHTING ----
  const hemi = new THREE.HemisphereLight(0x96b8ff, 0x160d2d, 1.35);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xc4d8ff, 1.9);
  keyLight.position.set(-6, 15, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 55;
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  scene.add(keyLight);

  const cyanLight = new THREE.PointLight(0x00eaff, 18, 36);
  cyanLight.position.set(-5.5, 5.5, -8);
  scene.add(cyanLight);

  const pinkLight = new THREE.PointLight(0xff20c8, 16, 36);
  pinkLight.position.set(5.5, 5, -22);
  scene.add(pinkLight);

  // ---- ROAD & 3 CLEAR LANES ----
  const road = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.28, 170), roadSurfaceMat);
  road.position.set(0, -0.14, -58);
  road.receiveShadow = true;
  scene.add(road);

  // Metallic raised curbs on left and right
  for (const x of [-4.05, 4.05]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 170), shoulderMat);
    curb.position.set(x, -0.06, -58);
    curb.receiveShadow = true;
    scene.add(curb);
  }

  // City ground plane
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 240),
    stdMat(0x060814, 0x000000, 0, 0.9, 0.1)
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.3, -55);
  scene.add(floor);

  // Continuous lane dividers (separating lanes at -2.2, 0, +2.2)
  for (const x of [-1.1, 1.1]) {
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.02, 170), cyanMat);
    divider.position.set(x, 0.008, -58);
    scene.add(divider);
  }

  // Glowing outer neon rails
  for (const x of [-3.76, 3.76]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 170), pinkMat);
    rail.position.set(x, 0.07, -58);
    scene.add(rail);
  }

  // Scrolling lane dashes & side guide beacons (pooled)
  const laneDashes = [];
  const dashGeo = new THREE.BoxGeometry(0.09, 0.02, 2.1);
  const beaconGeo = new THREE.BoxGeometry(0.14, 0.35, 0.4);

  for (let z = 10; z > -134; z -= 8) {
    // Center dashes on all 3 lanes for high speed sensation
    for (const laneX of [-2.2, 0, 2.2]) {
      const dash = new THREE.Mesh(
        dashGeo,
        laneX === 0 ? cyanMat : violetMat
      );
      dash.position.set(laneX, 0.006, z);
      scene.add(dash);
      laneDashes.push(dash);
    }

    // Curb light pylons
    for (const sideX of [-4.05, 4.05]) {
      const beacon = new THREE.Mesh(beaconGeo, sideX < 0 ? cyanMat : pinkMat);
      beacon.position.set(sideX, 0.28, z);
      scene.add(beacon);
      laneDashes.push(beacon);
    }
  }

  // ---- OVERHEAD CYBER GANTRIES ----
  const arches = [];
  const pillarGeo = new THREE.BoxGeometry(0.36, 6.2, 0.45);
  const beamGeo = new THREE.BoxGeometry(9.2, 0.34, 0.52);
  const neonTrimGeo = new THREE.BoxGeometry(8.6, 0.1, 0.58);

  for (let i = 0; i < 6; i++) {
    const arch = new THREE.Group();
    const trimMat = i % 2 === 0 ? cyanMat : pinkMat;

    const leftPillar = new THREE.Mesh(pillarGeo, shoulderMat);
    leftPillar.position.set(-4.35, 3.0, 0);
    const rightPillar = new THREE.Mesh(pillarGeo, shoulderMat);
    rightPillar.position.set(4.35, 3.0, 0);

    const topBeam = new THREE.Mesh(beamGeo, shoulderMat);
    topBeam.position.set(0, 6.1, 0);

    const neonStrip = new THREE.Mesh(neonTrimGeo, trimMat);
    neonStrip.position.set(0, 5.92, 0);

    const leftStrip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5.2, 0.5), trimMat);
    leftStrip.position.set(-4.16, 2.8, 0);
    const rightStrip = leftStrip.clone();
    rightStrip.position.x = 4.16;

    arch.add(leftPillar, rightPillar, topBeam, neonStrip, leftStrip, rightStrip);
    arch.position.set(0, 0, -12 - i * 24);
    scene.add(arch);
    arches.push(arch);
  }

  // ---- ANIMATED CYBERPUNK BUILDINGS (POOLED - ZERO GC) ----
  const buildings = [];
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const buildingBodyMat = stdMat(0x0f1632, 0x070a1c, 0.35, 0.6, 0.35);

  const windowMaterials = [
    stdMat(0x00eaff, 0x00d4ff, 1.8, 0.25, 0.4),
    stdMat(0xff2ec7, 0xff16bd, 1.7, 0.25, 0.4),
    stdMat(0x8c52ff, 0x7030ff, 1.6, 0.25, 0.4),
    stdMat(0xffd84d, 0xffb700, 1.5, 0.25, 0.4)
  ];

  function createBuilding(side, z) {
    const group = new THREE.Group();
    const w = 2.6 + Math.random() * 2.8;
    const h = 5 + Math.random() * 14;
    const d = 3.2 + Math.random() * 3.0;

    const body = new THREE.Mesh(unitBoxGeo, buildingBodyMat);
    body.scale.set(w, h, d);
    body.position.y = h / 2 - 0.3;
    group.add(body);

    const accentMat = windowMaterials[Math.floor(Math.random() * windowMaterials.length)];

    // Vertical neon edge strip facing the road
    const strip = new THREE.Mesh(unitBoxGeo, accentMat);
    strip.scale.set(0.11, h * 0.85, 0.14);
    strip.position.set(side < 0 ? w / 2 + 0.04 : -w / 2 - 0.04, h * 0.45 - 0.2, d * 0.38);
    group.add(strip);

    // Horizontal holographic window bands
    const bandCount = 3;
    const bands = [];
    for (let b = 0; b < bandCount; b++) {
      const band = new THREE.Mesh(unitBoxGeo, accentMat);
      band.scale.set(w * 0.88, 0.22, d * 1.01);
      band.position.y = h * (0.28 + b * 0.26) - 0.3;
      group.add(band);
      bands.push(band);
    }

    // Rooftop beacon
    const roof = new THREE.Mesh(unitBoxGeo, accentMat);
    roof.scale.set(w * 0.45, 0.25, d * 0.45);
    roof.position.y = h - 0.15;
    group.add(roof);

    const xOffset = side * (7.8 + Math.random() * 3.8);
    group.position.set(xOffset, 0, z);
    scene.add(group);

    buildings.push({
      group,
      body,
      strip,
      bands,
      roof,
      side,
      w,
      h,
      d,
      accentMat,
      pulseOffset: Math.random() * Math.PI * 2
    });
  }

  for (let z = -125; z < 16; z += 9.5) {
    createBuilding(-1, z);
    createBuilding(1, z - 4.5);
  }

  // ---- DISTANT SKYLINE & CYBER HORIZON ----
  const horizonGlow = new THREE.Mesh(
    new THREE.CircleGeometry(28, 32),
    new THREE.MeshBasicMaterial({
      color: 0xff2ec7,
      transparent: true,
      opacity: 0.22,
      fog: false
    })
  );
  horizonGlow.position.set(0, 12, -135);
  scene.add(horizonGlow);

  const horizonRing = new THREE.Mesh(
    new THREE.RingGeometry(28.5, 30.2, 40),
    new THREE.MeshBasicMaterial({
      color: 0x00eaff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      fog: false
    })
  );
  horizonRing.position.set(0, 12, -134.8);
  scene.add(horizonRing);

  // ---- FLOATING DATA-DUST & SPEED LINES ----
  const dustCount = 110;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 28;
    dustPositions[i * 3 + 1] = 0.5 + Math.random() * 11;
    dustPositions[i * 3 + 2] = -Math.random() * 100 + 8;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0x45e8ff,
    size: 0.14,
    transparent: true,
    opacity: 0.65
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // Speed boost streaks around camera/player
  const speedLines = [];
  const lineGeo = new THREE.BoxGeometry(0.03, 0.03, 3.8);
  const lineMat = new THREE.MeshBasicMaterial({
    color: 0x00f2ff,
    transparent: true,
    opacity: 0.7
  });
  for (let i = 0; i < 18; i++) {
    const streak = new THREE.Mesh(lineGeo, lineMat);
    const angle = (i / 18) * Math.PI * 2;
    const radius = 3.2 + Math.random() * 2.5;
    streak.position.set(
      Math.cos(angle) * radius,
      2.2 + Math.sin(angle) * 1.8,
      -5 - Math.random() * 25
    );
    streak.visible = false;
    scene.add(streak);
    speedLines.push(streak);
  }

  // ---- POOLED BURST PARTICLE SYSTEM ----
  const particles = [];
  const particleGeo = new THREE.OctahedronGeometry(0.11, 0);
  const burstMaterials = new Map();

  function getBurstMaterial(colorHex) {
    if (!burstMaterials.has(colorHex)) {
      burstMaterials.set(
        colorHex,
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.95
        })
      );
    }
    return burstMaterials.get(colorHex);
  }

  function spawnBurst(origin, colorHex, count = 10, speedScale = 1) {
    const pMat = getBurstMaterial(colorHex);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(particleGeo, pMat);
      mesh.position.copy(origin);
      const angle = Math.random() * Math.PI * 2;
      const up = 1.5 + Math.random() * 4.5;
      const radial = (1.2 + Math.random() * 3.5) * speedScale;
      scene.add(mesh);
      particles.push({
        mesh,
        mat: pMat,
        vx: Math.cos(angle) * radial,
        vy: up * speedScale,
        vz: Math.sin(angle) * radial,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6
      });
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 12 * dt;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.1, ratio));
      p.mesh.rotation.x += dt * 8;
      p.mesh.rotation.y += dt * 8;
    }
  }

  function update(dt, worldSpeed, elapsed, boostActive) {
    // Scroll lane dashes
    for (const d of laneDashes) {
      d.position.z += worldSpeed * dt;
      if (d.position.z > 14) d.position.z -= 144;
    }

    // Scroll overhead gantries
    for (const arch of arches) {
      arch.position.z += worldSpeed * dt;
      if (arch.position.z > 14) arch.position.z -= 144;
    }

    // Scroll pooled buildings without geometry reallocation
    for (const b of buildings) {
      b.group.position.z += worldSpeed * dt * 0.72;
      if (b.group.position.z > 20) {
        b.group.position.z -= 142;
        const newH = 5 + Math.random() * 14;
        b.h = newH;
        b.body.scale.y = newH;
        b.body.position.y = newH / 2 - 0.3;
        b.strip.scale.y = newH * 0.85;
        b.strip.position.y = newH * 0.45 - 0.2;
        b.roof.position.y = newH - 0.15;
        b.bands.forEach((band, idx) => {
          band.position.y = newH * (0.28 + idx * 0.26) - 0.3;
        });
      }
    }

    // Pulse neon building materials & lights subtly
    const pulse = 1.6 + Math.sin(elapsed * 2.5) * 0.35;
    cyanMat.emissiveIntensity = 1.9 + Math.sin(elapsed * 3) * 0.35;
    pinkMat.emissiveIntensity = 1.8 + Math.cos(elapsed * 2.6) * 0.35;
    windowMaterials[0].emissiveIntensity = pulse;
    windowMaterials[1].emissiveIntensity = 1.55 + Math.cos(elapsed * 2.1) * 0.3;

    // Move floating data-dust toward camera
    const posAttr = dustGeo.attributes.position;
    for (let i = 0; i < dustCount; i++) {
      let z = posAttr.getZ(i) + worldSpeed * dt * 0.85;
      if (z > 12) z = -98;
      posAttr.setZ(i, z);
    }
    posAttr.needsUpdate = true;

    // Speed-boost streak lines
    for (const s of speedLines) {
      s.visible = boostActive;
      if (boostActive) {
        s.position.z += worldSpeed * dt * 1.8;
        if (s.position.z > 12) s.position.z = -35 - Math.random() * 15;
      }
    }

    updateParticles(dt);
  }

  return {
    update,
    spawnBurst,
    updateParticles
  };
}

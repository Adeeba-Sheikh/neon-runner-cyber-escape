import * as THREE from 'three';

/**
 * Shared geometries & materials for obstacles, cyber coins, and power-ups.
 * Eliminates per-spawn geometry allocation for smooth 60fps gameplay.
 */
export function createAssetFactory() {
  const mat = (color, emissive = 0x000000, intensity = 0, roughness = 0.4, metalness = 0.35) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: intensity,
      roughness,
      metalness
    });

  const darkArmor = mat(0x181f3f, 0x0a0d24, 0.3, 0.45, 0.6);
  const cyanNeon = mat(0x00eaff, 0x00d8ff, 2.4, 0.25, 0.4);
  const pinkNeon = mat(0xff2ec7, 0xff16bd, 2.4, 0.25, 0.4);
  const purpleNeon = mat(0x8844ff, 0x6218ff, 2.0, 0.3, 0.45);
  const coinGold = mat(0xffe066, 0xffb300, 1.7, 0.22, 0.75);
  const coinCore = mat(0xffffff, 0xfff0aa, 2.2, 0.2, 0.5);

  const shieldMat = mat(0x28efff, 0x00d4ff, 2.8, 0.2, 0.5);
  const magnetMat = mat(0xff38cc, 0xff14b8, 2.8, 0.2, 0.5);
  const boostMat = mat(0xffde59, 0xffaa00, 2.8, 0.2, 0.5);

  // Shared obstacle geometries
  const barrierBaseGeo = new THREE.BoxGeometry(1.45, 0.22, 0.52);
  const barrierPylonGeo = new THREE.BoxGeometry(0.18, 0.88, 0.32);
  const barrierBeamGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.25, 8);

  const gatePostGeo = new THREE.BoxGeometry(0.22, 2.25, 0.28);
  const gateHeaderGeo = new THREE.BoxGeometry(1.65, 0.42, 0.38);
  const gateLaserGeo = new THREE.BoxGeometry(1.4, 0.14, 0.16);

  const blockBodyGeo = new THREE.BoxGeometry(1.46, 1.9, 0.88);
  const blockTrimGeo = new THREE.BoxGeometry(1.52, 0.16, 0.94);

  // Shared coin geometries
  const coinRimGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.09, 16);
  const coinCoreGeo = new THREE.OctahedronGeometry(0.18, 0);

  // Shared power-up geometries
  const ringGeo = new THREE.TorusGeometry(0.45, 0.08, 10, 24);
  const hexCoreGeo = new THREE.IcosahedronGeometry(0.27, 0);
  const boostPrismGeo = new THREE.ConeGeometry(0.26, 0.58, 4);

  function createObstacle(laneX, z, type) {
    const group = new THREE.Group();

    if (type === 'barrier') {
      // Jump-over laser barrier
      const base = new THREE.Mesh(barrierBaseGeo, darkArmor);
      base.position.y = 0.11;
      base.castShadow = true;

      const leftPylon = new THREE.Mesh(barrierPylonGeo, darkArmor);
      leftPylon.position.set(-0.62, 0.44, 0);
      leftPylon.castShadow = true;

      const rightPylon = new THREE.Mesh(barrierPylonGeo, darkArmor);
      rightPylon.position.set(0.62, 0.44, 0);
      rightPylon.castShadow = true;

      const beam1 = new THREE.Mesh(barrierBeamGeo, pinkNeon);
      beam1.rotation.z = Math.PI / 2;
      beam1.position.y = 0.55;

      const beam2 = new THREE.Mesh(barrierBeamGeo, pinkNeon);
      beam2.rotation.z = Math.PI / 2;
      beam2.position.y = 0.82;

      group.add(base, leftPylon, rightPylon, beam1, beam2);
    } else if (type === 'overhead') {
      // Slide-under cyber laser gate (clearance underneath ~1.25m)
      const postL = new THREE.Mesh(gatePostGeo, darkArmor);
      postL.position.set(-0.72, 1.12, 0);
      postL.castShadow = true;

      const postR = new THREE.Mesh(gatePostGeo, darkArmor);
      postR.position.set(0.72, 1.12, 0);
      postR.castShadow = true;

      const header = new THREE.Mesh(gateHeaderGeo, darkArmor);
      header.position.y = 2.02;
      header.castShadow = true;

      const hazard = new THREE.Mesh(gateLaserGeo, cyanNeon);
      hazard.position.y = 1.62;

      const topTrim = new THREE.Mesh(gateLaserGeo, pinkNeon);
      topTrim.position.y = 2.24;

      group.add(postL, postR, header, hazard, topTrim);
    } else {
      // Full-height armored cyber monolith (dodge left/right)
      const body = new THREE.Mesh(blockBodyGeo, darkArmor);
      body.position.y = 0.95;
      body.castShadow = true;

      const trimBottom = new THREE.Mesh(blockTrimGeo, purpleNeon);
      trimBottom.position.y = 0.28;

      const trimMid = new THREE.Mesh(blockTrimGeo, pinkNeon);
      trimMid.position.y = 1.05;

      const trimTop = new THREE.Mesh(blockTrimGeo, purpleNeon);
      trimTop.position.y = 1.78;

      group.add(body, trimBottom, trimMid, trimTop);
    }

    group.position.set(laneX, 0, z);
    return { group, type };
  }

  function createCoin(laneX, z, y = 1.08) {
    const group = new THREE.Group();

    const rim = new THREE.Mesh(coinRimGeo, coinGold);
    rim.rotation.x = Math.PI / 2;
    group.add(rim);

    const core = new THREE.Mesh(coinCoreGeo, coinCore);
    group.add(core);

    group.position.set(laneX, y, z);
    return group;
  }

  function createPowerup(laneX, z, type) {
    const group = new THREE.Group();
    const pMat =
      type === 'shield' ? shieldMat : type === 'magnet' ? magnetMat : boostMat;

    const ring1 = new THREE.Mesh(ringGeo, pMat);
    ring1.rotation.x = Math.PI / 2;
    group.add(ring1);

    const ring2 = new THREE.Mesh(ringGeo, pMat);
    ring2.rotation.y = Math.PI / 2;
    ring2.scale.setScalar(0.82);
    group.add(ring2);

    const core = new THREE.Mesh(
      type === 'boost' ? boostPrismGeo : hexCoreGeo,
      pMat
    );
    group.add(core);

    group.position.set(laneX, 1.25, z);
    return { group, ring1, ring2, core, type };
  }

  return {
    createObstacle,
    createCoin,
    createPowerup
  };
}

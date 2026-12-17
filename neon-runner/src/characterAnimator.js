import * as THREE from 'three';

/**
 * Procedural Mixamo skeleton animator for `female-runner-animated.glb`.
 *
 * Character local space axes (verified from GLB node rest transforms):
 * - +Z is forward (character root is rotated Math.PI on Y to face -Z down track)
 * - +Y is up
 * - +X is character's left, -X is character's right
 *
 * Right-handed rotation rules around local +X:
 * - Negative X rotation on downward limbs (-Y: legs, arms) swings them FORWARD (+Z).
 * - Positive X rotation on downward limbs swings them BACKWARD (-Z).
 * - Positive X rotation on upward bones (+Y: spine, neck) leans them FORWARD (+Z).
 */
export class CharacterAnimator {
  constructor() {
    this.bones = {};
    this.baseRotations = {};
    this.basePositions = {};
    this.ready = false;

    this.state = 'idle'; // 'idle' | 'run' | 'jump' | 'slide' | 'crash'
    this.runTime = 0;
    this.idleTime = 0;
    this.jumpTime = 0;
    this.slideTime = 0;
    this.crashTime = 0;
    this.lastStepHalf = -1;

    // Smoothed pose values per bone name: { x, y, z }
    this.currentOffsets = {};
    this.currentHipsYOffset = 0;
    this.laneLean = 0;
  }

  bindSkeleton(characterRoot) {
    this.bones = {};
    this.baseRotations = {};
    this.basePositions = {};
    this.currentOffsets = {};

    characterRoot.traverse((obj) => {
      if (obj.isSkinnedMesh && obj.skeleton) {
        obj.skeleton.bones.forEach((bone) => {
          this.bones[bone.name] = bone;
          this.baseRotations[bone.name] = bone.rotation.clone();
          this.basePositions[bone.name] = bone.position.clone();
          this.currentOffsets[bone.name] = { x: 0, y: 0, z: 0 };
        });
      }
    });

    this.ready = Boolean(this.bones.mixamorigHips);
    return this.ready;
  }

  setState(nextState) {
    if (this.state === nextState) return;
    this.state = nextState;
    if (nextState === 'jump') this.jumpTime = 0;
    if (nextState === 'slide') this.slideTime = 0;
    if (nextState === 'crash') this.crashTime = 0;
    if (nextState === 'run') this.lastStepHalf = -1;
  }

  setLaneLean(leanAmount) {
    this.laneLean = leanAmount;
  }

  update(dt, { speedFactor = 1, onFootstep = null } = {}) {
    if (!this.ready) return;

    const targetPose = {};
    const setTarget = (name, x = 0, y = 0, z = 0) => {
      targetPose[name] = { x, y, z };
    };

    let targetHipsY = 0;

    if (this.state === 'idle') {
      this.idleTime += dt * 2.2;
      const breath = Math.sin(this.idleTime);
      const sway = Math.sin(this.idleTime * 0.5) * 0.04;

      // Athletic ready stance (feet slightly staggered, arms relaxed down from A-pose)
      targetHipsY = -0.02 + breath * 0.012;
      setTarget('mixamorigHips', 0.03, sway, 0);
      setTarget('mixamorigSpine', 0.04 + breath * 0.018, 0, 0);
      setTarget('mixamorigSpine1', 0.03 + breath * 0.015, 0, 0);
      setTarget('mixamorigSpine2', 0.02, -sway * 0.5, 0);
      setTarget('mixamorigHead', -0.04 - breath * 0.01, -sway * 0.5, 0);

      // Bring arms gracefully down from A-pose with slight elbow bend
      setTarget('mixamorigLeftShoulder', 0, 0, -0.08);
      setTarget('mixamorigRightShoulder', 0, 0, 0.08);
      setTarget('mixamorigLeftArm', -0.14 + breath * 0.03, 0, -0.52);
      setTarget('mixamorigRightArm', -0.14 + breath * 0.03, 0, 0.52);
      setTarget('mixamorigLeftForeArm', -0.45, 0.15, -0.08);
      setTarget('mixamorigRightForeArm', -0.45, -0.15, 0.08);

      // Relaxed athletic leg stance
      setTarget('mixamorigLeftUpLeg', -0.12, 0.04, 0.04);
      setTarget('mixamorigLeftLeg', 0.22, 0, 0);
      setTarget('mixamorigLeftFoot', -0.1, 0, 0);
      setTarget('mixamorigRightUpLeg', 0.08, -0.04, -0.04);
      setTarget('mixamorigRightLeg', 0.12, 0, 0);
      setTarget('mixamorigRightFoot', -0.16, 0, 0);
    } else if (this.state === 'run') {
      const freq = 9.8 * Math.max(0.85, Math.min(1.45, speedFactor));
      this.runTime += dt * freq;

      // Trigger footstep audio/particle callback twice per stride cycle
      const stepHalf = Math.floor(this.runTime / Math.PI);
      if (stepHalf !== this.lastStepHalf) {
        this.lastStepHalf = stepHalf;
        if (onFootstep) onFootstep();
      }

      const phase = this.runTime;
      const sinP = Math.sin(phase);
      const cosP = Math.cos(phase);
      const bounce = Math.abs(sinP); // 2 bounces per cycle

      // Subtle vertical stride bob & forward athletic sprint lean
      targetHipsY = -0.065 + bounce * 0.065;

      // Pelvis twists slightly with stride & banks on lane switch
      setTarget(
        'mixamorigHips',
        0.1,
        sinP * 0.14,
        this.laneLean * 0.22
      );
      setTarget('mixamorigSpine', 0.14, -sinP * 0.08, this.laneLean * 0.12);
      setTarget('mixamorigSpine1', 0.1, -sinP * 0.09, 0);
      setTarget('mixamorigSpine2', 0.06, -sinP * 0.09, 0);
      // Stabilize head forward
      setTarget('mixamorigNeck', -0.12, sinP * 0.05, 0);
      setTarget('mixamorigHead', -0.12, sinP * 0.06, -this.laneLean * 0.15);

      // Legs: negative X = swing forward, positive X on knee = bend backward
      const leftHipX = -sinP * 0.78 - 0.12;
      const rightHipX = sinP * 0.78 - 0.12;

      // Knee bends sharply when leg swings through/back, extends near plant
      const leftKneeX =
        Math.max(0.12, 0.72 + cosP * 0.65 - Math.max(0, -sinP) * 0.2);
      const rightKneeX =
        Math.max(0.12, 0.72 - cosP * 0.65 - Math.max(0, sinP) * 0.2);

      const leftFootX = -leftHipX * 0.35 - leftKneeX * 0.28 + 0.1;
      const rightFootX = -rightHipX * 0.35 - rightKneeX * 0.28 + 0.1;

      setTarget('mixamorigLeftUpLeg', leftHipX, 0, 0.03);
      setTarget('mixamorigLeftLeg', leftKneeX, 0, 0);
      setTarget('mixamorigLeftFoot', leftFootX, 0, 0);
      setTarget('mixamorigLeftToeBase', Math.max(0, sinP) * 0.35, 0, 0);

      setTarget('mixamorigRightUpLeg', rightHipX, 0, -0.03);
      setTarget('mixamorigRightLeg', rightKneeX, 0, 0);
      setTarget('mixamorigRightFoot', rightFootX, 0, 0);
      setTarget('mixamorigRightToeBase', Math.max(0, -sinP) * 0.35, 0, 0);

      // Arms swing opposite to legs with bent elbows tucked close to sides
      const leftArmX = sinP * 0.82 - 0.08;
      const rightArmX = -sinP * 0.82 - 0.08;

      setTarget('mixamorigLeftShoulder', 0, -sinP * 0.08, -0.06);
      setTarget('mixamorigRightShoulder', 0, sinP * 0.08, 0.06);

      setTarget('mixamorigLeftArm', leftArmX, 0.12, -0.46);
      setTarget('mixamorigRightArm', rightArmX, -0.12, 0.46);

      // Forearms bent ~75-85 deg forward (-X)
      setTarget('mixamorigLeftForeArm', -1.25 + sinP * 0.22, 0.25, -0.1);
      setTarget('mixamorigRightForeArm', -1.25 - sinP * 0.22, -0.25, 0.1);
    } else if (this.state === 'jump') {
      this.jumpTime += dt;
      const t = Math.min(1, this.jumpTime / 0.55);

      // Dynamic parkour hurdle jump: lead knee tucked high, trailing leg swept back, arms swept up/out
      targetHipsY = 0.04;
      setTarget('mixamorigHips', -0.06 + t * 0.12, 0.12, this.laneLean * 0.18);
      setTarget('mixamorigSpine', 0.16, -0.08, 0);
      setTarget('mixamorigSpine1', 0.12, 0, 0);
      setTarget('mixamorigHead', -0.14, 0, 0);

      // Lead (left) leg tucked high forward, trailing (right) leg bent back
      setTarget('mixamorigLeftUpLeg', -1.05, 0, 0.06);
      setTarget('mixamorigLeftLeg', 1.35, 0, 0);
      setTarget('mixamorigLeftFoot', 0.25, 0, 0);

      setTarget('mixamorigRightUpLeg', 0.42, 0, -0.06);
      setTarget('mixamorigRightLeg', 0.95, 0, 0);
      setTarget('mixamorigRightFoot', 0.35, 0, 0);

      // Arms up & balanced
      setTarget('mixamorigLeftArm', -0.85, 0.15, -0.22);
      setTarget('mixamorigLeftForeArm', -0.85, 0.2, 0);
      setTarget('mixamorigRightArm', -0.45, -0.15, 0.22);
      setTarget('mixamorigRightForeArm', -1.05, -0.2, 0);
    } else if (this.state === 'slide') {
      this.slideTime += dt;

      // Low baseball / cyber power-slide: hips dropped, torso leaned back, lead leg extended forward, back leg folded
      targetHipsY = -0.52;
      setTarget('mixamorigHips', -0.58, 0.22, this.laneLean * 0.15);
      setTarget('mixamorigSpine', -0.22, -0.1, 0);
      setTarget('mixamorigSpine1', -0.12, -0.08, 0);
      // Keep head looking ahead!
      setTarget('mixamorigNeck', 0.36, 0, 0);
      setTarget('mixamorigHead', 0.42, -0.1, 0);

      // Lead leg extended forward (-X swings leg toward +Z)
      setTarget('mixamorigLeftUpLeg', -0.95, 0.05, 0.08);
      setTarget('mixamorigLeftLeg', 0.28, 0, 0);
      setTarget('mixamorigLeftFoot', 0.2, 0, 0);

      // Trailing leg tucked cleanly underneath
      setTarget('mixamorigRightUpLeg', -0.25, -0.12, -0.15);
      setTarget('mixamorigRightLeg', 1.65, 0, 0);
      setTarget('mixamorigRightFoot', 0.25, 0, 0);

      // Arms swept out/back for slide balance
      setTarget('mixamorigLeftArm', 0.35, 0.2, -0.18);
      setTarget('mixamorigLeftForeArm', -0.65, 0, 0);
      setTarget('mixamorigRightArm', -0.35, -0.2, 0.15);
      setTarget('mixamorigRightForeArm', -0.9, 0, 0);
    } else if (this.state === 'crash') {
      this.crashTime += dt;
      const t = Math.min(1, this.crashTime * 4);
      targetHipsY = -0.18 * t;
      setTarget('mixamorigHips', -0.35 * t, 0.2 * t, 0);
      setTarget('mixamorigSpine', 0.35 * t, 0, 0);
      setTarget('mixamorigHead', 0.25 * t, 0, 0);
      setTarget('mixamorigLeftArm', -0.6 * t, 0, 0.35);
      setTarget('mixamorigRightArm', -0.5 * t, 0, -0.35);
      setTarget('mixamorigLeftForeArm', -0.7, 0, 0);
      setTarget('mixamorigRightForeArm', -0.7, 0, 0);
      setTarget('mixamorigLeftUpLeg', -0.35, 0, 0.08);
      setTarget('mixamorigLeftLeg', 0.6, 0, 0);
      setTarget('mixamorigRightUpLeg', 0.2, 0, -0.08);
      setTarget('mixamorigRightLeg', 0.4, 0, 0);
    }

    // Smooth blend factor across states (snappier into jump/slide, smooth into idle/run)
    const blendSpeed =
      this.state === 'jump' || this.state === 'slide' ? 18 : 13;
    const alpha = Math.min(1, dt * blendSpeed);

    // Blend hips Y offset
    this.currentHipsYOffset += (targetHipsY - this.currentHipsYOffset) * alpha;
    const hips = this.bones.mixamorigHips;
    const baseHipsPos = this.basePositions.mixamorigHips;
    if (hips && baseHipsPos) {
      hips.position.set(
        baseHipsPos.x,
        baseHipsPos.y + this.currentHipsYOffset,
        baseHipsPos.z
      );
    }

    // Apply smoothed bone offsets on top of original GLB rest rotations
    for (const name in this.bones) {
      const bone = this.bones[name];
      const base = this.baseRotations[name];
      const cur = this.currentOffsets[name];
      if (!base || !cur) continue;

      const tgt = targetPose[name] || { x: 0, y: 0, z: 0 };
      cur.x += (tgt.x - cur.x) * alpha;
      cur.y += (tgt.y - cur.y) * alpha;
      cur.z += (tgt.z - cur.z) * alpha;

      bone.rotation.set(base.x + cur.x, base.y + cur.y, base.z + cur.z);
    }
  }
}

import * as THREE from 'three';

function createNameTag(text, color = '#fff0f6') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(10, 12, 28, 0.72)';
  ctx.beginPath();
  ctx.roundRect(16, 10, 224, 44, 20);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.9, 0.48, 1);
  sprite.position.set(0, 2.58, 0);
  sprite.renderOrder = 10;
  return sprite;
}

function voxelMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

function createBouquet() {
  const bouquet = new THREE.Group();

  // Soft warm glow around the bouquet
  const glow = new THREE.PointLight('#ff9ec2', 1.6, 5.5);
  glow.position.set(0, 0.55, 0);
  bouquet.add(glow);

  // Kraft/cream wrapping paper
  const wrap = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.5, 0.4),
    voxelMat('#fff2e6', { emissive: '#ffdfb8', emissiveIntensity: 0.15 })
  );
  wrap.position.set(0, 0.18, 0);
  bouquet.add(wrap);

  // Pink satin ribbon
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.1, 0.44),
    voxelMat('#ff4d88', { emissive: '#ff4d88', emissiveIntensity: 0.35 })
  );
  ribbon.position.set(0, 0.12, 0);
  bouquet.add(ribbon);

  // Lush leaves
  const leafColors = ['#2e8b57', '#3cb371', '#228b22'];
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.15, 0.2),
      voxelMat(leafColors[i % leafColors.length])
    );
    const a = (i / 6) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.25, 0.45, Math.sin(a) * 0.22);
    bouquet.add(leaf);
  }

  // Detailed big bouquet flowers
  const flowerSpecs = [
    { pos: [0, 0.6, 0], color: '#ff3b7a', s: 0.21 },
    { pos: [-0.2, 0.55, 0.1], color: '#ff85ad', s: 0.19 },
    { pos: [0.2, 0.55, 0.1], color: '#ffd166', s: 0.18 },
    { pos: [-0.15, 0.56, -0.16], color: '#ff6b9d', s: 0.19 },
    { pos: [0.16, 0.56, -0.15], color: '#ff3b7a', s: 0.19 },
    { pos: [0, 0.62, 0.2], color: '#fff3f7', s: 0.17 },
    { pos: [0, 0.52, -0.22], color: '#ffb3ce', s: 0.17 },
    { pos: [-0.26, 0.5, -0.02], color: '#ff5d96', s: 0.16 },
    { pos: [0.26, 0.5, -0.02], color: '#fff8de', s: 0.16 },
  ];
  for (const f of flowerSpecs) {
    const petal = new THREE.Mesh(
      new THREE.BoxGeometry(f.s, f.s, f.s),
      voxelMat(f.color, { emissive: f.color, emissiveIntensity: 0.32 })
    );
    petal.position.set(f.pos[0], f.pos[1], f.pos[2]);
    bouquet.add(petal);
  }

  return bouquet;
}

function createRingSparkle() {
  const g = new THREE.Group();
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.026, 8, 18),
    new THREE.MeshStandardMaterial({
      color: '#ffd27d',
      emissive: '#ffbb33',
      emissiveIntensity: 0.7,
      metalness: 0.9,
      roughness: 0.18,
    })
  );
  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.065),
    new THREE.MeshBasicMaterial({ color: '#ffffff' })
  );
  diamond.position.set(0, 0.14, 0);
  const light = new THREE.PointLight('#fff8de', 2.2, 4.5);
  light.position.set(0, 0.2, 0);
  g.add(band, diamond, light);
  g.visible = false;
  return g;
}

export function createVoxelCharacter({ name, isFemale }) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skin = voxelMat('#f2c29b');
  const hair = voxelMat(isFemale ? '#1c1220' : '#1b1824', { roughness: 0.85 });

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), skin);
  head.position.set(0, 1.72, 0);
  head.castShadow = true;
  body.add(head);

  // Eyes + highlights
  const eyeMat = voxelMat('#1a1026');
  const shineMat = voxelMat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.35 });
  for (const sx of [-0.13, 0.13]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.05), eyeMat);
    eye.position.set(sx, 1.74, 0.27);
    body.add(eye);
    const shine = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.055), shineMat);
    shine.position.set(sx + 0.02, 1.77, 0.275);
    body.add(shine);
  }

  // Blush + Smile
  const blushMat = voxelMat('#ff94b2', { roughness: 0.9 });
  for (const sx of [-0.19, 0.19]) {
    const blush = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.04), blushMat);
    blush.position.set(sx, 1.65, 0.27);
    body.add(blush);
  }
  const smile = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.04), voxelMat('#c45b74'));
  smile.position.set(0, 1.6, 0.27);
  body.add(smile);

  // Hair
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.62), hair);
  hairTop.position.set(0, 1.98, -0.01);
  hairTop.castShadow = true;
  body.add(hairTop);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.6, isFemale ? 0.95 : 0.42, 0.16), hair);
  hairBack.position.set(0, isFemale ? 1.52 : 1.78, -0.26);
  hairBack.castShadow = true;
  body.add(hairBack);

  if (isFemale) {
    for (const sx of [-0.28, 0.28]) {
      const strand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 0.24), hair);
      strand.position.set(sx, 1.56, 0.06);
      body.add(strand);
    }
    const clip = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.1, 0.08),
      voxelMat('#ff6b9d', { emissive: '#ff6b9d', emissiveIntensity: 0.25 })
    );
    clip.position.set(0.22, 1.96, 0.22);
    body.add(clip);
  } else {
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.18), hair);
    fringe.position.set(0, 1.91, 0.22);
    body.add(fringe);
  }

  // Torso / Outfit
  const torsoMat = isFemale
    ? voxelMat('#e85d8d', { emissive: '#ff6b9d', emissiveIntensity: 0.08 })
    : voxelMat('#d9ecff');
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.66, 0.34), torsoMat);
  torso.position.set(0, 1.12, 0);
  torso.castShadow = true;
  body.add(torso);

  if (isFemale) {
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.44, 0.44),
      voxelMat('#d6457a', { emissive: '#ff5d96', emissiveIntensity: 0.08 })
    );
    skirt.position.set(0, 0.68, 0);
    skirt.castShadow = true;
    body.add(skirt);
  } else {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.36), voxelMat('#ffffff'));
    collar.position.set(0, 1.43, 0.01);
    body.add(collar);
  }

  // Articulated Arms with SHOULDER + ELBOW joints
  const upperArmMat = isFemale ? skin : voxelMat('#d9ecff');
  const forearmMat = skin;

  function makeArm(side) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.37, 1.38, 0);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), upperArmMat);
    upper.position.set(0, -0.15, 0);
    upper.castShadow = true;
    shoulderPivot.add(upper);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.3, 0);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.18), forearmMat);
    forearm.position.set(0, -0.14, 0);
    forearm.castShadow = true;
    elbowPivot.add(forearm);
    shoulderPivot.add(elbowPivot);

    body.add(shoulderPivot);
    return { shoulderPivot, elbowPivot };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Bouquet hidden behind Aham's back until proposal reveal
  let bouquet = null;
  let ringSparkle = null;
  if (!isFemale) {
    bouquet = createBouquet();
    bouquet.visible = false;
    bouquet.position.set(0.05, 0.92, -0.38);
    body.add(bouquet);

    ringSparkle = createRingSparkle();
    ringSparkle.position.set(0, 1.25, 0.65);
    body.add(ringSparkle);
  }

  // Legs (hip pivot)
  const legMat = isFemale ? skin : voxelMat('#232c45');
  const shoeMat = voxelMat(isFemale ? '#ff85ad' : '#1b1d2b');

  function makeLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.15, 0.72, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), legMat);
    leg.position.set(0, -0.31, 0);
    leg.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.3), shoeMat);
    shoe.position.set(0, -0.65, 0.04);
    pivot.add(leg, shoe);
    body.add(pivot);
    return pivot;
  }

  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  // Always-visible Name Tag
  const nameTag = createNameTag(name, isFemale ? '#ffb3ce' : '#a8dcff');
  root.add(nameTag);

  return {
    root,
    body,
    head,
    leftArmPivot: leftArm.shoulderPivot,
    rightArmPivot: rightArm.shoulderPivot,
    leftElbowPivot: leftArm.elbowPivot,
    rightElbowPivot: rightArm.elbowPivot,
    leftLegPivot,
    rightLegPivot,
    bouquet,
    ringSparkle,
    nameTag,
    walkPhase: 0,
    setWalking(speed, dt) {
      if (speed > 0.1) {
        this.walkPhase += dt * Math.min(10, 4 + speed * 1.4);
        const swing = Math.sin(this.walkPhase) * 0.55;
        this.leftLegPivot.rotation.x = swing;
        this.rightLegPivot.rotation.x = -swing;
        this.leftArmPivot.rotation.set(-swing * 0.65, 0, 0);
        this.rightArmPivot.rotation.set(swing * 0.65, 0, 0);
        this.leftElbowPivot.rotation.set(-0.18, 0, 0);
        this.rightElbowPivot.rotation.set(-0.18, 0, 0);
        this.body.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.07;
      } else {
        this.leftLegPivot.rotation.x *= 0.82;
        this.rightLegPivot.rotation.x *= 0.82;
        this.leftArmPivot.rotation.x *= 0.82;
        this.rightArmPivot.rotation.x *= 0.82;
        this.leftElbowPivot.rotation.x *= 0.82;
        this.rightElbowPivot.rotation.x *= 0.82;
        this.body.position.y *= 0.82;
      }
    },
    setSeated() {
      this.body.position.y = -0.26;
      this.leftLegPivot.rotation.x = -1.35;
      this.rightLegPivot.rotation.x = -1.35;
      this.leftArmPivot.rotation.set(-0.35, 0, 0.12);
      this.rightArmPivot.rotation.set(-0.35, 0, -0.12);
      this.leftElbowPivot.rotation.set(-0.5, 0, 0);
      this.rightElbowPivot.rotation.set(-0.5, 0, 0);
    },
    setCoupleHold(isPartner, dipAmount = 0) {
      // Natural slow-dance frame using shoulder + elbow joints so hands meet cleanly
      if (isPartner) {
        // Aham: right hand gently on her waist, left arm extended holding her right hand
        this.rightArmPivot.rotation.set(-0.85, 0, -0.35);
        this.rightElbowPivot.rotation.set(-0.8, 0, 0.35);
        this.leftArmPivot.rotation.set(-1.1, 0, 0.35);
        this.leftElbowPivot.rotation.set(-0.5, 0, 0);
        this.body.rotation.x = 0.08 * dipAmount;
      } else {
        // Yajushi: left hand resting on his shoulder, right hand joined with his left hand
        this.leftArmPivot.rotation.set(-1.35, 0, 0.32);
        this.leftElbowPivot.rotation.set(-0.55, 0, -0.25);
        this.rightArmPivot.rotation.set(-1.05, 0, -0.32);
        this.rightElbowPivot.rotation.set(-0.5, 0, 0);
        this.body.rotation.x = -0.45 * dipAmount; // gentle dip!
      }
    },
    setKneeling(k) {
      this.body.position.y = -0.36 * k;
      this.leftLegPivot.rotation.x = -1.35 * k;
      this.rightLegPivot.rotation.x = 1.25 * k;
      this.body.rotation.z = 0;
    },
    setHoldingBouquet(progress) {
      if (!this.bouquet) return;
      if (progress <= 0.01) {
        this.bouquet.visible = false;
        this.bouquet.position.set(0.05, 0.92, -0.38);
        return;
      }
      this.bouquet.visible = true;
      const p = Math.min(1, progress);
      this.bouquet.position.set(
        THREE.MathUtils.lerp(0.05, 0.0, p),
        THREE.MathUtils.lerp(0.92, 1.06, p),
        THREE.MathUtils.lerp(-0.38, 0.72, p)
      );
      this.leftArmPivot.rotation.set(-0.95 * p, 0, -0.22 * p);
      this.rightArmPivot.rotation.set(-0.95 * p, 0, 0.22 * p);
      this.leftElbowPivot.rotation.set(-0.55 * p, 0, 0);
      this.rightElbowPivot.rotation.set(-0.55 * p, 0, 0);
    },
    resetPose() {
      this.body.position.y = 0;
      this.body.rotation.set(0, 0, 0);
      this.leftArmPivot.rotation.set(0, 0, 0);
      this.rightArmPivot.rotation.set(0, 0, 0);
      this.leftElbowPivot.rotation.set(0, 0, 0);
      this.rightElbowPivot.rotation.set(0, 0, 0);
      this.leftLegPivot.rotation.set(0, 0, 0);
      this.rightLegPivot.rotation.set(0, 0, 0);
      if (this.bouquet) {
        this.bouquet.visible = false;
        this.bouquet.position.set(0.05, 0.92, -0.38);
      }
      if (this.ringSparkle) {
        this.ringSparkle.visible = false;
      }
    },
  };
}

export class HeartParticles {
  constructor(scene) {
    this.scene = scene;
    this.hearts = [];
    this.petals = [];

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.font = '48px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💗', 32, 34);
    const tex = new THREE.CanvasTexture(canvas);
    this.mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });

    this.petalMat = new THREE.MeshBasicMaterial({
      color: '#ff6b9d',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    this.petalGeo = new THREE.PlaneGeometry(0.16, 0.12);
  }

  spawn(pos, scale = 0.42) {
    if (this.hearts.length > 56) return;
    const s = new THREE.Sprite(this.mat.clone());
    s.position.copy(pos);
    s.position.x += (Math.random() - 0.5) * 0.65;
    s.position.z += (Math.random() - 0.5) * 0.65;
    s.scale.set(scale, scale, 1);
    this.scene.add(s);
    this.hearts.push({
      sprite: s,
      life: 0,
      maxLife: 1.5 + Math.random() * 0.9,
      vy: 1.05 + Math.random() * 0.6,
      driftX: (Math.random() - 0.5) * 0.5,
      driftZ: (Math.random() - 0.5) * 0.5,
    });
  }

  spawnPetal(center) {
    if (this.petals.length > 48) return;
    const p = new THREE.Mesh(this.petalGeo, this.petalMat);
    p.position.set(
      center.x + (Math.random() - 0.5) * 5.5,
      center.y + 4.5 + Math.random() * 2.5,
      center.z + (Math.random() - 0.5) * 5.5
    );
    p.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    this.scene.add(p);
    this.petals.push({
      mesh: p,
      life: 0,
      maxLife: 3.6 + Math.random() * 1.4,
      vy: -0.95 - Math.random() * 0.45,
      sway: Math.random() * Math.PI * 2,
    });
  }

  update(dt) {
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.life += dt;
      if (h.life >= h.maxLife) {
        this.scene.remove(h.sprite);
        h.sprite.material.dispose();
        this.hearts.splice(i, 1);
        continue;
      }
      const p = h.life / h.maxLife;
      h.sprite.position.y += h.vy * dt;
      h.sprite.position.x += h.driftX * dt;
      h.sprite.position.z += h.driftZ * dt;
      h.sprite.material.opacity = 1 - p * p;
    }

    for (let i = this.petals.length - 1; i >= 0; i--) {
      const pt = this.petals[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife || pt.mesh.position.y < 0.45) {
        this.scene.remove(pt.mesh);
        this.petals.splice(i, 1);
        continue;
      }
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.x += Math.sin(pt.life * 2.2 + pt.sway) * 0.45 * dt;
      pt.mesh.rotation.x += dt * 1.5;
      pt.mesh.rotation.z += dt * 1.1;
    }
  }
}

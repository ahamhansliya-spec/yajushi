import * as THREE from 'three';

function makeSignTexture(text, { bg = '#1c1438', fg = '#fff3f8', border = '#ff85ad', width = 512, height = 110, fontSize = 36 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, width - 8, height - 8);
  ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif`;
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = border;
  ctx.shadowBlur = 16;
  ctx.fillText(text, width / 2, height / 2 + 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function makePlaceholderTexture(title, subtitle, color1 = '#2a1b54', color2 = '#ff6b9d') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 384);
  grad.addColorStop(0, color1);
  grad.addColorStop(1, color2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 54px serif';
  ctx.textAlign = 'center';
  ctx.fillText('💗', 256, 145);

  ctx.font = 'bold 30px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';
  ctx.fillText(title, 256, 225);

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '20px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';
  ctx.fillText(subtitle, 256, 268);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function buildWorld(scene, config) {
  const mat = (color, opts = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.78,
      metalness: opts.metalness ?? 0.05,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    });

  // --- Lighting ---
  const hemiLight = new THREE.HemisphereLight('#a9b8ff', '#1c2b3a', 0.85);
  scene.add(hemiLight);

  const moonLight = new THREE.DirectionalLight('#dfe8ff', 1.15);
  moonLight.position.set(-24, 34, -22);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.near = 5;
  moonLight.shadow.camera.far = 90;
  const d = 36;
  moonLight.shadow.camera.left = -d;
  moonLight.shadow.camera.right = d;
  moonLight.shadow.camera.top = d;
  moonLight.shadow.camera.bottom = -d;
  scene.add(moonLight);

  // Proposal & Dance spotlights
  const proposalSpot = new THREE.PointLight('#fff0f6', 0, 28, 1.3);
  proposalSpot.position.set(0, 8, -10.5);
  scene.add(proposalSpot);

  const danceSpot = new THREE.PointLight('#ff9ec2', 0, 16, 1.2);
  danceSpot.position.set(9.2, 6.5, 0.5);
  scene.add(danceSpot);

  // --- Night Sky, Stars & Big Moon ---
  scene.background = new THREE.Color('#13163b');
  scene.fog = new THREE.FogExp2('#161b44', 0.01);

  const starGeo = new THREE.BufferGeometry();
  const starCount = 550;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 75 + Math.random() * 55;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.48;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 6;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 0.65, transparent: true, opacity: 0.9 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: '#fff8de' })
  );
  moon.position.set(-34, 34, -46);
  scene.add(moon);

  // --- Glowing Turquoise Water ---
  const waterGeo = new THREE.PlaneGeometry(190, 190, 24, 24);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#19a7b8',
    emissive: '#0e6b7a',
    emissiveIntensity: 0.48,
    roughness: 0.25,
    metalness: 0.2,
    transparent: true,
    opacity: 0.92,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = -0.35;
  water.receiveShadow = true;
  scene.add(water);

  // --- Cozy Island Base (larger to hold the grand museum comfortably) ---
  const sand = new THREE.Mesh(new THREE.CylinderGeometry(26, 29, 1.4, 32), mat('#e8cf9d'));
  sand.position.y = -0.45;
  sand.receiveShadow = true;
  scene.add(sand);

  const grass = new THREE.Mesh(new THREE.CylinderGeometry(19.5, 21, 0.36, 28), mat('#3f8f66'));
  grass.position.set(0, 0.32, -1);
  grass.receiveShadow = true;
  scene.add(grass);

  // Palm trees
  function addPalmTree(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0.25, z);
    const trunkMat = mat('#8d5b3c');
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.8, 0.55), trunkMat);
      seg.position.set(Math.sin(i * 0.25) * 0.3, i * 0.78 + 0.4, 0);
      seg.rotation.z = -0.06 * i;
      seg.castShadow = true;
      g.add(seg);
    }
    const leafMat = mat('#2ea86f');
    const topX = Math.sin(5 * 0.25) * 0.3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.65), leafMat);
      leaf.position.set(topX + Math.cos(a) * 1.15, 4.9, Math.sin(a) * 1.15);
      leaf.rotation.y = -a;
      leaf.rotation.z = -0.28;
      leaf.castShadow = true;
      g.add(leaf);
    }
    g.scale.setScalar(scale);
    scene.add(g);
  }
  addPalmTree(-18, 12, 1.05);
  addPalmTree(15, 11, 0.95);
  addPalmTree(-20, -4, 1.1);
  addPalmTree(19, -5, 1.0);
  addPalmTree(-10, -17, 0.9);
  addPalmTree(10, -17, 1.0);

  // Main Wooden Dock + Arch Sign
  const dockGroup = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 1.15), mat('#9c6b43'));
    plank.position.set(0, 0.28, 13.5 + i * 1.28);
    plank.receiveShadow = true;
    dockGroup.add(plank);
  }
  for (const sx of [-2.1, 2.1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), mat('#6f4a2e'));
    pillar.position.set(sx, 2.0, 14.5);
    dockGroup.add(pillar);
  }
  const archSign = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.92, 0.24),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(config.dockWelcomeText, { width: 640, height: 110, fontSize: 34, border: '#ffd27d' }),
    })
  );
  archSign.position.set(0, 3.85, 14.5);
  dockGroup.add(archSign);
  scene.add(dockGroup);

  // Glowing Path Stones
  const pathPoints = [
    [0, 12], [0, 9.5], [0, 7], [-2.5, 6.2], [-5.2, 5.5], [-8.0, 5.0],
    [0, 4.5], [0, 2], [0, -0.5], [0, -3], [0, -5.5],
    [3.5, 2], [6.5, 1.5], [9.5, 0.5],
  ];
  const stoneMat = mat('#fff2cc', { emissive: '#ff9ec2', emissiveIntensity: 0.75 });
  for (const [px, pz] of pathPoints) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.72), stoneMat);
    stone.position.set(px, 0.46, pz);
    scene.add(stone);
  }

  // ============================================================
  // 1. GRAND "MUSEUM OF YAJUSHI" (West wing, scales with photos)
  // ============================================================
  const photoCount = Math.max(4, config.photos.length);
  const perWall = Math.max(2, Math.ceil(photoCount / 2));
  const museumW = Math.max(12.5, perWall * 3.4 + 3.2);
  const museumD = 11.2;
  const museumH = 5.4;
  const museumCenter = new THREE.Vector3(-9.5, 0.45, 0.2);

  const museum = new THREE.Group();
  museum.position.copy(museumCenter);

  // Warm marble/wood floor
  const mFloor = new THREE.Mesh(
    new THREE.BoxGeometry(museumW, 0.22, museumD),
    mat('#e8dfd1', { roughness: 0.35, metalness: 0.12 })
  );
  mFloor.receiveShadow = true;
  museum.add(mFloor);

  // Soft rose carpet path down the center
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.04, museumD - 1.2),
    mat('#a33b62', { roughness: 0.95 })
  );
  carpet.position.set(0, 0.13, 0.2);
  museum.add(carpet);

  // Cream gallery walls (open front entrance facing +Z)
  const mWallMat = mat('#3d2c4f', { roughness: 0.8 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(museumW, museumH, 0.32), mWallMat);
  backWall.position.set(0, museumH / 2, -museumD / 2);
  museum.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, museumH, museumD), mWallMat);
  leftWall.position.set(-museumW / 2, museumH / 2, 0);
  museum.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, museumH, museumD), mWallMat);
  rightWall.position.set(museumW / 2, museumH / 2, 0);
  museum.add(rightWall);

  // High ceiling
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(museumW + 0.8, 0.4, museumD + 0.8),
    mat('#543866')
  );
  roof.position.set(0, museumH + 0.15, 0);
  museum.add(roof);

  // Entrance sign: "Museum of Yajushi"
  const mSign = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 1.0, 0.24),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('Museum of Yajushi', { width: 640, height: 110, fontSize: 40, border: '#ffd27d' }),
    })
  );
  mSign.position.set(0, museumH + 0.65, museumD / 2 + 0.2);
  museum.add(mSign);

  // Decorative columns & plants
  const colMat = mat('#f5ebd9', { roughness: 0.4 });
  for (const cx of [-museumW / 2 + 1.1, museumW / 2 - 1.1]) {
    for (const cz of [-museumD / 2 + 1.2, museumD / 2 - 1.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, museumH, 12), colMat);
      col.position.set(cx, museumH / 2, cz);
      museum.add(col);
    }
  }
  function addPlant(x, z) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.55, 10), mat('#8d5b3c'));
    pot.position.set(x, 0.38, z);
    const leaves = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 0.85), mat('#2ea86f'));
    leaves.position.set(x, 1.0, z);
    museum.add(pot, leaves);
  }
  addPlant(-museumW / 2 + 1.4, museumD / 2 - 1.0);
  addPlant(museumW / 2 - 1.4, museumD / 2 - 1.0);

  // Warm ambient gallery lighting
  const galleryLight = new THREE.PointLight('#ffe8cc', 2.6, 26);
  galleryLight.position.set(0, museumH - 0.6, 0);
  museum.add(galleryLight);

  // Clear Exit Door indicator back to the island
  const exitSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.58, 0.16),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('EXIT → Island', { width: 320, height: 74, fontSize: 28, bg: '#13382c', border: '#5ce1e6' }),
    })
  );
  exitSign.position.set(0, 3.6, museumD / 2 - 0.15);
  exitSign.rotation.y = Math.PI;
  museum.add(exitSign);

  // Build gold-framed photos automatically from config.photos
  const texLoader = new THREE.TextureLoader();
  const clickableMeshes = [];
  const mediaSpots = [];

  config.photos.forEach((photo, idx) => {
    const onBack = idx < perWall;
    const wallIdx = onBack ? idx : idx - perWall;
    const span = onBack ? museumW - 3.6 : museumD - 3.6;
    const countOnWall = onBack ? Math.min(perWall, config.photos.length) : Math.max(1, config.photos.length - perWall);
    const offset = countOnWall === 1 ? 0 : (wallIdx / (countOnWall - 1) - 0.5) * span;

    const frameGroup = new THREE.Group();
    if (onBack) {
      frameGroup.position.set(offset, 2.35, -museumD / 2 + 0.24);
    } else {
      frameGroup.position.set(-museumW / 2 + 0.24, 2.35, offset);
      frameGroup.rotation.y = Math.PI / 2;
    }

    // Large gold frame
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.45, 1.85, 0.14),
      mat('#d4af37', { metalness: 0.78, roughness: 0.28, emissive: '#8f6b14', emissiveIntensity: 0.18 })
    );
    frameGroup.add(frame);

    const placeholder = makePlaceholderTexture(photo.title, 'Tap to view full screen');
    const picMat = new THREE.MeshBasicMaterial({ map: placeholder });
    texLoader.load(photo.file, (t) => {
      picMat.map = t;
      picMat.needsUpdate = true;
    }, undefined, () => {});

    const pic = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 1.56), picMat);
    pic.position.z = 0.08;
    pic.userData = { mediaType: 'photo', mediaIndex: idx };
    frameGroup.add(pic);
    clickableMeshes.push(pic);

    // Warm caption plaque underneath
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.36),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture(photo.title, { width: 380, height: 68, fontSize: 24, bg: '#1e1626', border: '#d4af37' }),
      })
    );
    plaque.position.set(0, -1.16, 0.06);
    frameGroup.add(plaque);

    // Warm spotlight above the frame
    const spotBulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.1, 0.18),
      mat('#ffe9b8', { emissive: '#ffd27d', emissiveIntensity: 1.4 })
    );
    spotBulb.position.set(0, 1.25, 0.28);
    frameGroup.add(spotBulb);

    museum.add(frameGroup);

    const worldPos = frameGroup.position.clone().add(museumCenter);
    mediaSpots.push({
      type: 'photo',
      index: idx,
      item: photo,
      position: worldPos,
      radius: 3.2,
    });
  });

  // Separate Cinema Corner on the right wall inside the Museum
  const vidConfig = config.videos[0];
  if (vidConfig) {
    const screenGroup = new THREE.Group();
    screenGroup.position.set(museumW / 2 - 0.24, 2.55, 0);
    screenGroup.rotation.y = -Math.PI / 2;

    const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.6, 0.16), mat('#181929'));
    screenGroup.add(tvFrame);

    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(4.0, 2.25),
      new THREE.MeshBasicMaterial({
        map: makePlaceholderTexture(vidConfig.title, 'Cinema Corner — Tap to Play', '#132a4a', '#5ce1e6'),
      })
    );
    tvScreen.position.z = 0.09;
    tvScreen.userData = { mediaType: 'video', mediaIndex: 0 };
    screenGroup.add(tvScreen);
    clickableMeshes.push(tvScreen);
    museum.add(screenGroup);

    mediaSpots.push({
      type: 'video',
      index: 0,
      item: vidConfig,
      position: screenGroup.position.clone().add(museumCenter),
      radius: 3.8,
    });
  }

  scene.add(museum);

  // ============================================================
  // 2. DANCE FLOOR (Right side: x = 9.2, z = 0.5)
  // ============================================================
  const danceCenter = new THREE.Vector3(9.2, 0.5, 0.5);
  const danceTiles = [];
  const tileColors = ['#ff4d88', '#5ce1e6', '#ffd166', '#c77dff', '#72efdd'];
  for (let gx = 0; gx < 4; gx++) {
    for (let gz = 0; gz < 4; gz++) {
      const tMat = mat(tileColors[(gx + gz) % tileColors.length], {
        emissive: tileColors[(gx + gz) % tileColors.length],
        emissiveIntensity: 0.55,
      });
      const tile = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 1.15), tMat);
      tile.position.set(danceCenter.x - 1.8 + gx * 1.2, 0.5, danceCenter.z - 1.8 + gz * 1.2);
      scene.add(tile);
      danceTiles.push(tile);
    }
  }
  const danceSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.78, 0.2),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(config.danceSignText, { width: 440, height: 92, fontSize: 34, bg: '#160d2e', fg: '#ff9ec2', border: '#5ce1e6' }),
    })
  );
  danceSign.position.set(danceCenter.x, 3.3, danceCenter.z - 2.6);
  scene.add(danceSign);
  for (const sx of [-1.7, 1.7]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 0.18), mat('#3f4868'));
    p.position.set(danceCenter.x + sx, 1.8, danceCenter.z - 2.6);
    scene.add(p);
  }

  // ============================================================
  // 3. FERRIS WHEEL (Open-front cabin so both faces shine!)
  // ============================================================
  const ferrisGroup = new THREE.Group();
  ferrisGroup.position.set(14.5, 0.4, -12.5);
  scene.add(ferrisGroup);

  const standMat = mat('#5c6788');
  for (const sz of [-1.4, 1.4]) {
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 9.8, 0.4), standMat);
    legL.position.set(-1.9, 4.5, sz);
    legL.rotation.z = -0.22;
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 9.8, 0.4), standMat);
    legR.position.set(1.9, 4.5, sz);
    legR.rotation.z = 0.22;
    ferrisGroup.add(legL, legR);
  }

  const ferrisWheel = new THREE.Group();
  ferrisWheel.position.set(0, 8.4, 0);
  ferrisGroup.add(ferrisWheel);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(5.8, 0.22, 10, 28),
    mat('#ff85ad', { emissive: '#ff4d88', emissiveIntensity: 0.45 })
  );
  ferrisWheel.add(rim);

  const gondolaPivots = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 11.6, 0.12), mat('#d9e2ff'));
    spoke.rotation.z = a;
    ferrisWheel.add(spoke);

    const gPivot = new THREE.Group();
    gPivot.position.set(Math.cos(a) * 5.8, Math.sin(a) * 5.8, 0);

    // Open-front gondola seat (base + back + low front bar so characters are fully visible!)
    const seatFloor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 1.35), mat('#f2f4ff'));
    seatFloor.position.set(0, -1.0, 0);
    const seatBack = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.72, 0.14),
      mat(tileColors[i % tileColors.length], { emissive: tileColors[i % tileColors.length], emissiveIntensity: 0.3 })
    );
    seatBack.position.set(0, -0.62, -0.6);
    const frontBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.08), mat('#ffd27d'));
    frontBar.position.set(0, -0.45, 0.6);
    gPivot.add(seatFloor, seatBack, frontBar);

    ferrisWheel.add(gPivot);
    gondolaPivots.push(gPivot);
  }

  // ============================================================
  // 4. SECOND DOCK & YACHT DECK
  // ============================================================
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 1.1), mat('#8a5d3b'));
    plank.position.set(-19.5 - i * 1.1, 0.28, -9.5);
    plank.rotation.y = Math.PI / 2;
    scene.add(plank);
  }
  const yacht = new THREE.Group();
  yacht.position.set(-27.8, 0.05, -9.5);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.9, 3.6), mat('#f4f7fb'));
  const trim = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.22, 3.7), mat('#5ce1e6', { emissive: '#5ce1e6', emissiveIntensity: 0.25 }));
  trim.position.y = 0.2;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 2.2), mat('#dce8f5'));
  cabin.position.set(-1.6, 0.95, 0);
  const deckLight = new THREE.PointLight('#ffd27d', 1.6, 10);
  deckLight.position.set(1.2, 1.8, 0);
  yacht.add(hull, trim, cabin, deckLight);
  scene.add(yacht);

  // ============================================================
  // 5. PROPOSAL HEART + ROSE-PETAL AISLE + CANDLES
  // ============================================================
  const proposalCenter = new THREE.Vector3(0, 0.5, -10.5);
  const heartBulbs = [];
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3) * 0.21;
    const hz = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.19;
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.32),
      mat('#ff6b9d', { emissive: '#ff4d88', emissiveIntensity: 0.9 })
    );
    bulb.position.set(proposalCenter.x + hx, 0.52, proposalCenter.z + hz);
    scene.add(bulb);
    heartBulbs.push(bulb);
  }

  // Rose-petal aisle leading into the heart + candles that light up one by one
  const aisleCandles = [];
  const petalMat = mat('#ff5d96', { emissive: '#ff3b7a', emissiveIntensity: 0.25 });
  for (let i = 0; i < 6; i++) {
    const az = -2.2 - i * 1.25;
    // Scattered rose petals on the aisle
    for (let p = 0; p < 3; p++) {
      const pet = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.2), petalMat);
      pet.position.set((Math.random() - 0.5) * 2.0, 0.49, az + (Math.random() - 0.5) * 0.6);
      scene.add(pet);
    }
    // Left & right candles along the aisle
    for (const sx of [-1.55, 1.55]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.22), mat('#fff6e5'));
      base.position.set(sx, 0.64, az);
      const flame = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.22, 0.14),
        mat('#ffbb33', { emissive: '#ff9f1c', emissiveIntensity: 0.15 })
      );
      flame.position.set(sx, 0.92, az);
      scene.add(base, flame);
      aisleCandles.push({ flame, z: az });
    }
  }

  // Rising lanterns pool (released when she says "Yes")
  const risingLanterns = [];
  function spawnLantern() {
    if (risingLanterns.length > 26) return;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.58, 0.45),
      mat('#ffd27d', { emissive: '#ff9f1c', emissiveIntensity: 1.4 })
    );
    mesh.position.set(
      (Math.random() - 0.5) * 14,
      1.2 + Math.random() * 0.8,
      proposalCenter.z + (Math.random() - 0.5) * 8
    );
    scene.add(mesh);
    risingLanterns.push({
      mesh,
      vy: 1.2 + Math.random() * 0.9,
      drift: (Math.random() - 0.5) * 0.4,
      life: 0,
    });
  }

  return {
    hemiLight,
    moonLight,
    proposalSpot,
    danceSpot,
    water,
    stars,
    moon,
    mediaSpots,
    clickableMeshes,
    danceCenter,
    danceTiles,
    ferrisWheel,
    ferrisZone: new THREE.Vector3(11.6, 0.5, -8.5),
    gondolaPivots,
    yacht,
    yachtStandPoint: new THREE.Vector3(-26.2, 0.55, -9.5),
    yachtZone: new THREE.Vector3(-22.5, 0.5, -9.5),
    proposalCenter,
    heartBulbs,
    memoryZone: museumCenter.clone(),
    tileColors,
    spawnLantern,
    update(time, dt, isProposalBlackSky, proposalUnlocked, playerZ, isDancing) {
      water.position.y = -0.35 + Math.sin(time * 0.9) * 0.04;

      // Dance floor tiles pulse faster to the beat while dancing
      const speed = isDancing ? 8.5 : 4.2;
      for (let i = 0; i < danceTiles.length; i++) {
        const pulse = (Math.sin(time * speed + i * 0.8) + 1) * 0.5;
        danceTiles[i].material.emissiveIntensity = isDancing ? 0.5 + pulse * 1.3 : 0.25 + pulse * 0.8;
      }
      danceSpot.intensity = THREE.MathUtils.lerp(danceSpot.intensity, isDancing ? 3.8 : 0, 0.08);

      // Ferris wheel upright gondolas
      for (const p of gondolaPivots) {
        p.rotation.z = -ferrisWheel.rotation.z;
      }

      yacht.rotation.z = Math.sin(time * 1.1) * 0.025;
      yacht.position.y = 0.05 + Math.sin(time * 1.4) * 0.05;

      // Proposal heart bulbs
      for (let i = 0; i < heartBulbs.length; i++) {
        const wave = (Math.sin(time * 3.5 + i * 0.45) + 1) * 0.5;
        heartBulbs[i].material.emissiveIntensity = proposalUnlocked ? 0.8 + wave * 1.5 : 0.15 + wave * 0.2;
      }

      // Light up aisle candles one by one as she walks in!
      for (const c of aisleCandles) {
        const lit = proposalUnlocked && playerZ < c.z + 2.2;
        const target = lit ? 1.8 + Math.sin(time * 9 + c.z) * 0.35 : 0.1;
        c.flame.material.emissiveIntensity = THREE.MathUtils.lerp(c.flame.material.emissiveIntensity, target, 0.08);
      }

      // Update rising lanterns
      for (let i = risingLanterns.length - 1; i >= 0; i--) {
        const l = risingLanterns[i];
        l.life += dt;
        l.mesh.position.y += l.vy * dt;
        l.mesh.position.x += l.drift * dt;
        if (l.life > 14) {
          scene.remove(l.mesh);
          risingLanterns.splice(i, 1);
        }
      }

      // Sky fade to pure black during proposal cinematic
      if (isProposalBlackSky) {
        scene.background.lerp(new THREE.Color('#000000'), 0.05);
        scene.fog.color.lerp(new THREE.Color('#000000'), 0.05);
        hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, 0.1, 0.05);
        moonLight.intensity = THREE.MathUtils.lerp(moonLight.intensity, 0.12, 0.05);
        proposalSpot.intensity = THREE.MathUtils.lerp(proposalSpot.intensity, 4.2, 0.06);
        moon.visible = false;
        stars.visible = false;
      } else {
        scene.background.lerp(new THREE.Color('#13163b'), 0.04);
        scene.fog.color.lerp(new THREE.Color('#161b44'), 0.04);
        hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, 0.85, 0.04);
        moonLight.intensity = THREE.MathUtils.lerp(moonLight.intensity, 1.15, 0.04);
        proposalSpot.intensity = THREE.MathUtils.lerp(proposalSpot.intensity, 0, 0.05);
        moon.visible = true;
        stars.visible = true;
      }
    },
  };
}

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

function makePlaceholderTexture(title, subtitle, color1 = '#2a1b54', color2 = '#5ce1e6') {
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
  ctx.fillText('✨', 256, 145);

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
  const hemiLight = new THREE.HemisphereLight('#a9c6ff', '#1c2b3a', 0.9);
  scene.add(hemiLight);

  const moonLight = new THREE.DirectionalLight('#e4ecff', 1.2);
  moonLight.position.set(-24, 34, -22);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.near = 5;
  moonLight.shadow.camera.far = 96;
  const d = 38;
  moonLight.shadow.camera.left = -d;
  moonLight.shadow.camera.right = d;
  moonLight.shadow.camera.top = d;
  moonLight.shadow.camera.bottom = -d;
  scene.add(moonLight);

  const friendshipSpot = new THREE.PointLight('#fff3e0', 0, 28, 1.3);
  friendshipSpot.position.set(0, 8, -11.5);
  scene.add(friendshipSpot);

  const danceSpot = new THREE.PointLight('#5ce1e6', 0, 16, 1.2);
  danceSpot.position.set(10.5, 6.5, 1.0);
  scene.add(danceSpot);

  // --- Dream-World Sky: Stars, Huge Moon & Aurora Ribbons ---
  scene.background = new THREE.Color('#0f1336');
  scene.fog = new THREE.FogExp2('#131940', 0.0085);

  const starGeo = new THREE.BufferGeometry();
  const starCount = 650;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 78 + Math.random() * 60;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.48;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 6;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 0.68, transparent: true, opacity: 0.92 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Huge glowing moon
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 24, 24),
    new THREE.MeshBasicMaterial({ color: '#fff8de' })
  );
  moon.position.set(-36, 36, -54);
  scene.add(moon);

  // Aurora ribbons swaying softly across the sky
  const auroraGroup = new THREE.Group();
  const auroraColors = ['#5ce1e6', '#c77dff', '#72efdd'];
  for (let i = 0; i < 3; i++) {
    const ribbon = new THREE.Mesh(
      new THREE.PlaneGeometry(78, 12, 20, 1),
      new THREE.MeshBasicMaterial({
        color: auroraColors[i],
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ribbon.position.set(-10 + i * 12, 28 + i * 4, -52 - i * 6);
    ribbon.rotation.z = (i - 1) * 0.08;
    auroraGroup.add(ribbon);
  }
  scene.add(auroraGroup);

  // Ambient Fireflies floating around the island
  const fireflyCount = 85;
  const ffPos = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    ffPos[i * 3] = (Math.random() - 0.5) * 44;
    ffPos[i * 3 + 1] = 1.0 + Math.random() * 5.2;
    ffPos[i * 3 + 2] = (Math.random() - 0.5) * 40;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    color: '#ffe082',
    size: 0.28,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  scene.add(fireflies);

  // --- Glowing Turquoise Water ---
  const waterGeo = new THREE.PlaneGeometry(210, 210, 28, 28);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#19a7b8',
    emissive: '#0c6878',
    emissiveIntensity: 0.52,
    roughness: 0.2,
    metalness: 0.35,
    transparent: true,
    opacity: 0.92,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = -0.35;
  water.receiveShadow = true;
  scene.add(water);

  // --- Spacious Festival Island ---
  const sand = new THREE.Mesh(new THREE.CylinderGeometry(28, 31, 1.4, 34), mat('#e8cf9d'));
  sand.position.y = -0.45;
  sand.receiveShadow = true;
  scene.add(sand);

  const grass = new THREE.Mesh(new THREE.CylinderGeometry(22, 23.5, 0.36, 30), mat('#3a8f66'));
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
  addPalmTree(-20, 14, 1.05);
  addPalmTree(17, 13, 0.95);
  addPalmTree(-22, -6, 1.1);
  addPalmTree(21, -7, 1.0);
  addPalmTree(-12, -19, 0.9);
  addPalmTree(12, -19, 1.0);

  // Main Wooden Dock + "Happy New Year 2027" Neon Arch
  const dockGroup = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 1.15), mat('#9c6b43'));
    plank.position.set(0, 0.28, 13.8 + i * 1.28);
    plank.receiveShadow = true;
    dockGroup.add(plank);
  }
  for (const sx of [-2.2, 2.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.0, 0.32), mat('#6f4a2e'));
    pillar.position.set(sx, 2.1, 14.8);
    dockGroup.add(pillar);
  }
  const archSign = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.98, 0.24),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(config.dockWelcomeText, { width: 640, height: 110, fontSize: 38, bg: '#130f2e', fg: '#fff3a1', border: '#5ce1e6' }),
    })
  );
  archSign.position.set(0, 4.0, 14.8);
  dockGroup.add(archSign);
  scene.add(dockGroup);

  // Glowing Path Stones
  const pathPoints = [
    [0, 12], [0, 9.5], [0, 7], [-3, 6.2], [-6.5, 5.5],
    [0, 4.5], [0, 2], [0, -0.5], [0, -3.5], [0, -6.5],
    [3.5, 2], [6.8, 1.5], [10.0, 1.0],
  ];
  const stoneMat = mat('#fff2cc', { emissive: '#5ce1e6', emissiveIntensity: 0.72 });
  for (const [px, pz] of pathPoints) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.75), stoneMat);
    stone.position.set(px, 0.46, pz);
    scene.add(stone);
  }

  // --- Festival Decorations: Balloons, Countdown Tower, Food Stall ---
  const balloons = [];
  const balloonColors = ['#ff5d96', '#5ce1e6', '#ffd166', '#c77dff', '#72efdd'];
  for (let i = 0; i < 10; i++) {
    const bx = (i % 2 === 0 ? -1 : 1) * (3.5 + (i % 4) * 3.8);
    const bz = 10 - Math.floor(i / 2) * 5.2;
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 12),
      mat(balloonColors[i % balloonColors.length], { emissive: balloonColors[i % balloonColors.length], emissiveIntensity: 0.3 })
    );
    b.position.set(bx, 3.0 + (i % 3) * 0.4, bz);
    scene.add(b);
    balloons.push(b);
  }

  // Countdown Tower near the plaza
  const tower = new THREE.Group();
  tower.position.set(5.2, 0.45, 9.2);
  tower.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.2, 1.4), mat('#2d2b55')));
  const towerSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.85, 0.18),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('2027', { width: 220, height: 100, fontSize: 54, bg: '#0c0f26', fg: '#ffd27d', border: '#5ce1e6' }),
    })
  );
  towerSign.position.set(0, 2.5, 0.76);
  tower.add(towerSign);
  scene.add(tower);

  // Cozy Festival Food Stall
  const stall = new THREE.Group();
  stall.position.set(-5.8, 0.45, 10.6);
  stall.add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 1.6), mat('#8d5b3c')));
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 2.0), mat('#ff5d96', { emissive: '#ff4d88', emissiveIntensity: 0.2 }));
  canopy.position.y = 2.4;
  stall.add(canopy);
  for (const sx of [-1.5, 1.5]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.14), mat('#f5ebd9'));
    p.position.set(sx, 1.2, 0.7);
    stall.add(p);
  }
  const stallLight = new THREE.PointLight('#ffe082', 1.6, 8);
  stallLight.position.set(0, 2.0, 0.5);
  stall.add(stallLight);
  scene.add(stall);

  // --- Surprise Gift Boxes (editable friendship notes in config.js) ---
  const giftPositions = [
    new THREE.Vector3(-4.2, 0.72, 7.6),
    new THREE.Vector3(6.8, 0.72, 6.2),
    new THREE.Vector3(3.2, 0.72, -4.5),
  ];
  const giftSpots = [];
  config.giftNotes.forEach((note, idx) => {
    const pos = giftPositions[idx % giftPositions.length];
    const g = new THREE.Group();
    g.position.copy(pos);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.68), mat(balloonColors[idx % balloonColors.length], { emissive: balloonColors[idx % balloonColors.length], emissiveIntensity: 0.2 })));
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.72), mat('#ffd27d', { emissive: '#ffbb33', emissiveIntensity: 0.45 }));
    rib.position.y = 0.22;
    g.add(rib);
    scene.add(g);
    giftSpots.push({ index: idx, note, position: pos, radius: 2.3 });
  });

  // --- 10 Hidden Collectible Stars ---
  const starSpots = [
    [0, 1.1, 13.5], [4.5, 1.1, 10.5], [-4.5, 1.1, 10.5],
    [8.2, 1.1, 5.5], [-8.5, 1.1, 7.5], [-11.5, 1.2, -1.0],
    [-6.0, 1.2, -2.5], [10.5, 1.1, -5.5], [-3.8, 1.1, -9.0],
    [3.8, 1.1, -9.0],
  ];
  const collectibles = starSpots.map(([x, y, z]) => {
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36),
      mat('#ffd27d', { emissive: '#ffbb33', emissiveIntensity: 1.5, metalness: 0.4, roughness: 0.2 })
    );
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return { mesh, collected: false };
  });

  // ============================================================
  // GRAND "MUSEUM OF YAJUSHI" (Double Size, Chandeliers, Cinema Room)
  // ============================================================
  const photoCount = Math.max(4, config.photos.length);
  const perWall = Math.max(2, Math.ceil(photoCount / 2));
  const museumW = Math.max(16.5, perWall * 3.8 + 4.5);
  const museumD = 14.2;
  const museumH = 6.2;
  const museumCenter = new THREE.Vector3(-11.2, 0.45, 0.2);

  const museum = new THREE.Group();
  museum.position.copy(museumCenter);

  const mFloor = new THREE.Mesh(
    new THREE.BoxGeometry(museumW, 0.24, museumD),
    mat('#ebe2d5', { roughness: 0.28, metalness: 0.18 })
  );
  mFloor.receiveShadow = true;
  museum.add(mFloor);

  const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, museumD - 1.2), mat('#2c4b8a', { roughness: 0.95 }));
  carpet.position.set(0, 0.14, 0.2);
  museum.add(carpet);

  const mWallMat = mat('#35294d', { roughness: 0.8 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(museumW, museumH, 0.34), mWallMat);
  backWall.position.set(0, museumH / 2, -museumD / 2);
  museum.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.34, museumH, museumD), mWallMat);
  leftWall.position.set(-museumW / 2, museumH / 2, 0);
  museum.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.34, museumH, museumD), mWallMat);
  rightWall.position.set(museumW / 2, museumH / 2, 0);
  museum.add(rightWall);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(museumW + 0.8, 0.42, museumD + 0.8), mat('#4b3563'));
  roof.position.set(0, museumH + 0.18, 0);
  museum.add(roof);

  const mSign = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 1.08, 0.24),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('Museum of Yajushi', { width: 640, height: 110, fontSize: 40, border: '#ffd27d' }),
    })
  );
  mSign.position.set(0, museumH + 0.72, museumD / 2 + 0.2);
  museum.add(mSign);

  // Chandeliers hanging from the high ceiling
  for (const cx of [-museumW / 4, museumW / 4]) {
    const chand = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.1, 8, 18),
      mat('#ffd27d', { emissive: '#ffbb33', emissiveIntensity: 1.2 })
    );
    chand.position.set(cx, museumH - 0.9, 0);
    chand.rotation.x = Math.PI / 2;
    museum.add(chand);
  }
  const galleryLight = new THREE.PointLight('#ffe8cc', 3.0, 32);
  galleryLight.position.set(0, museumH - 0.8, 0);
  museum.add(galleryLight);

  // Decorative columns
  const colMat = mat('#f5ebd9', { roughness: 0.35 });
  for (const cx of [-museumW / 2 + 1.2, museumW / 2 - 1.2]) {
    for (const cz of [-museumD / 2 + 1.3, museumD / 2 - 1.3]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, museumH, 12), colMat);
      col.position.set(cx, museumH / 2, cz);
      museum.add(col);
    }
  }

  // Exit sign
  const exitSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.62, 0.16),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('EXIT → Festival', { width: 320, height: 74, fontSize: 28, bg: '#13382c', border: '#5ce1e6' }),
    })
  );
  exitSign.position.set(0, 3.8, museumD / 2 - 0.15);
  exitSign.rotation.y = Math.PI;
  museum.add(exitSign);

  // Gold-framed clickable photos
  const texLoader = new THREE.TextureLoader();
  const clickableMeshes = [];
  const mediaSpots = [];

  config.photos.forEach((photo, idx) => {
    const onBack = idx < perWall;
    const wallIdx = onBack ? idx : idx - perWall;
    const span = onBack ? museumW - 4.4 : museumD - 4.4;
    const countOnWall = onBack ? Math.min(perWall, config.photos.length) : Math.max(1, config.photos.length - perWall);
    const offset = countOnWall === 1 ? 0 : (wallIdx / (countOnWall - 1) - 0.5) * span;

    const frameGroup = new THREE.Group();
    if (onBack) {
      frameGroup.position.set(offset, 2.55, -museumD / 2 + 0.26);
    } else {
      frameGroup.position.set(-museumW / 2 + 0.26, 2.55, offset);
      frameGroup.rotation.y = Math.PI / 2;
    }

    frameGroup.add(new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 2.05, 0.14),
      mat('#d4af37', { metalness: 0.78, roughness: 0.28, emissive: '#8f6b14', emissiveIntensity: 0.18 })
    ));

    const picMat = new THREE.MeshBasicMaterial({ map: makePlaceholderTexture(photo.title, 'Tap to view full screen') });
    texLoader.load(photo.file, (t) => {
      picMat.map = t;
      picMat.needsUpdate = true;
    }, undefined, () => {});

    const pic = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 1.72), picMat);
    pic.position.z = 0.08;
    pic.userData = { mediaType: 'photo', mediaIndex: idx };
    frameGroup.add(pic);
    clickableMeshes.push(pic);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.38),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture(photo.title, { width: 380, height: 68, fontSize: 24, bg: '#1e1626', border: '#d4af37' }),
      })
    );
    plaque.position.set(0, -1.28, 0.06);
    frameGroup.add(plaque);

    const spotBulb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.18), mat('#ffe9b8', { emissive: '#ffd27d', emissiveIntensity: 1.4 }));
    spotBulb.position.set(0, 1.35, 0.28);
    frameGroup.add(spotBulb);

    museum.add(frameGroup);
    mediaSpots.push({ type: 'photo', index: idx, item: photo, position: frameGroup.position.clone().add(museumCenter), radius: 3.4 });
  });

  // Cinema Room video screen
  const vidConfig = config.videos[0];
  if (vidConfig) {
    const screenGroup = new THREE.Group();
    screenGroup.position.set(museumW / 2 - 0.26, 2.75, 0);
    screenGroup.rotation.y = -Math.PI / 2;
    screenGroup.add(new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.8, 0.16), mat('#181929')));
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.45),
      new THREE.MeshBasicMaterial({ map: makePlaceholderTexture(vidConfig.title, 'Cinema Room — Tap to Play', '#132a4a', '#5ce1e6') })
    );
    tvScreen.position.z = 0.09;
    tvScreen.userData = { mediaType: 'video', mediaIndex: 0 };
    screenGroup.add(tvScreen);
    clickableMeshes.push(tvScreen);
    museum.add(screenGroup);
    mediaSpots.push({ type: 'video', index: 0, item: vidConfig, position: screenGroup.position.clone().add(museumCenter), radius: 4.0 });
  }
  scene.add(museum);

  // ============================================================
  // DANCE FLOOR
  // ============================================================
  const danceCenter = new THREE.Vector3(10.5, 0.5, 1.0);
  const danceTiles = [];
  const tileColors = ['#ff5d96', '#5ce1e6', '#ffd166', '#c77dff', '#72efdd'];
  for (let gx = 0; gx < 4; gx++) {
    for (let gz = 0; gz < 4; gz++) {
      const tMat = mat(tileColors[(gx + gz) % tileColors.length], { emissive: tileColors[(gx + gz) % tileColors.length], emissiveIntensity: 0.55 });
      const tile = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 1.15), tMat);
      tile.position.set(danceCenter.x - 1.8 + gx * 1.2, 0.5, danceCenter.z - 1.8 + gz * 1.2);
      scene.add(tile);
      danceTiles.push(tile);
    }
  }
  const danceSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.78, 0.2),
    new THREE.MeshBasicMaterial({ map: makeSignTexture(config.danceSignText, { width: 440, height: 92, fontSize: 34, bg: '#160d2e', fg: '#ff9ec2', border: '#5ce1e6' }) })
  );
  danceSign.position.set(danceCenter.x, 3.3, danceCenter.z - 2.6);
  scene.add(danceSign);
  for (const sx of [-1.7, 1.7]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 0.18), mat('#3f4868'));
    p.position.set(danceCenter.x + sx, 1.8, danceCenter.z - 2.6);
    scene.add(p);
  }

  // ============================================================
  // FERRIS WHEEL (open-front cabin!)
  // ============================================================
  const ferrisGroup = new THREE.Group();
  ferrisGroup.position.set(15.5, 0.4, -12.5);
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
  ferrisWheel.add(new THREE.Mesh(new THREE.TorusGeometry(5.8, 0.22, 10, 28), mat('#5ce1e6', { emissive: '#5ce1e6', emissiveIntensity: 0.45 })));
  const gondolaPivots = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 11.6, 0.12), mat('#d9e2ff'));
    spoke.rotation.z = a;
    ferrisWheel.add(spoke);
    const gPivot = new THREE.Group();
    gPivot.position.set(Math.cos(a) * 5.8, Math.sin(a) * 5.8, 0);
    const seatFloor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 1.35), mat('#f2f4ff'));
    seatFloor.position.set(0, -1.0, 0);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 0.14), mat(tileColors[i % tileColors.length], { emissive: tileColors[i % tileColors.length], emissiveIntensity: 0.3 }));
    seatBack.position.set(0, -0.62, -0.6);
    const frontBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.08), mat('#ffd27d'));
    frontBar.position.set(0, -0.45, 0.6);
    gPivot.add(seatFloor, seatBack, frontBar);
    ferrisWheel.add(gPivot);
    gondolaPivots.push(gPivot);
  }

  // ============================================================
  // SECOND DOCK & YACHT
  // ============================================================
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 1.1), mat('#8a5d3b'));
    plank.position.set(-22.5 - i * 1.1, 0.28, -9.5);
    plank.rotation.y = Math.PI / 2;
    scene.add(plank);
  }
  const yacht = new THREE.Group();
  yacht.position.set(-30.8, 0.05, -9.5);
  yacht.add(new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.9, 3.6), mat('#f4f7fb')));
  const trim = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.22, 3.7), mat('#5ce1e6', { emissive: '#5ce1e6', emissiveIntensity: 0.25 }));
  trim.position.y = 0.2;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 2.2), mat('#dce8f5'));
  cabin.position.set(-1.6, 0.95, 0);
  const deckLight = new THREE.PointLight('#ffd27d', 1.6, 10);
  deckLight.position.set(1.2, 1.8, 0);
  yacht.add(trim, cabin, deckLight);
  scene.add(yacht);

  // ============================================================
  // FRIENDSHIP CORNER (Ring of flowers & glowing lights — open from the start!)
  // ============================================================
  const friendshipCenter = new THREE.Vector3(0, 0.5, -11.5);
  const ringBulbs = [];
  const flowerRingCount = 24;
  for (let i = 0; i < flowerRingCount; i++) {
    const a = (i / flowerRingCount) * Math.PI * 2;
    const rx = Math.cos(a) * 3.4;
    const rz = Math.sin(a) * 3.4;
    const col = balloonColors[i % balloonColors.length];
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.34), mat(col, { emissive: col, emissiveIntensity: 0.95 }));
    bulb.position.set(friendshipCenter.x + rx, 0.56, friendshipCenter.z + rz);
    scene.add(bulb);
    ringBulbs.push(bulb);
  }
  const cornerSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.72, 0.18),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('Friendship Corner ✨', { width: 420, height: 84, fontSize: 32, bg: '#161036', fg: '#fff3a1', border: '#5ce1e6' }) })
  );
  cornerSign.position.set(friendshipCenter.x, 3.1, friendshipCenter.z - 4.0);
  scene.add(cornerSign);

  // Rising lanterns pool
  const risingLanterns = [];
  function spawnLantern() {
    if (risingLanterns.length > 32) return;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.58, 0.45), mat('#ffd27d', { emissive: '#ff9f1c', emissiveIntensity: 1.5 }));
    mesh.position.set((Math.random() - 0.5) * 16, 1.3 + Math.random() * 0.8, friendshipCenter.z + (Math.random() - 0.5) * 10);
    scene.add(mesh);
    risingLanterns.push({ mesh, vy: 1.2 + Math.random() * 0.9, drift: (Math.random() - 0.5) * 0.4, life: 0 });
  }

  return {
    hemiLight,
    moonLight,
    friendshipSpot,
    danceSpot,
    water,
    stars,
    moon,
    mediaSpots,
    clickableMeshes,
    giftSpots,
    collectibles,
    danceCenter,
    danceTiles,
    ferrisWheel,
    ferrisZone: new THREE.Vector3(12.6, 0.5, -8.5),
    gondolaPivots,
    yacht,
    yachtStandPoint: new THREE.Vector3(-29.2, 0.55, -9.5),
    yachtZone: new THREE.Vector3(-25.5, 0.5, -9.5),
    friendshipCenter,
    memoryZone: museumCenter.clone(),
    spawnLantern,
    update(time, dt, isBlackSky, isDancing) {
      water.position.y = -0.35 + Math.sin(time * 0.9) * 0.04;

      // Aurora sway
      auroraGroup.rotation.y = Math.sin(time * 0.12) * 0.08;

      // Bobbing balloons
      for (let i = 0; i < balloons.length; i++) {
        balloons[i].position.y += Math.sin(time * 1.8 + i) * 0.004;
      }

      // Spin collectible stars
      for (const c of collectibles) {
        if (!c.collected) {
          c.mesh.rotation.y = time * 2.2;
          c.mesh.position.y = 1.15 + Math.sin(time * 3.0 + c.mesh.position.x) * 0.18;
        }
      }

      // Dance floor tiles pulse to the beat
      const speed = isDancing ? 8.5 : 4.2;
      for (let i = 0; i < danceTiles.length; i++) {
        const pulse = (Math.sin(time * speed + i * 0.8) + 1) * 0.5;
        danceTiles[i].material.emissiveIntensity = isDancing ? 0.5 + pulse * 1.3 : 0.25 + pulse * 0.8;
      }
      danceSpot.intensity = THREE.MathUtils.lerp(danceSpot.intensity, isDancing ? 3.8 : 0, 0.08);

      for (const p of gondolaPivots) p.rotation.z = -ferrisWheel.rotation.z;

      yacht.rotation.z = Math.sin(time * 1.1) * 0.025;
      yacht.position.y = 0.05 + Math.sin(time * 1.4) * 0.05;

      // Friendship ring glow
      for (let i = 0; i < ringBulbs.length; i++) {
        const wave = (Math.sin(time * 3.6 + i * 0.45) + 1) * 0.5;
        ringBulbs[i].material.emissiveIntensity = 0.75 + wave * 1.35;
      }

      // Rising lanterns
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

      // Sky fade to pure black for Friendship Corner fireworks finale
      if (isBlackSky) {
        scene.background.lerp(new THREE.Color('#000000'), 0.05);
        scene.fog.color.lerp(new THREE.Color('#000000'), 0.05);
        hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, 0.1, 0.05);
        moonLight.intensity = THREE.MathUtils.lerp(moonLight.intensity, 0.12, 0.05);
        friendshipSpot.intensity = THREE.MathUtils.lerp(friendshipSpot.intensity, 4.2, 0.06);
        moon.visible = false;
        stars.visible = false;
        auroraGroup.visible = false;
      } else {
        scene.background.lerp(new THREE.Color('#0f1336'), 0.04);
        scene.fog.color.lerp(new THREE.Color('#131940'), 0.04);
        hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, 0.9, 0.04);
        moonLight.intensity = THREE.MathUtils.lerp(moonLight.intensity, 1.2, 0.04);
        friendshipSpot.intensity = THREE.MathUtils.lerp(friendshipSpot.intensity, 0, 0.05);
        moon.visible = true;
        stars.visible = true;
        auroraGroup.visible = true;
      }
    },
  };
}

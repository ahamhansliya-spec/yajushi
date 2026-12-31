import * as THREE from 'three';
import { CONFIG } from './config.js';
import { AudioManager } from './audio.js';
import { InputController } from './controls.js';
import { createVoxelCharacter, HeartParticles } from './characters.js';
import { buildWorld } from './world.js';
import { FireworksSystem } from './fireworks.js';

// --- DOM References ---
const canvas = document.getElementById('game-canvas');
const loadingScreen = document.getElementById('loading-screen');
const loadingFill = document.getElementById('loading-fill');

const countdownScreen = document.getElementById('countdown-screen');
const countdownStarsCanvas = document.getElementById('countdown-stars');
const countdownHeading = document.getElementById('countdown-heading');
const countdownSubtitle = document.getElementById('countdown-subtitle');
const countdownTimer = document.getElementById('countdown-timer');
const cdDays = document.getElementById('cd-days');
const cdHours = document.getElementById('cd-hours');
const cdMinutes = document.getElementById('cd-minutes');
const cdSeconds = document.getElementById('cd-seconds');
const beginBtn = document.getElementById('begin-btn');

const hud = document.getElementById('hud');
const hintPill = document.getElementById('hint-pill');
const starPill = document.getElementById('star-pill');
const lanternBtn = document.getElementById('lantern-btn');
const muteBtn = document.getElementById('mute-btn');
const actionBar = document.getElementById('action-bar');
const actionBtn = document.getElementById('action-btn');

const joystickZone = document.getElementById('joystick-zone');
const joystickKnob = document.getElementById('joystick-knob');

const mediaModal = document.getElementById('media-modal');
const mediaClose = document.getElementById('media-close');
const mediaPrev = document.getElementById('media-prev');
const mediaNext = document.getElementById('media-next');
const mediaBody = document.getElementById('media-body');
const mediaTitle = document.getElementById('media-title');
const mediaCaption = document.getElementById('media-caption');

const cinemaTop = document.getElementById('cinema-top');
const cinemaBottom = document.getElementById('cinema-bottom');

const friendshipOverlay = document.getElementById('friendship-overlay');
const friendshipBanner = document.getElementById('friendship-banner');
const friendshipText = document.getElementById('friendship-text');

// Editable initial text
countdownHeading.textContent = CONFIG.countdownTitle;
countdownSubtitle.textContent = CONFIG.countdownSubtitle;
beginBtn.textContent = CONFIG.beginButton;
friendshipText.textContent = CONFIG.friendshipMessage;

// --- Starry Canvas for Countdown Screen ---
function startCountdownStars() {
  const ctx = countdownStarsCanvas.getContext('2d');
  const resize = () => {
    countdownStarsCanvas.width = window.innerWidth;
    countdownStarsCanvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  const stars = Array.from({ length: 130 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.7 + Math.random() * 2.0,
    speed: 0.8 + Math.random() * 2.2,
    phase: Math.random() * Math.PI * 2,
  }));

  function draw(t) {
    if (!countdownScreen.classList.contains('active')) return;
    const w = countdownStarsCanvas.width;
    const h = countdownStarsCanvas.height;
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      const alpha = 0.25 + 0.75 * ((Math.sin(t * 0.001 * s.speed + s.phase) + 1) * 0.5);
      ctx.fillStyle = `rgba(255, 248, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

// --- Three.js Setup ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 260);

const world = buildWorld(scene, CONFIG);
const fireworks = new FireworksSystem(scene);
const hearts = new HeartParticles(scene);
const audio = new AudioManager(CONFIG.music.background);
const input = new InputController(canvas, joystickZone, joystickKnob);

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

// Characters
const yajushi = createVoxelCharacter({ name: CONFIG.playerName, isFemale: true });
const aham = createVoxelCharacter({ name: CONFIG.partnerName, isFemale: false });

const START_POS = new THREE.Vector3(0, 0.48, 17.5);
yajushi.root.position.copy(START_POS);
aham.root.position.set(1.3, 0.48, 17.8);
yajushi.root.rotation.y = Math.PI;
aham.root.rotation.y = Math.PI;
scene.add(yajushi.root);
scene.add(aham.root);

// --- State ---
let gameStarted = false;
let flyoverActive = false;
let flyoverTimer = 0;
const FLYOVER_DURATION = 4.2;

let starsCollected = 0;
let friendSceneActive = false;
let friendPhase = 'idle'; // idle | kneel | spin360 | finale | hug | done
let friendTimer = 0;
let textFinaleFired = false;
let friendCooldown = 0;

let isDancing = false;
let danceTimer = 0;
const DANCE_DURATION = 30.0;

let isRidingFerris = false;
let ferrisRideTimer = 0;
const FERRIS_DURATION = 25.0;

let isOnYacht = false;
let currentAction = null;
let heartCooldown = 2.4;
let petalCooldown = 0.28;
let fireworkCooldown = 0.8;
let mediaOpen = false;
let currentMediaType = 'photo';
let currentMediaIndex = 0;
let isNewYearReached = false;

function setHint(text) {
  if (hintPill.textContent !== text) hintPill.textContent = text;
}

function setCinemaBars(visible) {
  cinemaTop.classList.toggle('hidden', !visible);
  cinemaBottom.classList.toggle('hidden', !visible);
}

// --- Countdown Logic ---
const urlParams = new URLSearchParams(window.location.search);
const previewMode = urlParams.get('preview') === '1';
const targetMs = new Date(CONFIG.targetDate).getTime();

function showNewYearReady() {
  if (isNewYearReached) return;
  isNewYearReached = true;
  countdownHeading.textContent = CONFIG.newYearTitle;
  countdownSubtitle.textContent = CONFIG.newYearSubtitle;
  countdownTimer.classList.add('hidden');
  beginBtn.classList.remove('hidden');
}

function updateCountdown() {
  if (previewMode) {
    showNewYearReady();
    return;
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    showNewYearReady();
    return;
  }
  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const m = Math.floor((diff / (1000 * 60)) % 60);
  const s = Math.floor((diff / 1000) % 60);
  cdDays.textContent = String(d).padStart(2, '0');
  cdHours.textContent = String(h).padStart(2, '0');
  cdMinutes.textContent = String(m).padStart(2, '0');
  cdSeconds.textContent = String(s).padStart(2, '0');
}

loadingFill.style.width = '100%';
setTimeout(() => {
  loadingScreen.classList.remove('active');
  countdownScreen.classList.add('active');
  startCountdownStars();
  updateCountdown();
  setInterval(updateCountdown, 500);
}, 400);

beginBtn.addEventListener('click', () => {
  audio.unlockAndStartBg();
  countdownScreen.classList.remove('active');
  hud.classList.remove('hidden');
  gameStarted = true;
  flyoverActive = true;
  flyoverTimer = 0;
  input.setEnabled(false);
  setHint(CONFIG.hints.start);
});

muteBtn.addEventListener('click', () => {
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? '🔇' : '🔊';
});

lanternBtn.addEventListener('click', () => {
  world.spawnLantern();
  world.spawnLantern();
});

// --- Media & Gift Note Modal ---
function openMedia(type, index) {
  currentMediaType = type;
  currentMediaIndex = index;
  const list = type === 'photo' ? CONFIG.photos : CONFIG.videos;
  const item = list[index] || list[0];
  if (!item) return;

  mediaOpen = true;
  input.setEnabled(false);
  mediaBody.innerHTML = '';
  mediaTitle.textContent = item.title;
  mediaCaption.textContent = item.caption;

  const showNav = type === 'photo' && CONFIG.photos.length > 1;
  mediaPrev.classList.toggle('hidden', !showNav);
  mediaNext.classList.toggle('hidden', !showNav);

  if (type === 'photo') {
    const img = document.createElement('img');
    img.src = item.file;
    img.alt = item.title;
    img.onerror = () => {
      mediaBody.innerHTML = `<div class="placeholder-card"><div class="big-emoji">🖼️</div><p>Add <strong>${item.file}</strong> to show your photo here.</p></div>`;
    };
    mediaBody.appendChild(img);
  } else {
    const video = document.createElement('video');
    video.src = item.file;
    video.controls = true;
    video.playsInline = true;
    video.autoplay = true;
    video.addEventListener('play', () => audio.setDucked(true));
    video.addEventListener('pause', () => audio.setDucked(false));
    video.addEventListener('ended', () => audio.setDucked(false));
    video.onerror = () => {
      audio.setDucked(false);
      mediaBody.innerHTML = `<div class="placeholder-card"><div class="big-emoji">🎬</div><p>Add <strong>${item.file}</strong> (MP4 H.264) to play your video here.</p></div>`;
    };
    mediaBody.appendChild(video);
  }

  mediaModal.classList.add('active');
}

function openGiftNote(note) {
  currentMediaType = 'gift';
  mediaOpen = true;
  input.setEnabled(false);
  mediaPrev.classList.add('hidden');
  mediaNext.classList.add('hidden');
  mediaBody.innerHTML = `<div class="placeholder-card"><div class="big-emoji">🎁</div><p style="font-size:1.1rem;color:#fff;line-height:1.6;">${note.message}</p></div>`;
  mediaTitle.textContent = note.title;
  mediaCaption.textContent = 'Surprise friendship note ✨';
  mediaModal.classList.add('active');
}

function closeMedia() {
  mediaOpen = false;
  audio.setDucked(false);
  const vid = mediaBody.querySelector('video');
  if (vid) vid.pause();
  mediaModal.classList.remove('active');
  if (!friendSceneActive && !isRidingFerris && !isDancing && !flyoverActive) {
    input.setEnabled(true);
  }
}

mediaPrev.addEventListener('click', (e) => {
  e.stopPropagation();
  const n = CONFIG.photos.length;
  openMedia('photo', (currentMediaIndex - 1 + n) % n);
});

mediaNext.addEventListener('click', (e) => {
  e.stopPropagation();
  const n = CONFIG.photos.length;
  openMedia('photo', (currentMediaIndex + 1) % n);
});

let touchStartX = 0;
mediaModal.addEventListener('touchstart', (e) => {
  if (e.changedTouches.length > 0) touchStartX = e.changedTouches[0].clientX;
}, { passive: true });
mediaModal.addEventListener('touchend', (e) => {
  if (currentMediaType !== 'photo' || CONFIG.photos.length < 2) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 50) {
    const n = CONFIG.photos.length;
    openMedia('photo', dx < 0 ? (currentMediaIndex + 1) % n : (currentMediaIndex - 1 + n) % n);
  }
}, { passive: true });

mediaClose.addEventListener('click', closeMedia);
mediaModal.addEventListener('click', (e) => {
  if (e.target === mediaModal) closeMedia();
});

// Tap / Click ANY photo or video in the Museum without walking right up
canvas.addEventListener('pointerup', (e) => {
  if (!gameStarted || flyoverActive || friendSceneActive || mediaOpen || isRidingFerris) return;
  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(world.clickableMeshes, false);
  if (hits.length > 0) {
    const { mediaType, mediaIndex } = hits[0].object.userData;
    openMedia(mediaType, mediaIndex);
  }
});

// --- Ferris Wheel ---
function startFerrisRide() {
  isRidingFerris = true;
  ferrisRideTimer = 0;
  isDancing = false;
  isOnYacht = false;
  input.setEnabled(false);
  yajushi.resetPose();
  aham.resetPose();
  yajushi.setSeated();
  aham.setSeated();
  setHint(CONFIG.hints.ferris);
  actionBtn.textContent = 'Get off';
  actionBar.classList.remove('hidden');
}

function exitFerrisRide() {
  isRidingFerris = false;
  ferrisRideTimer = 0;
  yajushi.resetPose();
  aham.resetPose();
  yajushi.root.position.set(world.ferrisZone.x, 0.48, world.ferrisZone.z);
  aham.root.position.set(world.ferrisZone.x + 1.35, 0.48, world.ferrisZone.z);
  yajushi.root.rotation.y = Math.PI;
  aham.root.rotation.y = Math.PI;
  input.setEnabled(true);
  setHint(CONFIG.hints.start);
}

// --- Couple / Bestie Dance ---
function startCoupleDance() {
  isDancing = true;
  danceTimer = 0;
  isRidingFerris = false;
  isOnYacht = false;
  input.setEnabled(false);
  yajushi.resetPose();
  aham.resetPose();
  setHint(CONFIG.hints.dance);
  actionBtn.textContent = 'Stop dancing';
  actionBar.classList.remove('hidden');
}

function stopCoupleDance() {
  isDancing = false;
  danceTimer = 0;
  yajushi.resetPose();
  aham.resetPose();
  yajushi.root.position.set(world.danceCenter.x - 0.7, 0.48, world.danceCenter.z);
  aham.root.position.set(world.danceCenter.x + 0.7, 0.48, world.danceCenter.z);
  input.setEnabled(true);
  setHint(CONFIG.hints.start);
}

// --- Action Button ---
actionBtn.addEventListener('click', () => {
  if (isRidingFerris) {
    exitFerrisRide();
    return;
  }
  if (isDancing) {
    stopCoupleDance();
    return;
  }
  if (!currentAction) return;

  if (currentAction.type === 'photo' || currentAction.type === 'video') {
    openMedia(currentAction.type, currentAction.index);
  } else if (currentAction.type === 'gift') {
    openGiftNote(currentAction.note);
  } else if (currentAction.type === 'dance') {
    startCoupleDance();
  } else if (currentAction.type === 'ferris') {
    startFerrisRide();
  } else if (currentAction.type === 'yacht') {
    isOnYacht = !isOnYacht;
    if (isOnYacht) {
      yajushi.root.position.copy(world.yachtStandPoint);
      aham.root.position.set(world.yachtStandPoint.x, 0.55, world.yachtStandPoint.z + 1.1);
      yajushi.root.rotation.y = -Math.PI / 2;
      aham.root.rotation.y = -Math.PI / 2;
      setHint(CONFIG.hints.yacht);
    } else {
      yajushi.root.position.set(world.yachtZone.x + 2.5, 0.48, world.yachtZone.z);
      aham.root.position.set(world.yachtZone.x + 2.5, 0.48, world.yachtZone.z + 1.2);
      setHint(CONFIG.hints.start);
    }
  }
});

// --- Friendship Corner 360° Surprise Scene (open from the start!) ---
function startFriendshipScene() {
  friendSceneActive = true;
  friendPhase = 'kneel';
  friendTimer = 0;
  textFinaleFired = false;
  isDancing = false;
  isRidingFerris = false;
  isOnYacht = false;

  input.setEnabled(false);
  actionBar.classList.add('hidden');
  hud.classList.add('hidden');
  setCinemaBars(true);
  friendshipOverlay.classList.remove('hidden');
  friendshipBanner.classList.add('hidden');

  const c = world.friendshipCenter;
  yajushi.resetPose();
  aham.resetPose();
  yajushi.root.position.set(c.x - 1.05, 0.48, c.z);
  aham.root.position.set(c.x + 1.05, 0.48, c.z);
  yajushi.root.rotation.y = Math.PI / 2;
  aham.root.rotation.y = -Math.PI / 2;
}

function endFriendshipScene() {
  friendSceneActive = false;
  friendPhase = 'idle';
  friendCooldown = 6.0;
  setCinemaBars(false);
  friendshipOverlay.classList.add('hidden');
  friendshipBanner.classList.add('hidden');
  hud.classList.remove('hidden');
  yajushi.resetPose();
  aham.resetPose();
  yajushi.root.position.set(world.friendshipCenter.x, 0.48, world.friendshipCenter.z + 4.8);
  aham.root.position.set(world.friendshipCenter.x + 1.2, 0.48, world.friendshipCenter.z + 4.8);
  input.setEnabled(true);
  setHint(CONFIG.hints.start);
}

// --- Main Loop ---
const clock = new THREE.Clock();
const camTarget = new THREE.Vector3();
const camDesired = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  const isBlackSky = friendSceneActive && (friendPhase === 'finale' || friendPhase === 'hug');
  world.update(t, dt, isBlackSky, isDancing);
  fireworks.update(dt);
  hearts.update(dt);

  if (friendCooldown > 0) friendCooldown -= dt;

  // Ambient fireworks on New Year welcome screen
  if (isNewYearReached && !gameStarted) {
    fireworkCooldown -= dt;
    if (fireworkCooldown <= 0) {
      fireworkCooldown = 1.1 + Math.random() * 1.1;
      fireworks.spawnBurst(
        new THREE.Vector3((Math.random() - 0.5) * 26, 12 + Math.random() * 9, -12 - Math.random() * 14),
        { heart: false, size: 1.0 }
      );
    }
  }

  if (gameStarted && flyoverActive) {
    // Opening cinematic flyover sweeping over the festival island
    flyoverTimer += dt;
    const p = Math.min(1, flyoverTimer / FLYOVER_DURATION);
    const angle = THREE.MathUtils.lerp(Math.PI * 0.65, Math.PI, p);
    const rad = THREE.MathUtils.lerp(28, 9.5, p);
    const h = THREE.MathUtils.lerp(13, 4.2, p);
    camera.position.set(Math.sin(angle) * rad, h, Math.cos(angle) * rad + yajushi.root.position.z * p);
    camera.lookAt(THREE.MathUtils.lerp(0, yajushi.root.position.x, p), 1.6, THREE.MathUtils.lerp(0, yajushi.root.position.z, p));
    if (flyoverTimer >= FLYOVER_DURATION) {
      flyoverActive = false;
      input.setEnabled(true);
    }
  } else if (gameStarted && !friendSceneActive) {
    if (isRidingFerris) {
      ferrisRideTimer += dt;
      world.ferrisWheel.rotation.z = (ferrisRideTimer / FERRIS_DURATION) * Math.PI * 2;
      const gondola = world.gondolaPivots[0];
      gondola.updateWorldMatrix(true, false);
      const wp = new THREE.Vector3();
      gondola.getWorldPosition(wp);
      yajushi.root.position.set(wp.x - 0.48, wp.y - 0.85, wp.z + 0.08);
      aham.root.position.set(wp.x + 0.48, wp.y - 0.85, wp.z + 0.08);
      yajushi.root.rotation.y = 0;
      aham.root.rotation.y = 0;
      yajushi.setSeated();
      aham.setSeated();
      camDesired.set(wp.x, wp.y + 0.8, wp.z + 5.6);
      camera.position.lerp(camDesired, 0.12);
      camera.lookAt(wp.x, wp.y + 0.4, wp.z);
      actionBtn.textContent = 'Get off';
      actionBar.classList.remove('hidden');
      if (ferrisRideTimer >= FERRIS_DURATION) exitFerrisRide();
    } else if (isDancing) {
      danceTimer += dt;
      const c = world.danceCenter;
      const orbitAngle = danceTimer * 0.55;
      const sep = 0.72;
      let spinY = 0;
      if (danceTimer > 9 && danceTimer < 13) spinY = ((danceTimer - 9) / 4) * Math.PI * 2;
      if (danceTimer > 16 && danceTimer < 20) spinY = ((danceTimer - 16) / 4) * Math.PI * 2;
      const dip = danceTimer > 22 && danceTimer < 25.5 ? Math.sin(((danceTimer - 22) / 3.5) * Math.PI) : 0;
      const sway = Math.sin(danceTimer * 3.0) * 0.08;
      yajushi.root.position.set(c.x + Math.cos(orbitAngle) * (sep * 0.5) + sway, 0.48 + Math.abs(Math.sin(danceTimer * 3.0)) * 0.05, c.z + Math.sin(orbitAngle) * (sep * 0.5));
      aham.root.position.set(c.x - Math.cos(orbitAngle) * (sep * 0.5) + sway, 0.48 + Math.abs(Math.sin(danceTimer * 3.0)) * 0.05, c.z - Math.sin(orbitAngle) * (sep * 0.5));
      aham.root.rotation.y = Math.atan2(yajushi.root.position.x - aham.root.position.x, yajushi.root.position.z - aham.root.position.z);
      yajushi.root.rotation.y = Math.atan2(aham.root.position.x - yajushi.root.position.x, aham.root.position.z - yajushi.root.position.z) + spinY;
      aham.setCoupleHold(true, dip);
      yajushi.setCoupleHold(false, dip);
      const camA = danceTimer * 0.32;
      camDesired.set(c.x + Math.sin(camA) * 5.8, 2.7, c.z + Math.cos(camA) * 5.8);
      camera.position.lerp(camDesired, 0.06);
      camera.lookAt(c.x, 1.5, c.z);
      actionBtn.textContent = 'Stop dancing';
      actionBar.classList.remove('hidden');
      if (danceTimer >= DANCE_DURATION) stopCoupleDance();
    } else {
      // Normal walking & following
      const move = input.getMoveInput();
      if (Math.hypot(move.x, move.z) > 0.05 && !mediaOpen) {
        isOnYacht = false;
        const speed = 6.4;
        const forward = new THREE.Vector3(-Math.sin(input.cameraYaw), 0, -Math.cos(input.cameraYaw));
        const right = new THREE.Vector3(Math.cos(input.cameraYaw), 0, -Math.sin(input.cameraYaw));
        const dir = new THREE.Vector3().addScaledVector(right, move.x).addScaledVector(forward, -move.z);
        if (dir.lengthSq() > 0.001) {
          dir.normalize();
          const nx = yajushi.root.position.x + dir.x * speed * dt;
          const nz = yajushi.root.position.z + dir.z * speed * dt;
          const onDock = Math.abs(nx) < 2.3 && nz >= 11 && nz <= 23.2;
          const onIsland = Math.hypot(nx, nz + 1) < 24.5;
          if (onDock || onIsland) {
            yajushi.root.position.x = nx;
            yajushi.root.position.z = nz;
          }
          yajushi.root.rotation.y = Math.atan2(dir.x, dir.z);
          yajushi.setWalking(speed, dt);
        }
      } else {
        yajushi.setWalking(0, dt);
      }

      // Collect hidden stars
      for (const c of world.collectibles) {
        if (!c.collected && yajushi.root.position.distanceTo(c.mesh.position) < 1.5) {
          c.collected = true;
          c.mesh.visible = false;
          starsCollected++;
          starPill.textContent = `⭐ ${starsCollected} / ${world.collectibles.length}`;
          if (starsCollected === world.collectibles.length) {
            setHint(CONFIG.hints.allStars);
          }
        }
      }

      // Aham follows beside Yajushi
      if (!isOnYacht) {
        const targetPos = new THREE.Vector3(yajushi.root.position.x + 1.35, yajushi.root.position.y, yajushi.root.position.z + 0.45);
        const toTarget = targetPos.sub(aham.root.position);
        const dist = toTarget.length();
        if (dist > 0.35) {
          const followSpeed = Math.min(6.2, dist * 2.4);
          toTarget.normalize();
          aham.root.position.x += toTarget.x * followSpeed * dt;
          aham.root.position.z += toTarget.z * followSpeed * dt;
          aham.root.rotation.y = Math.atan2(toTarget.x, toTarget.z);
          aham.setWalking(followSpeed, dt);
        } else {
          aham.setWalking(0, dt);
          aham.root.rotation.y = Math.atan2(yajushi.root.position.x - aham.root.position.x, yajushi.root.position.z - aham.root.position.z);
        }
      }

      // Proximity action buttons
      currentAction = null;
      if (!mediaOpen) {
        for (const spot of world.mediaSpots) {
          if (yajushi.root.position.distanceTo(spot.position) < spot.radius) {
            currentAction = { type: spot.type, index: spot.index, label: spot.type === 'video' ? 'Watch Video 🎬' : 'View Photo 🖼️' };
            break;
          }
        }
        if (!currentAction) {
          for (const g of world.giftSpots) {
            if (yajushi.root.position.distanceTo(g.position) < g.radius) {
              currentAction = { type: 'gift', note: g.note, label: 'Open Gift 🎁' };
              break;
            }
          }
        }
        if (!currentAction && yajushi.root.position.distanceTo(world.danceCenter) < 4.2) {
          currentAction = { type: 'dance', label: 'Dance With Me 💃' };
        }
        if (!currentAction && yajushi.root.position.distanceTo(world.ferrisZone) < 3.8) {
          currentAction = { type: 'ferris', label: 'Ride Ferris Wheel 🎡' };
        }
        if (!currentAction && yajushi.root.position.distanceTo(world.yachtZone) < 4.2) {
          currentAction = { type: 'yacht', label: isOnYacht ? 'Return to Dock' : 'Stand on Yacht 🛥️' };
        }
      }

      if (currentAction) {
        actionBtn.textContent = currentAction.label;
        actionBar.classList.remove('hidden');
      } else {
        actionBar.classList.add('hidden');
      }

      // Friendship Corner opens straight away — no museum lock!
      if (friendCooldown <= 0 && yajushi.root.position.distanceTo(world.friendshipCenter) < 3.0) {
        startFriendshipScene();
      }

      // Follow camera (pulled closer inside Museum so walls don't block)
      const inMuseum = yajushi.root.position.distanceTo(world.memoryZone) < 8.5;
      const dist = inMuseum ? 6.4 : 9.6;
      camTarget.set(yajushi.root.position.x, yajushi.root.position.y + 1.5, yajushi.root.position.z);
      camDesired.set(
        camTarget.x + Math.sin(input.cameraYaw) * Math.cos(input.cameraPitch) * dist,
        camTarget.y + Math.sin(input.cameraPitch) * dist,
        camTarget.z + Math.cos(input.cameraYaw) * Math.cos(input.cameraPitch) * dist
      );
      camera.position.lerp(camDesired, 0.08);
      camera.lookAt(camTarget);
    }
  } else if (friendSceneActive) {
    friendTimer += dt;
    const c = world.friendshipCenter;
    const focus = new THREE.Vector3(c.x, 1.5, c.z);

    petalCooldown -= dt;
    if (petalCooldown <= 0) {
      petalCooldown = 0.24;
      hearts.spawnPetal(c);
    }

    if (friendPhase === 'kneel') {
      camDesired.set(c.x + 0.3, 2.1, c.z + 5.2);
      camera.position.lerp(camDesired, 0.06);
      camera.lookAt(focus);
      aham.setKneeling(Math.min(1, friendTimer / 1.1));
      if (friendTimer > 1.25) {
        friendPhase = 'spin360';
        friendTimer = 0;
      }
    } else if (friendPhase === 'spin360') {
      // Reveal bouquet & smoothly rotate camera a FULL 360° over 8 seconds!
      aham.setKneeling(1);
      aham.setHoldingBouquet(Math.min(1, friendTimer / 0.9));
      const angle = (friendTimer / 8.0) * Math.PI * 2;
      camera.position.set(c.x + Math.sin(angle) * 6.0, 2.35, c.z + Math.cos(angle) * 6.0);
      camera.lookAt(focus);
      if (friendTimer >= 8.0) {
        friendPhase = 'finale';
        friendTimer = 0;
      }
    } else if (friendPhase === 'finale') {
      // Pure black sky + fireworks + "Yajushi & Aham, Besties" + glowing banner
      camDesired.set(c.x, 2.35, c.z + 6.8);
      camera.position.lerp(camDesired, 0.05);
      camera.lookAt(focus);

      fireworkCooldown -= dt;
      if (fireworkCooldown <= 0) {
        fireworkCooldown = 0.55 + Math.random() * 0.45;
        fireworks.spawnBurst(
          new THREE.Vector3((Math.random() - 0.5) * 22, 8 + Math.random() * 8, c.z - 8 - Math.random() * 10),
          { heart: false, size: 1.15 }
        );
      }

      if (!textFinaleFired) {
        textFinaleFired = true;
        fireworks.spawnTextBurst(CONFIG.friendshipFireworkText, new THREE.Vector3(c.x, 7.6, c.z - 10));
        friendshipBanner.classList.remove('hidden');
        for (let i = 0; i < 6; i++) world.spawnLantern();
      }

      if (friendTimer > 4.2) {
        friendPhase = 'hug';
        friendTimer = 0;
      }
    } else if (friendPhase === 'hug') {
      // Friendly bestie hug!
      aham.setKneeling(0);
      aham.setHoldingBouquet(0);
      yajushi.root.position.x = THREE.MathUtils.lerp(yajushi.root.position.x, c.x - 0.36, 0.05);
      aham.root.position.x = THREE.MathUtils.lerp(aham.root.position.x, c.x + 0.36, 0.05);
      yajushi.leftArmPivot.rotation.set(-1.2, 0, 0);
      yajushi.rightArmPivot.rotation.set(-1.2, 0, 0);
      aham.leftArmPivot.rotation.set(-1.2, 0, 0);
      aham.rightArmPivot.rotation.set(-1.2, 0, 0);
      heartCooldown -= dt;
      if (heartCooldown <= 0) {
        heartCooldown = 0.4;
        hearts.spawn(new THREE.Vector3(c.x, 2.2, c.z), 0.45);
      }
      if (friendTimer > 3.2) {
        endFriendshipScene();
      }
    }
  } else {
    const angle = t * 0.14;
    camera.position.set(Math.sin(angle) * 26, 11.5, Math.cos(angle) * 26);
    camera.lookAt(0, 1.5, 2);
  }

  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
});

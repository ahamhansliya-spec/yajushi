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

const proposalOverlay = document.getElementById('proposal-overlay');
const proposalCard = document.getElementById('proposal-card');
const proposalQuestion = document.getElementById('proposal-question');
const yesBtn = document.getElementById('yes-btn');
const timeBtn = document.getElementById('time-btn');

const endingCard = document.getElementById('ending-card');
const endingTitle = document.getElementById('ending-title');
const endingMessage = document.getElementById('ending-message');
const playAgainBtn = document.getElementById('play-again-btn');

// Set initial editable text
countdownHeading.textContent = CONFIG.countdownTitle;
countdownSubtitle.textContent = CONFIG.countdownSubtitle;
beginBtn.textContent = CONFIG.beginButton;
yesBtn.textContent = CONFIG.yesButton;
timeBtn.textContent = CONFIG.timeButton;
playAgainBtn.textContent = CONFIG.playAgainButton;

// --- Starry Canvas for Countdown Screen ---
function startCountdownStars() {
  const ctx = countdownStarsCanvas.getContext('2d');
  const resize = () => {
    countdownStarsCanvas.width = window.innerWidth;
    countdownStarsCanvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  const stars = Array.from({ length: 120 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.7 + Math.random() * 1.9,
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
      ctx.fillStyle = `rgba(255, 245, 255, ${alpha.toFixed(2)})`;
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
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 260);

const world = buildWorld(scene, CONFIG);
const fireworks = new FireworksSystem(scene);
const hearts = new HeartParticles(scene);
const audio = new AudioManager(CONFIG.music.background, CONFIG.music.proposal);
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

// --- Game State ---
let gameStarted = false;
let visitedMemoryHouse = false;
let proposalActive = false;
let proposalPhase = 'idle'; // idle | fadeMusic | kneel | reveal | choice | yes | time
let proposalTimer = 0;
let textFinaleFired = false;

let isDancing = false;
let danceTimer = 0;
const DANCE_DURATION = 30.0;

let isRidingFerris = false;
let ferrisRideTimer = 0;
const FERRIS_DURATION = 25.0;

let isOnYacht = false;
let currentAction = null;
let heartCooldown = 2.0;
let petalCooldown = 0.25;
let lanternCooldown = 0.5;
let fireworkCooldown = 0.8;
let mediaOpen = false;
let currentMediaType = 'photo';
let currentMediaIndex = 0;
let isNewYearReached = false;

function setHint(text) {
  if (hintPill.textContent !== text) {
    hintPill.textContent = text;
  }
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
}, 450);

beginBtn.addEventListener('click', () => {
  audio.unlockAndStartBg();
  countdownScreen.classList.remove('active');
  hud.classList.remove('hidden');
  gameStarted = true;
  setHint('Follow the glowing path to the Museum of Yajushi');
});

muteBtn.addEventListener('click', () => {
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? '🔇' : '🔊';
});

// --- Full-Screen Media Viewer (with Prev/Next & Swipe!) ---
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

function closeMedia() {
  mediaOpen = false;
  audio.setDucked(false);
  const vid = mediaBody.querySelector('video');
  if (vid) vid.pause();
  mediaModal.classList.remove('active');
  if (!proposalActive && !isRidingFerris && !isDancing) {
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

// Swipe support on phone inside modal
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

// Tap / Click ANY photo or video in the Museum without walking right up to it!
canvas.addEventListener('pointerup', (e) => {
  if (!gameStarted || proposalActive || mediaOpen || isRidingFerris) return;
  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(world.clickableMeshes, false);
  if (hits.length > 0) {
    const { mediaType, mediaIndex } = hits[0].object.userData;
    openMedia(mediaType, mediaIndex);
  }
});

// --- Ferris Wheel Helpers (fixed freeze bug!) ---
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
  setHint(visitedMemoryHouse ? CONFIG.hints.afterMemory : 'Follow the glowing path to the Museum of Yajushi');
}

// --- Couple Dance Helpers ---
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
  setHint(visitedMemoryHouse ? CONFIG.hints.afterMemory : 'Follow the glowing path to the Museum of Yajushi');
}

// --- Action Button ---
actionBtn.addEventListener('click', () => {
  // Always allow exiting Ferris wheel or Dance even if player moved away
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
      setHint(visitedMemoryHouse ? CONFIG.hints.afterMemory : 'Follow the glowing path to the Museum of Yajushi');
    }
  }
});

// --- Word-by-word proposal question animation ---
function showProposalQuestionWordByWord() {
  proposalQuestion.innerHTML = '';
  const words = CONFIG.proposalQuestion.split(' ');
  words.forEach((word, i) => {
    const span = document.createElement('span');
    span.className = 'proposal-word';
    span.style.animationDelay = `${i * 0.22}s`;
    span.textContent = word;
    proposalQuestion.appendChild(span);
  });
  proposalCard.classList.remove('hidden');
}

// --- Proposal Cinematic ---
function startProposal() {
  proposalActive = true;
  proposalPhase = 'fadeMusic';
  proposalTimer = 0;
  textFinaleFired = false;
  isDancing = false;
  isRidingFerris = false;
  isOnYacht = false;

  input.setEnabled(false);
  actionBar.classList.add('hidden');
  hud.classList.add('hidden');
  setCinemaBars(true);
  proposalOverlay.classList.remove('hidden');
  proposalCard.classList.add('hidden');
  endingCard.classList.add('hidden');

  const c = world.proposalCenter;
  yajushi.resetPose();
  aham.resetPose();
  yajushi.root.position.set(c.x - 1.05, 0.48, c.z);
  aham.root.position.set(c.x + 1.05, 0.48, c.z);
  yajushi.root.rotation.y = Math.PI / 2;
  aham.root.rotation.y = -Math.PI / 2;

  audio.fadeOutBg(1800).then(() => {
    proposalPhase = 'kneel';
    proposalTimer = 0;
  });
}

yesBtn.addEventListener('click', () => {
  proposalPhase = 'yes';
  proposalTimer = 0;
  proposalCard.classList.add('hidden');

  if (aham.ringSparkle) aham.ringSparkle.visible = true;

  for (let i = 0; i < 4; i++) {
    fireworks.spawnBurst(
      new THREE.Vector3((Math.random() - 0.5) * 18, 12 + Math.random() * 6, -18 - Math.random() * 6),
      { heart: i % 2 === 0, size: 1.35, count: 76 }
    );
  }
  for (let i = 0; i < 8; i++) world.spawnLantern();

  endingTitle.textContent = CONFIG.yesTitle;
  endingMessage.textContent = CONFIG.yesMessage;
  setTimeout(() => {
    endingCard.classList.remove('hidden');
  }, 1900);
});

timeBtn.addEventListener('click', () => {
  proposalPhase = 'time';
  proposalTimer = 0;
  proposalCard.classList.add('hidden');
  aham.setKneeling(0);
  aham.setHoldingBouquet(0);
  endingTitle.textContent = CONFIG.timeTitle;
  endingMessage.textContent = CONFIG.timeMessage;
  endingCard.classList.remove('hidden');
});

playAgainBtn.addEventListener('click', () => {
  proposalActive = false;
  proposalPhase = 'idle';
  setCinemaBars(false);
  proposalOverlay.classList.add('hidden');
  proposalCard.classList.add('hidden');
  endingCard.classList.add('hidden');
  hud.classList.remove('hidden');

  yajushi.resetPose();
  aham.resetPose();
  yajushi.root.position.copy(START_POS);
  aham.root.position.set(1.3, 0.48, 17.8);
  yajushi.root.rotation.y = Math.PI;
  aham.root.rotation.y = Math.PI;

  visitedMemoryHouse = false;
  isDancing = false;
  isRidingFerris = false;
  isOnYacht = false;
  input.setEnabled(true);
  setHint('Follow the glowing path to the Museum of Yajushi');
  audio.resetForReplay();
});

// --- Main Loop ---
const clock = new THREE.Clock();
const camTarget = new THREE.Vector3();
const camDesired = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  const blackSky =
    proposalActive &&
    (proposalPhase === 'reveal' || proposalPhase === 'choice' || proposalPhase === 'yes' || proposalPhase === 'time');

  world.update(t, dt, blackSky, visitedMemoryHouse, yajushi.root.position.z, isDancing);
  fireworks.update(dt);
  hearts.update(dt);

  // Subtle ambient fireworks on New Year welcome screen
  if (isNewYearReached && !gameStarted) {
    fireworkCooldown -= dt;
    if (fireworkCooldown <= 0) {
      fireworkCooldown = 1.1 + Math.random() * 1.1;
      fireworks.spawnBurst(
        new THREE.Vector3((Math.random() - 0.5) * 26, 12 + Math.random() * 9, -12 - Math.random() * 14),
        { heart: Math.random() < 0.35, size: 1.0 }
      );
    }
  }

  if (gameStarted && !proposalActive) {
    if (isRidingFerris) {
      // Smooth 25-second round with both characters seated upright inside open gondola 0
      ferrisRideTimer += dt;
      world.ferrisWheel.rotation.z = (ferrisRideTimer / FERRIS_DURATION) * Math.PI * 2;

      const gondola = world.gondolaPivots[0];
      gondola.updateWorldMatrix(true, false);
      const wp = new THREE.Vector3();
      gondola.getWorldPosition(wp);

      // Seat side by side inside the open cabin facing forward toward the camera
      yajushi.root.position.set(wp.x - 0.48, wp.y - 0.85, wp.z + 0.08);
      aham.root.position.set(wp.x + 0.48, wp.y - 0.85, wp.z + 0.08);
      yajushi.root.rotation.y = 0;
      aham.root.rotation.y = 0;
      yajushi.setSeated();
      aham.setSeated();

      // Close front-facing camera (never blocked by spokes or walls!)
      camDesired.set(wp.x, wp.y + 0.8, wp.z + 5.6);
      camera.position.lerp(camDesired, 0.12);
      camera.lookAt(wp.x, wp.y + 0.4, wp.z);

      actionBtn.textContent = 'Get off';
      actionBar.classList.remove('hidden');

      if (ferrisRideTimer >= FERRIS_DURATION) {
        exitFerrisRide();
      }
    } else if (isDancing) {
      // Smooth 30-second couple dance with shoulder/elbow hold, circle, 2 spins, gentle dip & hearts
      danceTimer += dt;
      const c = world.danceCenter;
      const orbitAngle = danceTimer * 0.55;
      const sep = 0.72;

      // Spin phases at 10s and 17s; gentle dip at 23s
      let spinY = 0;
      if (danceTimer > 9 && danceTimer < 13) spinY = ((danceTimer - 9) / 4) * Math.PI * 2;
      if (danceTimer > 16 && danceTimer < 20) spinY = ((danceTimer - 16) / 4) * Math.PI * 2;
      const dip = danceTimer > 22 && danceTimer < 25.5 ? Math.sin(((danceTimer - 22) / 3.5) * Math.PI) : 0;

      const sway = Math.sin(danceTimer * 3.0) * 0.08;
      yajushi.root.position.set(
        c.x + Math.cos(orbitAngle) * (sep * 0.5) + sway,
        0.48 + Math.abs(Math.sin(danceTimer * 3.0)) * 0.05,
        c.z + Math.sin(orbitAngle) * (sep * 0.5)
      );
      aham.root.position.set(
        c.x - Math.cos(orbitAngle) * (sep * 0.5) + sway,
        0.48 + Math.abs(Math.sin(danceTimer * 3.0)) * 0.05,
        c.z - Math.sin(orbitAngle) * (sep * 0.5)
      );

      // Face each other cleanly
      aham.root.rotation.y = Math.atan2(yajushi.root.position.x - aham.root.position.x, yajushi.root.position.z - aham.root.position.z);
      yajushi.root.rotation.y = Math.atan2(aham.root.position.x - yajushi.root.position.x, aham.root.position.z - yajushi.root.position.z) + spinY;

      aham.setCoupleHold(true, dip);
      yajushi.setCoupleHold(false, dip);

      heartCooldown -= dt;
      if (heartCooldown <= 0) {
        heartCooldown = 0.65;
        hearts.spawn(new THREE.Vector3(c.x, 2.3, c.z), 0.42);
      }

      // Slow circling camera around the dancing couple
      const camA = danceTimer * 0.32;
      camDesired.set(c.x + Math.sin(camA) * 5.8, 2.7, c.z + Math.cos(camA) * 5.8);
      camera.position.lerp(camDesired, 0.06);
      camera.lookAt(c.x, 1.5, c.z);

      actionBtn.textContent = 'Stop dancing';
      actionBar.classList.remove('hidden');

      if (danceTimer >= DANCE_DURATION) {
        stopCoupleDance();
      }
    } else {
      // Normal walking & following
      const move = input.getMoveInput();
      const hasInput = Math.hypot(move.x, move.z) > 0.05;

      if (hasInput && !mediaOpen) {
        isOnYacht = false;
        const speed = 6.2;
        const forward = new THREE.Vector3(-Math.sin(input.cameraYaw), 0, -Math.cos(input.cameraYaw));
        const right = new THREE.Vector3(Math.cos(input.cameraYaw), 0, -Math.sin(input.cameraYaw));
        const dir = new THREE.Vector3()
          .addScaledVector(right, move.x)
          .addScaledVector(forward, -move.z);

        if (dir.lengthSq() > 0.001) {
          dir.normalize();
          const nx = yajushi.root.position.x + dir.x * speed * dt;
          const nz = yajushi.root.position.z + dir.z * speed * dt;

          const onDock = Math.abs(nx) < 2.2 && nz >= 11 && nz <= 22.8;
          const onIsland = Math.hypot(nx, nz + 1) < 22.0;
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

      // Aham follows beside Yajushi and turns to look at her
      if (!isOnYacht) {
        const targetPos = new THREE.Vector3(
          yajushi.root.position.x + 1.35,
          yajushi.root.position.y,
          yajushi.root.position.z + 0.45
        );
        const toTarget = targetPos.sub(aham.root.position);
        const dist = toTarget.length();
        if (dist > 0.35) {
          const followSpeed = Math.min(6.0, dist * 2.4);
          toTarget.normalize();
          aham.root.position.x += toTarget.x * followSpeed * dt;
          aham.root.position.z += toTarget.z * followSpeed * dt;
          aham.root.rotation.y = Math.atan2(toTarget.x, toTarget.z);
          aham.setWalking(followSpeed, dt);
        } else {
          aham.setWalking(0, dt);
          aham.root.rotation.y = Math.atan2(
            yajushi.root.position.x - aham.root.position.x,
            yajushi.root.position.z - aham.root.position.z
          );
        }
      }

      heartCooldown -= dt;
      if (heartCooldown <= 0) {
        heartCooldown = 2.6 + Math.random() * 2.0;
        hearts.spawn(new THREE.Vector3(aham.root.position.x, aham.root.position.y + 2.1, aham.root.position.z), 0.38);
      }

      // Unlock proposal heart upon entering the Museum of Yajushi
      if (!visitedMemoryHouse && yajushi.root.position.distanceTo(world.memoryZone) < 7.2) {
        visitedMemoryHouse = true;
        setHint(CONFIG.hints.afterMemory);
      }

      // Proximity action buttons
      currentAction = null;
      if (!mediaOpen) {
        for (const spot of world.mediaSpots) {
          if (yajushi.root.position.distanceTo(spot.position) < spot.radius) {
            currentAction = {
              type: spot.type,
              index: spot.index,
              label: spot.type === 'video' ? 'Watch Video 🎬' : 'View Photo 🖼️',
            };
            break;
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

      if (yajushi.root.position.distanceTo(world.proposalCenter) < 2.9) {
        if (visitedMemoryHouse) {
          startProposal();
        } else {
          setHint('Visit the Museum of Yajushi first to unlock this heart');
        }
      }

      // Smooth follow camera (pulled slightly closer inside the museum to avoid wall clipping)
      const inMuseum = yajushi.root.position.distanceTo(world.memoryZone) < 7.5;
      const dist = inMuseum ? 6.2 : 9.5;
      camTarget.set(yajushi.root.position.x, yajushi.root.position.y + 1.5, yajushi.root.position.z);
      camDesired.set(
        camTarget.x + Math.sin(input.cameraYaw) * Math.cos(input.cameraPitch) * dist,
        camTarget.y + Math.sin(input.cameraPitch) * dist,
        camTarget.z + Math.cos(input.cameraYaw) * Math.cos(input.cameraPitch) * dist
      );
      camera.position.lerp(camDesired, 0.08);
      camera.lookAt(camTarget);
    }
  } else if (proposalActive) {
    proposalTimer += dt;
    const c = world.proposalCenter;
    const focus = new THREE.Vector3(c.x, 1.55, c.z);

    // Falling petals around the couple
    petalCooldown -= dt;
    if (petalCooldown <= 0) {
      petalCooldown = 0.22;
      hearts.spawnPetal(c);
    }

    if (proposalPhase === 'fadeMusic') {
      // Slow cinematic circle around them while background music fades
      const a = proposalTimer * 0.45;
      camDesired.set(c.x + Math.sin(a) * 6.8, 2.6, c.z + Math.cos(a) * 6.8);
      camera.position.lerp(camDesired, 0.05);
      camera.lookAt(focus);
    } else if (proposalPhase === 'kneel') {
      // Close-up as he kneels
      camDesired.set(c.x + 0.4, 2.0, c.z + 4.8);
      camera.position.lerp(camDesired, 0.06);
      camera.lookAt(focus);
      aham.setKneeling(Math.min(1, proposalTimer / 1.1));
      if (proposalTimer > 1.25) {
        proposalPhase = 'reveal';
        proposalTimer = 0;
        audio.startProposal();
      }
    } else if (proposalPhase === 'reveal') {
      camDesired.set(c.x, 2.25, c.z + 6.4);
      camera.position.lerp(camDesired, 0.05);
      camera.lookAt(focus);
      aham.setKneeling(1);
      aham.setHoldingBouquet(Math.min(1, proposalTimer / 0.9));

      fireworkCooldown -= dt;
      if (fireworkCooldown <= 0) {
        fireworkCooldown = 0.55 + Math.random() * 0.45;
        fireworks.spawnBurst(
          new THREE.Vector3((Math.random() - 0.5) * 20, 7 + Math.random() * 9, c.z - 8 - Math.random() * 10),
          { heart: Math.random() < 0.45, size: 1.1 }
        );
      }

      if (proposalTimer > 2.0 && !textFinaleFired) {
        textFinaleFired = true;
        fireworks.spawnTextBurst(`${CONFIG.playerName} 💗 ${CONFIG.partnerName}`, new THREE.Vector3(c.x, 7.6, c.z - 10));
      }

      if (proposalTimer > 3.2) {
        proposalPhase = 'choice';
        showProposalQuestionWordByWord();
      }
    } else if (proposalPhase === 'choice') {
      camDesired.set(c.x, 2.35, c.z + 6.8);
      camera.position.lerp(camDesired, 0.05);
      camera.lookAt(focus);
      fireworkCooldown -= dt;
      if (fireworkCooldown <= 0) {
        fireworkCooldown = 0.8 + Math.random() * 0.6;
        fireworks.spawnBurst(
          new THREE.Vector3((Math.random() - 0.5) * 22, 8 + Math.random() * 8, c.z - 9 - Math.random() * 8),
          { heart: Math.random() < 0.4, size: 1.0 }
        );
      }
    } else if (proposalPhase === 'yes') {
      camDesired.set(c.x, 2.4, c.z + 6.5);
      camera.position.lerp(camDesired, 0.05);
      camera.lookAt(focus);

      aham.setKneeling(0);
      aham.setHoldingBouquet(0);
      yajushi.root.position.x = THREE.MathUtils.lerp(yajushi.root.position.x, c.x - 0.36, 0.05);
      aham.root.position.x = THREE.MathUtils.lerp(aham.root.position.x, c.x + 0.36, 0.05);
      yajushi.leftArmPivot.rotation.set(-1.2, 0, 0);
      yajushi.rightArmPivot.rotation.set(-1.2, 0, 0);
      aham.leftArmPivot.rotation.set(-1.2, 0, 0);
      aham.rightArmPivot.rotation.set(-1.2, 0, 0);

      lanternCooldown -= dt;
      if (lanternCooldown <= 0) {
        lanternCooldown = 0.65;
        world.spawnLantern();
      }
      heartCooldown -= dt;
      if (heartCooldown <= 0) {
        heartCooldown = 0.25;
        hearts.spawn(new THREE.Vector3(c.x, 2.2, c.z), 0.55);
      }
      fireworkCooldown -= dt;
      if (fireworkCooldown <= 0) {
        fireworkCooldown = 0.55 + Math.random() * 0.45;
        fireworks.spawnBurst(
          new THREE.Vector3((Math.random() - 0.5) * 24, 9 + Math.random() * 9, c.z - 8 - Math.random() * 10),
          { heart: Math.random() < 0.55, size: 1.25 }
        );
      }
    } else if (proposalPhase === 'time') {
      fireworkCooldown -= dt;
      if (fireworkCooldown <= 0) {
        fireworkCooldown = 1.6;
        fireworks.spawnBurst(
          new THREE.Vector3((Math.random() - 0.5) * 20, 10 + Math.random() * 6, c.z - 12),
          { heart: false, size: 0.9 }
        );
      }
    }
  } else {
    const angle = t * 0.14;
    camera.position.set(Math.sin(angle) * 25, 11.0, Math.cos(angle) * 25);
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

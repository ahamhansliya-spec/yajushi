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
const cdDays = document.getElementById('cd-days');
const cdHours = document.getElementById('cd-hours');
const cdMinutes = document.getElementById('cd-minutes');
const cdSeconds = document.getElementById('cd-seconds');

const passwordScreen = document.getElementById('password-screen');
const passwordCard = document.getElementById('password-card');
const passwordTitle = document.getElementById('password-title');
const passwordForm = document.getElementById('password-form');
const passwordInput = document.getElementById('password-input');
const passwordBtn = document.getElementById('password-btn');
const passwordError = document.getElementById('password-error');

const welcomeScreen = document.getElementById('welcome-screen');
const welcomeHeading = document.getElementById('welcome-heading');
const welcomeSubtitle = document.getElementById('welcome-subtitle');
const beginBtn = document.getElementById('begin-btn');

const hud = document.getElementById('hud');
const hintPill = document.getElementById('hint-pill');
const starCountText = document.getElementById('star-count-text');
const starArrow = document.getElementById('star-arrow');
const lanternBtn = document.getElementById('lantern-btn');
const muteBtn = document.getElementById('mute-btn');
const actionBar = document.getElementById('action-bar');
const actionBtn = document.getElementById('action-btn');

const ferrisBar = document.getElementById('ferris-bar');
const ahamBubble = document.getElementById('aham-bubble');
const launchFwBtn = document.getElementById('launch-fw-btn');
const selfieBtn = document.getElementById('selfie-btn');
const ferrisExitBtn = document.getElementById('ferris-exit-btn');

const unlockModal = document.getElementById('unlock-modal');
const goMuseumBtn = document.getElementById('go-museum-btn');

const joystickZone = document.getElementById('joystick-zone');
const joystickKnob = document.getElementById('joystick-knob');

const mediaModal = document.getElementById('media-modal');
const mediaCard = document.getElementById('media-card');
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
const envelopeBtn = document.getElementById('envelope-btn');

// Initial name-free text
countdownHeading.textContent = CONFIG.countdownTitle;
countdownSubtitle.textContent = CONFIG.countdownSubtitle;
passwordTitle.textContent = CONFIG.passwordTitle;
passwordBtn.textContent = CONFIG.passwordButton;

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

// --- Lazy-initialized 3D Scene (does NOT render or reveal anything before password!) ---
let renderer, scene, camera, world, fireworks, hearts, audio, input, raycaster, pointerNDC, yajushi, aham;
const START_POS = new THREE.Vector3(0, 0.48, 17.5);
const STORAGE_KEY = 'ny2027_collected_stars_v2';

let passwordPassed = false;
let gameStarted = false;
let flyoverActive = false;
let flyoverTimer = 0;
const FLYOVER_DURATION = 4.0;

let collectedIndices = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  if (Array.isArray(saved)) saved.forEach((i) => collectedIndices.add(i));
} catch {}
let museumUnlocked = collectedIndices.size >= 10;

let friendSceneActive = false;
let friendPhase = 'idle';
let friendTimer = 0;
let textFinaleFired = false;
let friendCooldown = 0;

let isDancing = false;
let danceTimer = 0;
const DANCE_DURATION = 30.0;

let isRidingFerris = false;
let ferrisRideTimer = 0;
let ferrisTopPaused = false;
let ferrisTopTimer = 0;
let ferrisAngle = 0;
let bubbleTimer = 0;
let bubbleIndex = 0;
const FERRIS_BUBBLES = [
  'Look at those lights! ✨',
  'Best view of the island! 🎡',
  'Happy New Year 2027, bestie! 🎉',
  'Make a wish! 🏮',
];
const FERRIS_DURATION = 25.0;

let isOnYacht = false;
let currentAction = null;
let heartCooldown = 2.4;
let petalCooldown = 0.28;
let fireworkCooldown = 0.7;
let mediaOpen = false;
let currentMediaType = 'photo';
let currentMediaIndex = 0;

function setHint(text) {
  if (hintPill.textContent !== text) hintPill.textContent = text;
}
function setCinemaBars(visible) {
  cinemaTop.classList.toggle('hidden', !visible);
  cinemaBottom.classList.toggle('hidden', !visible);
}
function updateStarHUD() {
  starCountText.textContent = `Stars ${collectedIndices.size}/10`;
  if (collectedIndices.size >= 10) starArrow.classList.add('hidden');
}

function init3DWorld() {
  if (renderer) return;
  canvas.classList.remove('hidden');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 260);
  world = buildWorld(scene, CONFIG);
  fireworks = new FireworksSystem(scene);
  hearts = new HeartParticles(scene);
  input = new InputController(canvas, joystickZone, joystickKnob);
  raycaster = new THREE.Raycaster();
  pointerNDC = new THREE.Vector2();

  // Restore saved stars & lock state
  collectedIndices.forEach((idx) => {
    if (world.collectibles[idx]) {
      world.collectibles[idx].collected = true;
      world.collectibles[idx].mesh.visible = false;
    }
  });
  world.museumLockDoor.visible = !museumUnlocked;
  updateStarHUD();

  yajushi = createVoxelCharacter({ name: CONFIG.playerName, isFemale: true });
  aham = createVoxelCharacter({ name: CONFIG.partnerName, isFemale: false });
  yajushi.root.position.copy(START_POS);
  aham.root.position.set(1.3, 0.48, 17.8);
  yajushi.root.rotation.y = Math.PI;
  aham.root.rotation.y = Math.PI;
  scene.add(yajushi.root);
  scene.add(aham.root);

  canvas.addEventListener('pointerup', (e) => {
    if (!gameStarted || flyoverActive || friendSceneActive || mediaOpen || isRidingFerris || !museumUnlocked) return;
    pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(world.clickableMeshes, false);
    if (hits.length > 0) {
      const { mediaType, mediaIndex } = hits[0].object.userData;
      openMedia(mediaType, mediaIndex);
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  });

  animate();
}

audio = new AudioManager(CONFIG.music.background);

// --- Step 1: Countdown -> Step 2: Name Password ---
const urlParams = new URLSearchParams(window.location.search);
const previewMode = urlParams.get('preview') === '1';
const targetMs = new Date(CONFIG.targetDate).getTime();
let countdownInterval = null;

function openPasswordGate() {
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }
  countdownScreen.classList.remove('active');
  passwordScreen.classList.add('active');
  setTimeout(() => passwordInput.focus(), 250);
}

function updateCountdown() {
  if (previewMode) {
    openPasswordGate();
    return;
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    openPasswordGate();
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
  if (previewMode || targetMs - Date.now() <= 0) {
    openPasswordGate();
  } else {
    countdownScreen.classList.add('active');
    startCountdownStars();
    updateCountdown();
    countdownInterval = setInterval(updateCountdown, 500);
  }
}, 380);

// Password submit (ignores capital letters & extra spaces)
passwordForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const entered = passwordInput.value.trim().toLowerCase();
  const secret = CONFIG.secretName.trim().toLowerCase();
  if (entered === secret) {
    passwordPassed = true;
    document.title = CONFIG.newYearTitle;
    welcomeHeading.textContent = CONFIG.newYearTitle;
    welcomeSubtitle.textContent = CONFIG.newYearSubtitle;
    friendshipText.textContent = CONFIG.friendshipMessage;
    passwordScreen.classList.remove('active');
    welcomeScreen.classList.add('active');
    audio.unlockAndStartBg();
    init3DWorld();
  } else {
    passwordError.textContent = CONFIG.passwordWrongMessage;
    passwordError.classList.remove('hidden');
    passwordCard.classList.remove('shake');
    void passwordCard.offsetWidth;
    passwordCard.classList.add('shake');
  }
});

beginBtn.addEventListener('click', () => {
  audio.unlockAndStartBg();
  welcomeScreen.classList.remove('active');
  hud.classList.remove('hidden');
  gameStarted = true;
  flyoverActive = true;
  flyoverTimer = 0;
  input.setEnabled(false);
  setHint(museumUnlocked ? CONFIG.hints.museumUnlocked : CONFIG.hints.start);
});

muteBtn.addEventListener('click', () => {
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? '🔇' : '🔊';
});

lanternBtn.addEventListener('click', () => {
  if (!world) return;
  world.spawnLantern();
  world.spawnLantern();
});

goMuseumBtn.addEventListener('click', () => {
  unlockModal.classList.remove('active');
  yajushi.root.position.set(world.memoryZone.x, 0.48, world.museumDoorZ + 1.5);
  aham.root.position.set(world.memoryZone.x + 1.2, 0.48, world.museumDoorZ + 1.8);
  yajushi.root.rotation.y = Math.PI;
  input.setEnabled(true);
});

// --- Media Viewer Modal (Photos, Landscape Video with Sound, Gift Notes, Letter) ---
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
  mediaCard.classList.remove('video-rotated-landscape');

  const showNav = type === 'photo' && CONFIG.photos.length > 1;
  mediaPrev.classList.toggle('hidden', !showNav);
  mediaNext.classList.toggle('hidden', !showNav);

  if (type === 'photo') {
    const img = document.createElement('img');
    img.src = encodeURI(item.file);
    img.alt = item.title;
    mediaBody.appendChild(img);
  } else {
    // Pause background song while video plays with its own sound!
    audio.pauseForVideo();
    const video = document.createElement('video');
    video.src = encodeURI(item.file);
    video.controls = true;
    video.playsInline = true;
    video.autoplay = true;
    video.muted = false;
    video.style.maxWidth = '100%';
    video.style.maxHeight = '76vh';
    video.style.width = '100%';
    video.style.objectFit = 'contain';
    mediaBody.appendChild(video);
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }

  mediaModal.classList.add('active');
}

function openGiftNote(note) {
  currentMediaType = 'gift';
  mediaOpen = true;
  input.setEnabled(false);
  mediaCard.classList.remove('video-rotated-landscape');
  mediaPrev.classList.add('hidden');
  mediaNext.classList.add('hidden');
  mediaBody.innerHTML = `<div class="placeholder-card"><div class="big-emoji">🎁</div><p style="font-size:1.1rem;color:#fff;line-height:1.6;">${note.message}</p></div>`;
  mediaTitle.textContent = note.title;
  mediaCaption.textContent = 'Surprise friendship note ✨';
  mediaModal.classList.add('active');
}

function openNewYearLetter() {
  currentMediaType = 'letter';
  mediaOpen = true;
  input.setEnabled(false);
  mediaCard.classList.remove('video-rotated-landscape');
  mediaPrev.classList.add('hidden');
  mediaNext.classList.add('hidden');
  mediaBody.innerHTML = `<div class="placeholder-card" style="text-align:left;"><p style="font-size:1.05rem;color:#fff;line-height:1.7;white-space:pre-line;">${CONFIG.newYearNote}</p></div>`;
  mediaTitle.textContent = 'A letter for you 💌';
  mediaCaption.textContent = 'Happy New Year 2027!';
  mediaModal.classList.add('active');
}

envelopeBtn.addEventListener('click', openNewYearLetter);

function closeMedia() {
  const wasVideo = currentMediaType === 'video';
  mediaOpen = false;
  const vid = mediaBody.querySelector('video');
  if (vid) vid.pause();
  mediaCard.classList.remove('video-rotated-landscape');
  mediaModal.classList.remove('active');
  if (wasVideo) audio.resumeAfterVideo();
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

// --- Ferris Wheel, Dance & Yacht ---
function startFerrisRide() {
  isRidingFerris = true;
  ferrisRideTimer = 0;
  ferrisTopPaused = false;
  ferrisTopTimer = 0;
  ferrisAngle = 0;
  bubbleTimer = 0;
  isDancing = false;
  isOnYacht = false;
  input.setEnabled(false);
  yajushi.resetPose();
  aham.resetPose();
  yajushi.setSeated();
  aham.setSeated();
  setHint(CONFIG.hints.ferris);
  actionBar.classList.add('hidden');
  ferrisBar.classList.remove('hidden');
  ahamBubble.textContent = FERRIS_BUBBLES[0];
  ahamBubble.classList.remove('hidden');
}

function exitFerrisRide() {
  isRidingFerris = false;
  ferrisRideTimer = 0;
  ferrisTopPaused = false;
  ferrisTopTimer = 0;
  ferrisBar.classList.add('hidden');
  ahamBubble.classList.add('hidden');
  yajushi.resetPose();
  aham.resetPose();
  yajushi.root.position.set(world.ferrisZone.x, 0.48, world.ferrisZone.z);
  aham.root.position.set(world.ferrisZone.x + 1.35, 0.48, world.ferrisZone.z);
  yajushi.root.rotation.y = Math.PI;
  aham.root.rotation.y = Math.PI;
  input.setEnabled(true);
  setHint(museumUnlocked ? CONFIG.hints.museumUnlocked : CONFIG.hints.start);
}

launchFwBtn.addEventListener('click', () => {
  if (!fireworks || !yajushi) return;
  fireworks.spawnBurst(
    new THREE.Vector3(
      yajushi.root.position.x + (Math.random() - 0.5) * 18,
      yajushi.root.position.y + 7 + Math.random() * 6,
      yajushi.root.position.z - 10 - Math.random() * 8
    ),
    { heart: Math.random() < 0.35, size: 1.2 }
  );
  world.spawnLantern();
});

selfieBtn.addEventListener('click', () => {
  if (!renderer || !scene || !camera) return;
  renderer.render(scene, camera);
  try {
    const url = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yajushi-aham-ferris-2027.png';
    a.click();
    ahamBubble.textContent = 'Selfie saved! 📸';
  } catch {
    ahamBubble.textContent = 'Say cheese! 📸';
  }
});

ferrisExitBtn.addEventListener('click', exitFerrisRide);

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
  setHint(museumUnlocked ? CONFIG.hints.museumUnlocked : CONFIG.hints.start);
}

function enterYacht() {
  isOnYacht = true;
  input.setEnabled(false);
  yajushi.root.position.copy(world.yachtStandPoint);
  aham.root.position.set(world.yachtStandPoint.x, 0.55, world.yachtStandPoint.z + 1.1);
  yajushi.root.rotation.y = -Math.PI / 2;
  aham.root.rotation.y = -Math.PI / 2;
  setHint(CONFIG.hints.yacht);
  actionBtn.textContent = 'Back to island';
  actionBar.classList.remove('hidden');
}

function exitYacht() {
  isOnYacht = false;
  yajushi.root.position.set(world.yachtZone.x + 2.5, 0.48, world.yachtZone.z);
  aham.root.position.set(world.yachtZone.x + 2.5, 0.48, world.yachtZone.z + 1.2);
  input.setEnabled(true);
  setHint(museumUnlocked ? CONFIG.hints.museumUnlocked : CONFIG.hints.start);
}

actionBtn.addEventListener('click', () => {
  if (isRidingFerris) { exitFerrisRide(); return; }
  if (isDancing) { stopCoupleDance(); return; }
  if (isOnYacht) { exitYacht(); return; }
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
    enterYacht();
  }
});

// --- Friendship Corner 360° Surprise Scene ---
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
  envelopeBtn.classList.add('hidden');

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
  setHint(museumUnlocked ? CONFIG.hints.museumUnlocked : CONFIG.hints.start);
}

// --- Main Loop ---
const clock = new THREE.Clock();
const camTarget = new THREE.Vector3();
const camDesired = new THREE.Vector3();

function updateStarArrow() {
  if (collectedIndices.size >= 10) {
    starArrow.classList.add('hidden');
    return;
  }
  let nearest = null;
  let bestDist = Infinity;
  for (let i = 0; i < world.collectibles.length; i++) {
    const c = world.collectibles[i];
    if (c.collected) continue;
    const d = yajushi.root.position.distanceTo(c.mesh.position);
    if (d < bestDist) {
      bestDist = d;
      nearest = c.mesh.position;
    }
  }
  if (!nearest) return;
  const dx = nearest.x - yajushi.root.position.x;
  const dz = nearest.z - yajushi.root.position.z;
  const angle = Math.atan2(dx, dz) - input.cameraYaw;
  starArrow.style.transform = `rotate(${-angle}rad)`;
}

function animate() {
  requestAnimationFrame(animate);
  if (!renderer) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  const isBlackSky = friendSceneActive && (friendPhase === 'finale' || friendPhase === 'hug');
  world.update(t, dt, isBlackSky, isDancing);
  fireworks.update(dt);
  hearts.update(dt);

  if (friendCooldown > 0) friendCooldown -= dt;

  // Fireworks on welcome screen after password is entered
  if (passwordPassed && !gameStarted) {
    fireworkCooldown -= dt;
    if (fireworkCooldown <= 0) {
      fireworkCooldown = 0.9 + Math.random() * 1.0;
      fireworks.spawnBurst(
        new THREE.Vector3((Math.random() - 0.5) * 26, 12 + Math.random() * 9, -12 - Math.random() * 14),
        { heart: false, size: 1.05 }
      );
    }
  }

  if (gameStarted && flyoverActive) {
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
    if (isOnYacht) {
      // Smooth northern lights view behind both characters looking out to sea
      camDesired.set(world.yachtStandPoint.x + 5.8, 3.1, world.yachtStandPoint.z + 0.5);
      camera.position.lerp(camDesired, 0.05);
      camera.lookAt(-58, 12, world.yachtStandPoint.z);
      actionBtn.textContent = 'Back to island';
      actionBar.classList.remove('hidden');
    } else if (isRidingFerris) {
      // Stop at the top (π/2) for 10 seconds with a big fireworks show!
      if (!ferrisTopPaused && ferrisAngle >= Math.PI / 2 && ferrisAngle < Math.PI / 2 + 0.08) {
        ferrisTopPaused = true;
        ferrisTopTimer = 0;
      }
      if (ferrisTopPaused && ferrisTopTimer < 10.0) {
        ferrisTopTimer += dt;
        fireworkCooldown -= dt;
        if (fireworkCooldown <= 0) {
          fireworkCooldown = 0.65;
          fireworks.spawnBurst(
            new THREE.Vector3(15.5 + (Math.random() - 0.5) * 18, 17 + Math.random() * 6, -24 - Math.random() * 6),
            { heart: Math.random() < 0.4, size: 1.25 }
          );
          world.spawnLantern();
        }
      } else {
        ferrisRideTimer += dt;
        ferrisAngle = (ferrisRideTimer / FERRIS_DURATION) * Math.PI * 2;
      }
      world.ferrisWheel.rotation.z = ferrisAngle;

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

      bubbleTimer += dt;
      if (bubbleTimer > 3.6) {
        bubbleTimer = 0;
        bubbleIndex = (bubbleIndex + 1) % FERRIS_BUBBLES.length;
        ahamBubble.textContent = FERRIS_BUBBLES[bubbleIndex];
      }

      camDesired.set(wp.x, wp.y + 0.8, wp.z + 5.8);
      camera.position.lerp(camDesired, 0.12);
      camera.lookAt(wp.x, wp.y + 0.35, wp.z);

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
      const move = input.getMoveInput();
      if (Math.hypot(move.x, move.z) > 0.05 && !mediaOpen) {
        const speed = 6.4;
        const forward = new THREE.Vector3(-Math.sin(input.cameraYaw), 0, -Math.cos(input.cameraYaw));
        const right = new THREE.Vector3(Math.cos(input.cameraYaw), 0, -Math.sin(input.cameraYaw));
        const dir = new THREE.Vector3().addScaledVector(right, move.x).addScaledVector(forward, -move.z);
        if (dir.lengthSq() > 0.001) {
          dir.normalize();
          const nx = yajushi.root.position.x + dir.x * speed * dt;
          const nz = yajushi.root.position.z + dir.z * speed * dt;

          // Block entry into the museum while locked
          const tryingLockedMuseum =
            !museumUnlocked &&
            Math.abs(nx - world.memoryZone.x) < world.museumHalfW &&
            nz < world.museumDoorZ + 0.6 &&
            nz > world.memoryZone.z - 8;

          const onDock = Math.abs(nx) < 2.3 && nz >= 11 && nz <= 23.2;
          const onIsland = Math.hypot(nx, nz + 1) < 24.5;
          if ((onDock || onIsland) && !tryingLockedMuseum) {
            yajushi.root.position.x = nx;
            yajushi.root.position.z = nz;
          } else if (tryingLockedMuseum) {
            setHint(CONFIG.hints.museumLocked);
          }
          yajushi.root.rotation.y = Math.atan2(dir.x, dir.z);
          yajushi.setWalking(speed, dt);
        }
      } else {
        yajushi.setWalking(0, dt);
      }

      // Collect hidden stars with sparkle sound + localStorage save
      for (let i = 0; i < world.collectibles.length; i++) {
        const c = world.collectibles[i];
        if (!c.collected && yajushi.root.position.distanceTo(c.mesh.position) < 1.6) {
          c.collected = true;
          c.mesh.visible = false;
          collectedIndices.add(i);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify([...collectedIndices]));
          } catch {}
          audio.playStarChime();
          hearts.spawn(c.mesh.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 0.45);
          updateStarHUD();
          if (collectedIndices.size >= 10 && !museumUnlocked) {
            museumUnlocked = true;
            world.museumLockDoor.visible = false;
            input.setEnabled(false);
            unlockModal.classList.add('active');
            setHint(CONFIG.hints.museumUnlocked);
          }
        }
      }
      updateStarArrow();

      // Aham follows beside Yajushi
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

      // Proximity action buttons
      currentAction = null;
      if (!mediaOpen) {
        if (museumUnlocked) {
          for (const spot of world.mediaSpots) {
            if (yajushi.root.position.distanceTo(spot.position) < spot.radius) {
              currentAction = { type: spot.type, index: spot.index, label: spot.type === 'video' ? 'Watch Video 🎬' : 'View Photo 🖼️' };
              break;
            }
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
          currentAction = { type: 'yacht', label: 'Stand on Yacht 🛥️' };
        }
      }

      if (currentAction) {
        actionBtn.textContent = currentAction.label;
        actionBar.classList.remove('hidden');
      } else {
        actionBar.classList.add('hidden');
      }

      // Friendship Corner opens anytime!
      if (friendCooldown <= 0 && yajushi.root.position.distanceTo(world.friendshipCenter) < 3.0) {
        startFriendshipScene();
      }

      const inMuseum = yajushi.root.position.distanceTo(world.memoryZone) < 8.5;
      const camDist = inMuseum ? 6.4 : 9.6;
      camTarget.set(yajushi.root.position.x, yajushi.root.position.y + 1.5, yajushi.root.position.z);
      camDesired.set(
        camTarget.x + Math.sin(input.cameraYaw) * Math.cos(input.cameraPitch) * camDist,
        camTarget.y + Math.sin(input.cameraPitch) * camDist,
        camTarget.z + Math.cos(input.cameraYaw) * Math.cos(input.cameraPitch) * camDist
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
        if (CONFIG.newYearNote && CONFIG.newYearNote.trim().length > 0) {
          envelopeBtn.classList.remove('hidden');
        }
        for (let i = 0; i < 6; i++) world.spawnLantern();
      }
      if (friendTimer > 4.6) {
        friendPhase = 'hug';
        friendTimer = 0;
      }
    } else if (friendPhase === 'hug') {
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

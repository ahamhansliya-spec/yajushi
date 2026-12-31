import * as THREE from 'three';

const PALETTE = [
  '#ff4d88',
  '#ffd166',
  '#5ce1e6',
  '#c77dff',
  '#ff9f1c',
  '#ffffff',
  '#ff85ad',
  '#72efdd',
];

export class FireworksSystem {
  constructor(scene) {
    this.scene = scene;
    this.bursts = [];
    this.flashLight = new THREE.PointLight(0xffffff, 0, 120, 1.4);
    this.flashLight.position.set(0, 18, 0);
    this.scene.add(this.flashLight);
  }

  spawnBurst(center, { heart = false, size = 1.0, count = 64 } = {}) {
    const isMobile = window.innerWidth < 768;
    const actualCount = isMobile ? Math.round(count * 0.72) : count;

    const color = new THREE.Color(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
    const positions = new Float32Array(actualCount * 3);
    const velocities = [];

    for (let i = 0; i < actualCount; i++) {
      positions[i * 3] = center.x;
      positions[i * 3 + 1] = center.y;
      positions[i * 3 + 2] = center.z;

      if (heart) {
        const t = (i / actualCount) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy =
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t);
        const s = 0.55 * size;
        velocities.push(
          new THREE.Vector3(hx * s, hy * s, (Math.random() - 0.5) * 1.4 * size)
        );
      } else {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (6 + Math.random() * 8) * size;
        velocities.push(
          new THREE.Vector3(
            Math.sin(phi) * Math.cos(theta) * speed,
            Math.cos(phi) * speed,
            Math.sin(phi) * Math.sin(theta) * speed
          )
        );
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color,
      size: 0.72 * size,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);

    this.bursts.push({
      points,
      geo,
      mat,
      velocities,
      life: 0,
      maxLife: 1.7 + Math.random() * 0.6,
      isText: false,
    });

    this.flashLight.color.copy(color);
    this.flashLight.position.set(center.x * 0.5, Math.max(10, center.y * 0.8), center.z * 0.5);
    this.flashLight.intensity = Math.max(this.flashLight.intensity, 5.5 * size);
  }

  // Grand finale: wraps text onto 2 lines & scales cleanly to ALWAYS fit on phone & laptop!
  spawnTextBurst(text, center) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const isNarrow = window.innerWidth < 700;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Wrap onto 2 lines if the text is long or screen is narrow
    const words = text.split(' ');
    let lines = [text];
    if (words.length >= 3 && (isNarrow || text.length > 14)) {
      const mid = Math.ceil(words.length / 2);
      lines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
    }

    const fontSize = lines.length > 1 ? 52 : 56;
    ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif`;
    lines.forEach((line, i) => {
      const y = canvas.height / 2 + (i - (lines.length - 1) / 2) * 66;
      ctx.fillText(line, canvas.width / 2, y);
    });

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const pts = [];
    const step = isNarrow ? 5 : 4;
    const scale = isNarrow ? 0.024 : 0.036;

    for (let y = 0; y < canvas.height; y += step) {
      for (let x = 0; x < canvas.width; x += step) {
        const alpha = data[(y * canvas.width + x) * 4 + 3];
        if (alpha > 150) {
          pts.push(
            center.x + (x - canvas.width / 2) * scale,
            center.y - (y - canvas.height / 2) * scale,
            center.z + (Math.random() - 0.5) * 0.22
          );
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));

    const mat = new THREE.PointsMaterial({
      color: '#ff9ec2',
      size: isNarrow ? 0.34 : 0.42,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);

    this.bursts.push({
      points,
      geo,
      mat,
      velocities: [],
      life: 0,
      maxLife: 4.8,
      isText: true,
    });

    this.flashLight.color.set('#ff9ec2');
    this.flashLight.intensity = 6.5;
  }

  update(dt) {
    this.flashLight.intensity = Math.max(0, this.flashLight.intensity - dt * 10);

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.scene.remove(b.points);
        b.geo.dispose();
        b.mat.dispose();
        this.bursts.splice(i, 1);
        continue;
      }

      if (!b.isText) {
        const attr = b.geo.getAttribute('position');
        const arr = attr.array;
        for (let j = 0; j < b.velocities.length; j++) {
          const v = b.velocities[j];
          v.y -= 4.2 * dt;
          v.multiplyScalar(1 - 1.15 * dt);
          arr[j * 3] += v.x * dt;
          arr[j * 3 + 1] += v.y * dt;
          arr[j * 3 + 2] += v.z * dt;
        }
        attr.needsUpdate = true;
      }

      const p = b.life / b.maxLife;
      b.mat.opacity = b.isText
        ? p < 0.7 ? 1 : Math.max(0, (1 - p) / 0.3)
        : Math.max(0, 1 - p * p);
    }
  }
}

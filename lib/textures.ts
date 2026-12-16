import * as THREE from 'three';

/** Textures drawn in code. Each is built on first use and then shared. */
function once<T>(build: () => T) {
  let value: T | undefined;
  return () => (value ??= build());
}

function draw(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Repeatable pseudo-random numbers, so surfaces look the same on every visit. */
function randomFrom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Soft round glow */
export const glowTexture = once(() => draw(128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
}));

/** Wispy puff of mist, built from many faint overlapping blobs */
export const mistTexture = once(() => draw(256, 256, (ctx) => {
  const random = randomFrom(77);
  for (let i = 0; i < 90; i++) {
    const angle = random() * Math.PI * 2;
    const reach = Math.pow(random(), 0.7) * 78;
    const x = 128 + Math.cos(angle) * reach;
    const y = 128 + Math.sin(angle) * reach * 0.6;
    const r = 14 + random() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}));

/** Darkness fading upwards, laid over corners where light would not reach */
export const shadeTexture = once(() => draw(4, 128, (ctx) => {
  const g = ctx.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.85)');
  g.addColorStop(0.4, 'rgba(0,0,0,0.3)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 128);
}));

/** Worn metal plating: seams, bolts, scratches and stains. Covers about 3 units square. */
export const platingTexture = once(() => {
  const texture = draw(512, 512, (ctx) => {
    const random = randomFrom(4242);
    ctx.fillStyle = '#b4bac1';
    ctx.fillRect(0, 0, 512, 512);

    const plates = [[0, 0, 320, 200], [320, 0, 192, 120], [320, 120, 192, 200], [0, 200, 150, 312], [150, 200, 170, 180], [150, 380, 170, 132], [320, 320, 192, 192]];
    for (const [x, y, w, h] of plates) {
      const shade = 165 + random() * 35;
      ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 9})`;
      ctx.fillRect(x, y, w, h);
      // Grime gathers along the lower edge
      const g = ctx.createLinearGradient(0, y + h, 0, y + h - 60);
      g.addColorStop(0, 'rgba(38,40,44,0.35)');
      g.addColorStop(1, 'rgba(38,40,44,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#2b3036';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
      for (const [bx, by] of [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]) {
        ctx.fillStyle = '#4a5057';
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d9dde1';
        ctx.beginPath();
        ctx.arc(bx - 1, by - 1, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < 130; i++) {
      const x = random() * 512;
      const y = random() * 512;
      ctx.strokeStyle = random() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(30,34,38,0.16)';
      ctx.lineWidth = 0.5 + random();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * 70, y + (random() - 0.5) * 18);
      ctx.stroke();
    }

    const image = ctx.getImageData(0, 0, 512, 512);
    for (let i = 0; i < image.data.length; i += 4) {
      const n = (random() - 0.5) * 14;
      image.data[i] += n;
      image.data[i + 1] += n;
      image.data[i + 2] += n;
    }
    ctx.putImageData(image, 0, 0);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
});

/** Small instrument display with a trace, level bars and ticks, drawn in white so it can be tinted */
export const instrumentTexture = once(() => draw(256, 128, (ctx) => {
  const random = randomFrom(99);
  ctx.fillStyle = '#05080b';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  for (let x = 16; x < 256; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 8);
    ctx.lineTo(x, 120);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 8; x < 160; x += 2) {
    const y = 50 + Math.sin(x * 0.09) * 18 + Math.sin(x * 0.31) * 7 + random() * 3;
    if (x === 8) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const h = 12 + random() * 70;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + random() * 0.5})`;
    ctx.fillRect(174 + i * 8, 112 - h, 5, h);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 4; i++) ctx.fillRect(10, 92 + i * 7, 40 + random() * 100, 3);
}));

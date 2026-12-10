import * as THREE from 'three';

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
  } catch (_) {
    return false;
  }
}

export function ease(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function disposeObject(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (!m) return;
        if (m.map) m.map.dispose();
        if (m.emissiveMap) m.emissiveMap.dispose();
        m.dispose();
      });
    }
  });
}

export function makeGrassTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4e6b40';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)';
    ctx.fillRect(x, y, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeWoodFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a47148';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? 'rgba(92,56,28,0.16)' : 'rgba(255,235,205,0.08)';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = 'rgba(58,34,16,0.28)';
    ctx.fillRect(0, y + 30, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makePlazaChessTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const sq = 64;
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#e7dfd3' : '#9c9286';
      ctx.fillRect(col * sq, r * sq, sq, sq);
    }
  }
  ctx.strokeStyle = 'rgba(68,64,60,0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * sq, 0);
    ctx.lineTo(i * sq, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * sq);
    ctx.lineTo(512, i * sq);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeChessboardTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#f5efe6' : '#334155';
      ctx.fillRect(col * 32, r * 32, 32, 32);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeFacadeSignTexture(title, subtitle = '', accentHex = '#3b82f6') {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d');

  // Dark slate architectural plaque with colored accent bar
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(6, 6, 756, 180, 18);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(6, 6, 756, 180, 18);
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.fillRect(24, 30, 10, 132);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 48px Inter, system-ui, sans-serif';
  let t = String(title || '');
  while (ctx.measureText(t).width > 690 && t.length > 4) t = t.slice(0, -2);
  if (t !== String(title || '')) t += '...';
  ctx.fillText(t, 52, subtitle ? 76 : 96);

  if (subtitle) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 28px Inter, system-ui, sans-serif';
    let sub = String(subtitle);
    while (ctx.measureText(sub).width > 690 && sub.length > 4) sub = sub.slice(0, -2);
    if (sub !== String(subtitle)) sub += '...';
    ctx.fillText(sub, 52, 132);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

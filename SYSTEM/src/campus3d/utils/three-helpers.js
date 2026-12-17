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
    if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (!m || m.userData?.shared) return;
        if (m.map) m.map.dispose();
        if (m.emissiveMap) m.emissiveMap.dispose();
        m.dispose();
      });
    }
  });
}

function fitText(ctx, text, maxWidth) {
  const raw = String(text ?? '').trim();
  if (!raw) return '';
  if (ctx.measureText(raw).width <= maxWidth) return raw;
  let t = raw;
  while (t.length > 2 && ctx.measureText(t + '…').width > maxWidth) {
    t = t.slice(0, -1);
  }
  return t + '…';
}

/**
 * Lush Natural Mowed Campus Lawn Grass Texture
 */
export function makeGrassTexture(isDark = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Subtle mowed stadium turf stripes
  ctx.fillStyle = isDark ? '#1e3f24' : '#3f7438';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = isDark ? '#234829' : '#47803f';
  ctx.fillRect(0, 0, 128, 256);

  for (let i = 0; i < 1400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 2, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 26);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Paved Stone Courtyard Texture
 */
export function makeStoneWalkwayTexture(isDark = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isDark ? '#1e293b' : '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(71,85,105,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Top Monumental Branch Header Sign Texture mounted on the crown of each 20-Student Wall
 */
export function makeWallHeaderTexture({
  title = 'NINTAVUR MAIN BRANCH',
  filledCount = 0,
  capacity = 20,
  avgPercentage = 0,
  accentHex = '#38bdf8',
  isVirtualStarter = false
} = {}) {
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 240;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 1400, 240);
  grad.addColorStop(0, '#050d26');
  grad.addColorStop(0.5, '#0a1c48');
  grad.addColorStop(1, '#06112e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(8, 8, 1384, 224, 24);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(8, 8, 1384, 224, 24);
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.roundRect(34, 38, 14, 164, 7);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accentHex;
  ctx.font = '800 24px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    isVirtualStarter ? 'NINTAVUR CHESS UNION  •  BRANCH WALL (20 SLOTS)' : 'NINTAVUR CHESS UNION  •  OFFICIAL BRANCH WALL',
    72,
    62
  );

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(fitText(ctx, String(title).toUpperCase(), 920), 70, 126);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 23px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Click any student plaque to edit or any empty slot (+ Add Student) to enroll', 72, 184);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(1030, 34, 332, 172, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 21px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText('STUDENTS ON WALL', 1196, 68);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 52px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${filledCount} / ${capacity}`, 1196, 124);

  ctx.fillStyle = filledCount > 0 ? '#4ade80' : '#38bdf8';
  ctx.font = '700 22px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(filledCount > 0 ? `AVG: ${avgPercentage}%` : 'READY TO ENROLL', 1196, 174);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-DPI 3D Wall Plaque for an Enrolled Student
 * Displays ONLY: Student Name, Contact Number, Percentage (%)
 */
export function makeStudentPlaqueTexture({
  slotNumber = 1,
  name = 'Student Name',
  contact = 'Not Set',
  percentage = 100,
  accentHex = '#38bdf8',
  maxAnisotropy = 4
} = {}) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 360;
  const ctx = c.getContext('2d');

  const pct = Math.max(0, Math.min(100, Math.round(Number(percentage) || 0)));
  const pctColor = pct >= 80 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';
  const pctBg = pct >= 80 ? 'rgba(34, 197, 94, 0.18)' : pct >= 50 ? 'rgba(245, 158, 11, 0.18)' : 'rgba(239, 68, 68, 0.18)';

  const bg = ctx.createLinearGradient(0, 0, 640, 360);
  bg.addColorStop(0, '#081538');
  bg.addColorStop(1, '#0d2154');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(6, 6, 628, 348, 22);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(6, 6, 628, 348, 22);
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.roundRect(24, 22, 108, 40, 10);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#041028';
  ctx.font = '900 22px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`#${String(slotNumber).padStart(2, '0')}`, 78, 43);

  ctx.fillStyle = pctBg;
  ctx.strokeStyle = pctColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(452, 20, 162, 48, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pctColor;
  ctx.font = '900 30px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${pct}%`, 533, 45);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 18px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText('STUDENT NAME', 28, 102);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 38px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(fitText(ctx, name, 584), 28, 146);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 186);
  ctx.lineTo(612, 186);
  ctx.stroke();

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 18px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText('CONTACT NUMBER', 28, 218);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 33px "JetBrains Mono", Inter, monospace';
  ctx.fillText(fitText(ctx, contact || 'Not Set', 584), 28, 258);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.beginPath();
  ctx.roundRect(28, 298, 584, 24, 12);
  ctx.fill();

  const barW = Math.max(18, Math.round((584 * pct) / 100));
  ctx.fillStyle = pctColor;
  ctx.beginPath();
  ctx.roundRect(28, 298, barW, 24, 12);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * High-DPI 3D Wall Plaque for an Empty Slot (#01..#20)
 */
export function makeEmptySlotPlaqueTexture({
  slotNumber = 1,
  accentHex = '#38bdf8',
  maxAnisotropy = 4
} = {}) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 360;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#060f2b';
  ctx.beginPath();
  ctx.roundRect(6, 6, 628, 348, 22);
  ctx.fill();

  ctx.setLineDash([16, 12]);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(14, 14, 612, 332, 18);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(125, 211, 252, 0.58)';
  ctx.font = '800 24px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`SLOT #${String(slotNumber).padStart(2, '0')}`, 36, 48);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(320, 152, 42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(300, 152);
  ctx.lineTo(340, 152);
  ctx.moveTo(320, 132);
  ctx.lineTo(320, 172);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 30px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText('ADD STUDENT', 320, 236);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 21px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Name  •  Contact No  •  Percentage', 320, 280);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Rooftop Crown Sign for the Nintavur Chess Union 5-Floor Transparent Tower
 */
export function makeTowerCrownTexture(company = 'NINTAVUR CHESS UNION', totalOfficials = 0) {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 240;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 1200, 240);
  grad.addColorStop(0, '#040c24');
  grad.addColorStop(0.5, '#0b1e4d');
  grad.addColorStop(1, '#040c24');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(8, 8, 1184, 224, 24);
  ctx.fill();

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(8, 8, 1184, 224, 24);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#facc15';
  ctx.font = '800 25px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText('OFFICIAL HEADQUARTERS  •  5-FLOOR TRANSPARENT GLASS TOWER', 600, 62);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(fitText(ctx, String(company).toUpperCase(), 1100), 600, 126);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 24px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`President  •  CEO  •  Union Board  •  FIDE Coaches (${totalOfficials} Assigned)`, 600, 184);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Side Floor Level Badge on the Transparent Glass Tower (F1..F5)
 */
export function makeFloorBadgeTexture({ code = 'F5', title = 'Executive Penthouse', accent = '#f59e0b' } = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');

  ctx.fillStyle = 'rgba(5, 13, 36, 0.92)';
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 148, 18);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 148, 18);
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(22, 24, 102, 112, 14);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#041026';
  ctx.font = '900 46px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(code, 73, 82);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(fitText(ctx, title, 350), 144, 64);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 21px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Click to manage floor', 144, 108);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Transparent Glass Suite Nameplate inside the NCU Tower
 * Shows Official Post (PRESIDENT, CEO, HEAD COACH, etc.) + Name + Floor
 */
export function makeTowerRoomPlaqueTexture({
  roomNumber = '501',
  occupant = null,
  suggestedPost = 'President',
  accent = '#f59e0b',
  maxAnisotropy = 4
} = {}) {
  const c = document.createElement('canvas');
  c.width = 560;
  c.height = 230;
  const ctx = c.getContext('2d');

  if (occupant) {
    ctx.fillStyle = 'rgba(6, 16, 44, 0.88)';
    ctx.beginPath();
    ctx.roundRect(6, 6, 548, 218, 20);
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(6, 6, 548, 218, 20);
    ctx.stroke();

    // Post ribbon
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(24, 22, 512, 50, 12);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#041026';
    ctx.font = '900 27px Inter, "Segoe UI", system-ui, sans-serif';
    ctx.fillText(fitText(ctx, String(occupant.post || 'OFFICIAL').toUpperCase(), 486), 280, 48);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 36px Inter, "Segoe UI", system-ui, sans-serif';
    ctx.fillText(fitText(ctx, occupant.name, 504), 280, 122);

    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 23px "JetBrains Mono", Inter, sans-serif';
    const sub = occupant.phone ? `Room ${roomNumber}  •  ${occupant.phone}` : `Room ${roomNumber}  •  Floor ${occupant.towerFloor}`;
    ctx.fillText(fitText(ctx, sub, 504), 280, 178);
  } else {
    ctx.fillStyle = 'rgba(6, 16, 44, 0.62)';
    ctx.beginPath();
    ctx.roundRect(6, 6, 548, 218, 20);
    ctx.fill();

    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.48)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(10, 10, 540, 210, 18);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = '800 24px Inter, "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`ROOM ${roomNumber}  •  VACANT SUITE`, 280, 62);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 31px Inter, "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`+ Assign ${suggestedPost}`, 280, 122);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 21px Inter, "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Click transparent room to assign post', 280, 174);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

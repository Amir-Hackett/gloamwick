// The keeper and the creatures of the Gloam Road, drawn with canvas paths: no image files.
// Each body is drawn standing on (x, y), its feet at y, gently bobbing with time `t`.

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function eyes(ctx, x, y, gap, r, color = '#fff6c8') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x - gap, y, r, 0, Math.PI * 2);
  ctx.arc(x + gap, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** The Wickkeeper: a hooded figure holding up a lantern. */
export function drawKeeper(ctx, x, y, t) {
  const bob = Math.sin(t * 2) * 3;
  glow(ctx, x + 52, y - 150 + bob, 120, 'rgba(255,190,90,0.35)');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y, 60, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak
  ctx.fillStyle = '#3b2f57';
  ctx.beginPath();
  ctx.moveTo(x - 55, y);
  ctx.quadraticCurveTo(x - 50, y - 110 + bob, x - 10, y - 170 + bob);
  ctx.quadraticCurveTo(x + 30, y - 175 + bob, x + 40, y - 120 + bob);
  ctx.lineTo(x + 50, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4e3f73';
  ctx.beginPath();
  ctx.moveTo(x - 30, y);
  ctx.quadraticCurveTo(x - 20, y - 100 + bob, x + 5, y - 140 + bob);
  ctx.lineTo(x + 40, y);
  ctx.closePath();
  ctx.fill();
  // Hood and face
  ctx.fillStyle = '#2a2140';
  ctx.beginPath();
  ctx.arc(x - 4, y - 160 + bob, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#120e1c';
  ctx.beginPath();
  ctx.ellipse(x + 4, y - 156 + bob, 18, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  eyes(ctx, x + 4, y - 158 + bob, 7, 3.5, '#ffd36b');
  // Arm and lantern
  ctx.strokeStyle = '#3b2f57';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 20, y - 120 + bob);
  ctx.lineTo(x + 50, y - 165 + bob);
  ctx.stroke();
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 52, y - 168 + bob);
  ctx.lineTo(x + 52, y - 178 + bob);
  ctx.stroke();
  ctx.fillStyle = '#c9a45c';
  ctx.fillRect(x + 38, y - 166 + bob, 28, 6);
  ctx.fillRect(x + 38, y - 130 + bob, 28, 6);
  ctx.fillStyle = `rgba(255,${200 + Math.round(Math.sin(t * 9) * 30)},110,0.95)`;
  ctx.fillRect(x + 42, y - 160 + bob, 20, 30);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(x + 52, y - 145 + bob, 4, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

const BODIES = {
  moth(ctx, x, y, t, color) {
    const flap = Math.sin(t * 10) * 0.35;
    const cy = y - 110 + Math.sin(t * 3) * 8;
    ctx.fillStyle = color;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(x, cy);
      ctx.scale(side, 1);
      ctx.rotate(flap);
      ctx.beginPath();
      ctx.ellipse(34, -14, 38, 26, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(26, 18, 24, 16, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(80,50,30,0.35)';
      ctx.beginPath();
      ctx.arc(38, -14, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = color;
    }
    ctx.fillStyle = '#6e5a3a';
    ctx.beginPath();
    ctx.ellipse(x, cy + 4, 12, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    eyes(ctx, x, cy - 18, 6, 4, '#ff7a3d');
  },
  wisp(ctx, x, y, t, color) {
    const cy = y - 100 + Math.sin(t * 4) * 10;
    glow(ctx, x, cy, 70, 'rgba(120,210,255,0.45)');
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - 28, cy);
    ctx.quadraticCurveTo(x - 30, cy - 44, x, cy - 46);
    ctx.quadraticCurveTo(x + 30, cy - 44, x + 28, cy);
    for (let i = 0; i < 4; i += 1) ctx.quadraticCurveTo(x + 20 - i * 14, cy + 40 + Math.sin(t * 6 + i) * 8, x + 14 - i * 14, cy + 10);
    ctx.closePath();
    ctx.fill();
    eyes(ctx, x, cy - 18, 9, 5, '#0d2a3a');
  },
  imp(ctx, x, y, t, color) {
    const bob = Math.abs(Math.sin(t * 3)) * -6;
    ctx.fillStyle = '#2b1f3d';
    ctx.beginPath();
    ctx.ellipse(x, y - 50 + bob, 40, 50, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y - 60 + bob, 34, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 80 + bob); ctx.lineTo(x - 40, y - 128 + bob); ctx.lineTo(x - 12, y - 96 + bob);
    ctx.moveTo(x + 30, y - 80 + bob); ctx.lineTo(x + 40, y - 128 + bob); ctx.lineTo(x + 12, y - 96 + bob);
    ctx.fill();
    eyes(ctx, x, y - 72 + bob, 12, 6, '#ffe66b');
    ctx.fillStyle = '#1a1020';
    ctx.fillRect(x - 14, y - 50 + bob, 28, 5);
  },
  hound(ctx, x, y, t, color) {
    const bob = Math.sin(t * 5) * 3;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + 8, y - 60 + bob, 62, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - 52, y - 86 + bob, 30, 24, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 40, y - 40, 14, 40);
    ctx.fillRect(x + 40, y - 40, 14, 40);
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = i % 2 ? '#ffd36b' : '#ff4d2e';
      ctx.beginPath();
      ctx.moveTo(x - 30 + i * 20, y - 90 + bob);
      ctx.lineTo(x - 20 + i * 20, y - 122 + bob + Math.sin(t * 12 + i) * 6);
      ctx.lineTo(x - 10 + i * 20, y - 90 + bob);
      ctx.fill();
    }
    eyes(ctx, x - 58, y - 92 + bob, 8, 4, '#fff');
  },
  golem(ctx, x, y, t, color) {
    const sway = Math.sin(t * 1.5) * 3;
    ctx.fillStyle = '#b9ab8c';
    ctx.beginPath();
    ctx.moveTo(x - 70, y); ctx.lineTo(x - 60, y - 120 + sway); ctx.quadraticCurveTo(x, y - 170 + sway, x + 60, y - 120 + sway); ctx.lineTo(x + 70, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - 56, y); ctx.lineTo(x - 48, y - 112 + sway); ctx.quadraticCurveTo(x, y - 156 + sway, x + 48, y - 112 + sway); ctx.lineTo(x + 56, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d9cba8';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x - 36 + i * 24, y - 112 + sway + (i % 2) * 8, 6, 14 + i * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.ellipse(x, y - 160 + sway, 6, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    eyes(ctx, x, y - 92 + sway, 16, 7, '#2a2238');
  },
  bellringer(ctx, x, y, t, color) {
    const sway = Math.sin(t * 1.8) * 4;
    ctx.fillStyle = '#1f3c3a';
    ctx.beginPath();
    ctx.moveTo(x - 60, y); ctx.quadraticCurveTo(x - 70, y - 120, x - 20 + sway, y - 180); ctx.quadraticCurveTo(x + 40 + sway, y - 190, x + 55, y - 110); ctx.lineTo(x + 60, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + sway, y - 168, 30, 0, Math.PI * 2);
    ctx.fill();
    eyes(ctx, x + sway, y - 168, 10, 6, '#e8fff9');
    ctx.strokeStyle = '#8a7a52';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 50, y - 110); ctx.lineTo(x + 90, y - 60 + sway);
    ctx.stroke();
    ctx.fillStyle = '#c9a45c';
    ctx.beginPath();
    ctx.moveTo(x + 72, y - 62 + sway); ctx.quadraticCurveTo(x + 90, y - 92 + sway, x + 108, y - 62 + sway); ctx.lineTo(x + 114, y - 36 + sway); ctx.lineTo(x + 66, y - 36 + sway);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(120,220,200,0.35)';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(x - 50 + i * 28, y - 40 + Math.sin(t * 3 + i) * 6, 6, 40);
  },
  warden(ctx, x, y, t, color) {
    const bob = Math.sin(t * 2.2) * 3;
    glow(ctx, x, y - 170 + bob, 60, 'rgba(255,207,90,0.45)');
    ctx.fillStyle = '#3d3424';
    ctx.fillRect(x - 30, y - 120 + bob, 60, 120);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - 36, y - 120 + bob); ctx.lineTo(x, y - 150 + bob); ctx.lineTo(x + 36, y - 120 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff1b8';
    ctx.fillRect(x - 16, y - 186 + bob, 32, 34);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.strokeRect(x - 16, y - 186 + bob, 32, 34);
    ctx.strokeStyle = '#8f8064';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 50, y); ctx.lineTo(x - 50, y - 200 + bob);
    ctx.stroke();
    ctx.fillStyle = '#d8d2c0';
    ctx.beginPath();
    ctx.moveTo(x - 58, y - 196 + bob); ctx.lineTo(x - 50, y - 222 + bob); ctx.lineTo(x - 42, y - 196 + bob);
    ctx.fill();
    eyes(ctx, x, y - 96 + bob, 10, 5, '#ffcf5a');
  },
  bell(ctx, x, y, t, color) {
    const swing = Math.sin(t * 1.2) * 0.08;
    glow(ctx, x, y - 140, 170, 'rgba(201,164,92,0.25)');
    ctx.save();
    ctx.translate(x, y - 260);
    ctx.rotate(swing);
    ctx.strokeStyle = '#5a4a32';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, -40); ctx.lineTo(0, 10);
    ctx.stroke();
    const g = ctx.createLinearGradient(-110, 0, 110, 0);
    g.addColorStop(0, '#5a4524');
    g.addColorStop(0.45, color);
    g.addColorStop(1, '#3d2e18');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-40, 10); ctx.quadraticCurveTo(-70, 20, -80, 140); ctx.quadraticCurveTo(-90, 210, -125, 240); ctx.lineTo(125, 240); ctx.quadraticCurveTo(90, 210, 80, 140); ctx.quadraticCurveTo(70, 20, 40, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#120e1c';
    ctx.beginPath();
    ctx.ellipse(0, 240, 125, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d2e';
    ctx.beginPath();
    ctx.ellipse(-30, 120, 14, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(30, 120, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,10,5,0.6)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-70, 190); ctx.lineTo(70, 190);
    ctx.moveTo(20, 30); ctx.lineTo(8, 70); ctx.lineTo(22, 96);
    ctx.stroke();
    ctx.restore();
  },
};

/** How tall each body stands, so its intent badge sits just above its head. */
export const BODY_HEIGHT = { moth: 170, wisp: 160, imp: 135, hound: 130, golem: 175, bellringer: 205, warden: 230, bell: 310 };

export function drawEnemyBody(ctx, body, x, y, t, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y, body === 'bell' ? 130 : 60, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  BODIES[body](ctx, x, y, t, color);
}

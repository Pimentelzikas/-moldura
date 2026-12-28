// Efeitos leves por cima de qualquer imagem, para ela ganhar movimento.
const COUNT = { chuva: 240, neve: 170, brasas: 80, petalas: 36, vagalumes: 34, poeira: 110 };
const R = Math.random;

export class Effects {
  constructor(kind) {
    this.kind = kind; this.t = 0;
    this.canvas = document.createElement('canvas'); this.canvas.className = 'efeito';
    this.p = Array.from({ length: COUNT[kind] || 0 }, () => ({ x: R(), y: R(), z: 0.3 + R() * 0.7, a: R() * Math.PI * 2, s: R() }));
    if (kind === 'vagalumes' || kind === 'brasas') this.glow = sprite(kind === 'brasas' ? '255,140,50' : '220,255,140');
  }
  destroy() { this.canvas.remove(); }
  draw(dt, cw, ch) {
    const c = this.canvas, w = Math.max(2, Math.round(cw * devicePixelRatio * 0.75)), h = Math.max(2, Math.round(ch * devicePixelRatio * 0.75));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const x = c.getContext('2d'); x.clearRect(0, 0, w, h);
    this.t += dt;
    const u = h / 1080, t = this.t, k = this.kind;
    if (k === 'chuva') {
      x.lineCap = 'round';
      for (const p of this.p) {
        p.y += dt * (1.3 + p.z); p.x -= dt * 0.12 * p.z;
        if (p.y > 1.05) { p.y = -0.05; p.x = R() * 1.2; }
        x.strokeStyle = `rgba(200,215,235,${0.12 + p.z * 0.3})`; x.lineWidth = p.z * 1.7 * u;
        const len = 34 * p.z * u, px = p.x * w, py = p.y * h;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px - len * 0.1, py + len); x.stroke();
      }
    } else if (k === 'neve' || k === 'poeira') {
      const snow = k === 'neve';
      for (const p of this.p) {
        p.y += dt * (snow ? 0.04 + 0.07 * p.z : -0.006 * p.z); p.x += dt * Math.sin(t * 0.5 + p.a) * (snow ? 0.018 : 0.008);
        if (p.y > 1.02) p.y = -0.02; if (p.y < -0.02) p.y = 1.02;
        const alpha = snow ? 0.25 + p.z * 0.6 : (0.08 + 0.3 * p.z) * (0.6 + 0.4 * Math.sin(t * 0.8 + p.a * 3));
        x.fillStyle = `rgba(255,255,255,${alpha})`;
        x.beginPath(); x.arc(p.x * w, p.y * h, (snow ? 1 + 3.4 * p.z * p.z : 0.6 + 1.6 * p.z * p.s) * u, 0, 7); x.fill();
      }
    } else if (k === 'brasas' || k === 'vagalumes') {
      const ember = k === 'brasas';
      x.globalCompositeOperation = 'lighter';
      for (const p of this.p) {
        if (ember) { p.y -= dt * (0.05 + 0.09 * p.z); p.x += dt * Math.sin(t * 1.3 + p.a) * 0.02; if (p.y < -0.05) { p.y = 1.05; p.x = R(); } }
        else { p.a += dt * (p.s - 0.5) * 2; p.x = (p.x + Math.cos(p.a) * dt * 0.018 + 1) % 1; p.y = (p.y + Math.sin(p.a) * dt * 0.014 + 1) % 1; }
        const pulse = 0.5 + 0.5 * Math.sin(t * (ember ? 4 : 1.4) * (0.6 + p.s) + p.a * 5);
        const size = (ember ? 7 + 14 * p.z : 14 + 22 * p.z) * u;
        x.globalAlpha = (ember ? Math.min(1, p.y * 1.6) * (0.45 + 0.55 * pulse) : pulse) * p.z;
        x.drawImage(this.glow, p.x * w - size, p.y * h - size, size * 2, size * 2);
      }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    } else if (k === 'petalas') {
      for (const p of this.p) {
        p.y += dt * (0.035 + 0.05 * p.z); p.x += dt * (0.02 + 0.015 * Math.sin(t + p.a)); p.a += dt * (p.s - 0.4) * 2;
        if (p.y > 1.04 || p.x > 1.04) { p.y = -0.04; p.x = R() * 1.1 - 0.2; }
        const s = (6 + 11 * p.z) * u;
        x.save(); x.translate(p.x * w, p.y * h); x.rotate(p.a); x.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + p.a)));
        x.fillStyle = `rgba(${200 + p.s * 40 | 0},${40 + p.s * 60 | 0},${70 + p.s * 50 | 0},${0.55 + 0.4 * p.z})`;
        x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * 0.85, s, 0); x.quadraticCurveTo(0, s * 0.85, -s, 0); x.fill(); x.restore();
      }
    }
  }
}
function sprite(rgb) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(255,255,230,1)`); g.addColorStop(0.12, `rgba(${rgb},.9)`); g.addColorStop(0.45, `rgba(${rgb},.18)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return c;
}

/**
 * Deep-space backdrop: pre-rendered nebula, drifting/twinkling stars and rare
 * shooting stars. Static layers are only rebuilt on resize.
 */
export class SpaceBackground {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    this.shootingStars = [];
    this.nextShooting = 4000 + Math.random() * 7000;
    this.time = 0;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.nebula = null;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(window.innerWidth * dpr));
    const height = Math.max(1, Math.round(window.innerHeight * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.dpr = dpr;
    this.width = width;
    this.height = height;
    this.canvas.style.width = `${window.innerWidth}px`;
    this.canvas.style.height = `${window.innerHeight}px`;
    this.buildNebula();
    this.buildStars();
  }

  buildNebula() {
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    const ctx = canvas.getContext('2d');
    const w = this.width;
    const h = this.height;

    const base = ctx.createLinearGradient(0, 0, w * 0.4, h);
    base.addColorStop(0, '#050818');
    base.addColorStop(0.55, '#070a1d');
    base.addColorStop(1, '#03040d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    const clouds = [
      { x: 0.18, y: 0.24, r: 0.5, color: '74, 58, 180', alpha: 0.24 },
      { x: 0.82, y: 0.18, r: 0.42, color: '30, 120, 190', alpha: 0.18 },
      { x: 0.62, y: 0.78, r: 0.55, color: '96, 40, 150', alpha: 0.2 },
      { x: 0.1, y: 0.9, r: 0.4, color: '20, 90, 140', alpha: 0.14 },
    ];

    for (const cloud of clouds) {
      const gradient = ctx.createRadialGradient(
        w * cloud.x,
        h * cloud.y,
        0,
        w * cloud.x,
        h * cloud.y,
        Math.max(w, h) * cloud.r,
      );
      gradient.addColorStop(0, `rgba(${cloud.color}, ${cloud.alpha})`);
      gradient.addColorStop(0.5, `rgba(${cloud.color}, ${cloud.alpha * 0.35})`);
      gradient.addColorStop(1, `rgba(${cloud.color}, 0)`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    }

    const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.8);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    this.nebula = canvas;
  }

  buildStars() {
    const area = window.innerWidth * window.innerHeight;
    const count = Math.min(180, Math.max(60, Math.round(area / 11000)));
    this.stars = Array.from({ length: count }, () => {
      const depth = 0.35 + Math.random() * 0.65;
      return {
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        radius: (0.4 + Math.random() * 1.5) * depth,
        depth,
        speed: 2.5 + depth * 8,
        phase: Math.random() * Math.PI * 2,
        twinkle: 0.5 + Math.random() * 1.6,
        hue: Math.random() > 0.82 ? 'rgba(170, 220, 255,' : 'rgba(255, 255, 255,',
      };
    });
  }

  spawnShootingStar() {
    const startX = this.width * (0.15 + Math.random() * 0.7);
    const startY = this.height * (0.02 + Math.random() * 0.35);
    const angle = Math.PI * (0.18 + Math.random() * 0.14);
    const speed = (0.55 + Math.random() * 0.5) * this.dpr;
    this.shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: 0.0011 + Math.random() * 0.0008,
      length: 130 + Math.random() * 90,
    });
  }

  draw(dt) {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const delta = Math.min(dt, 100);
    this.time += delta;

    if (this.nebula) ctx.drawImage(this.nebula, 0, 0);

    const t = this.time / 1000;
    for (let i = 0; i < this.stars.length; i++) {
      const star = this.stars[i];
      if (!this.reducedMotion) {
        star.y += (star.speed * delta) / 1000;
        if (star.y > window.innerHeight + 4) {
          star.y = -4;
          star.x = Math.random() * window.innerWidth;
        }
      }
      const twinkle = 0.55 + 0.45 * Math.sin(t * star.twinkle + star.phase);
      const alpha = Math.min(1, (0.35 + star.depth * 0.5) * twinkle);
      const x = star.x * dpr;
      const y = star.y * dpr;
      const r = star.radius * dpr;
      ctx.fillStyle = `${star.hue} ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (star.radius > 1.55 && twinkle > 0.8) {
        ctx.strokeStyle = `rgba(180, 220, 255, ${(alpha * 0.35).toFixed(3)})`;
        ctx.lineWidth = dpr * 0.7;
        ctx.beginPath();
        ctx.moveTo(x - r * 3.2, y);
        ctx.lineTo(x + r * 3.2, y);
        ctx.moveTo(x, y - r * 3.2);
        ctx.lineTo(x, y + r * 3.2);
        ctx.stroke();
      }
    }

    if (!this.reducedMotion) {
      this.nextShooting -= delta;
      if (this.nextShooting <= 0) {
        this.spawnShootingStar();
        this.nextShooting = 7000 + Math.random() * 12000;
      }

      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const s = this.shootingStars[i];
        s.x += s.vx * delta;
        s.y += s.vy * delta;
        s.life -= s.decay * delta;
        if (s.life <= 0) {
          this.shootingStars.splice(i, 1);
          continue;
        }
        const tailX = s.x - Math.cos(Math.PI * 0.24) * s.length * dpr;
        const tailY = s.y - Math.sin(Math.PI * 0.24) * s.length * dpr;
        const gradient = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
        gradient.addColorStop(0, `rgba(255, 255, 255, ${(0.9 * s.life).toFixed(3)})`);
        gradient.addColorStop(0.25, `rgba(160, 220, 255, ${(0.55 * s.life).toFixed(3)})`);
        gradient.addColorStop(1, 'rgba(120, 180, 255, 0)');
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.6 * dpr;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }
    }
  }
}

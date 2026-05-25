(function () {
  const canvas = document.getElementById('constellation-bg');
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let particleLayers = [];
  let rafId = null;
  let threadPulseTimer = null;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CONSTELLATION_CONFIG = {
    // Particle count: moderate density keeps the background lightweight.
    minParticles: 20,
    maxParticles: 36,
    particleDensity: 50,
    // Particle speed: slightly faster motion without becoming chaotic.
    speedX: 0.20,
    speedY: 0.165,
    // Line distance: connection range between nearby particles.
    lineDistance: 250,
    lineDistanceScale: 1,
    // Point opacity: glow and core visibility for each particle.
    glowOpacity: 0.30,
    pointOpacity: 1,
    // Line opacity: maximum alpha before distance fade is applied.
    lineOpacity: 1,
    // Blur amount: visual softness now handled mostly in CSS.
    blurAmount: 0.12,
    pointRadiusBase: 2.0,
    pointRadiusRange: 5.4,
    glowRadiusScale: 5,
    lineWidth: 1.85,
    // Edge behavior: use 'bounce' to reflect particles or 'wrap' to cross to the other side.
    edgeBehavior: 'bounce',
    layers: [
      {
        name: 'far',
        countScale: 2.45,
        speedScale: 0.45,
        radiusScale: 0.62,
        opacityScale: 0.44,
        lineWidthScale: 0.67,
        distanceScale: 0.75
      },
      {
        name: 'near',
        countScale: 0.7,
        speedScale: 1,
        radiusScale: 1,
        opacityScale: 1,
        lineWidthScale: 1,
        distanceScale: 1
      }
    ]
  };
  canvas.style.filter = `blur(${CONSTELLATION_CONFIG.blurAmount}px)`;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.7);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createParticles();
  }

  function createParticles() {
    const baseCount = Math.max(
      CONSTELLATION_CONFIG.minParticles,
      Math.min(CONSTELLATION_CONFIG.maxParticles, Math.floor(width / CONSTELLATION_CONFIG.particleDensity))
    );

    particleLayers = CONSTELLATION_CONFIG.layers.map((layer) => {
      const count = Math.max(8, Math.round(baseCount * layer.countScale));
      const particles = Array.from({ length: count }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: (CONSTELLATION_CONFIG.pointRadiusBase + Math.random() * CONSTELLATION_CONFIG.pointRadiusRange) * layer.radiusScale,
        vx: (Math.random() - 0.5) * CONSTELLATION_CONFIG.speedX * layer.speedScale,
        vy: (Math.random() - 0.5) * CONSTELLATION_CONFIG.speedY * layer.speedScale,
        phase: Math.random() * Math.PI * 2,
        hue: index % 5 === 0 ? 'red' : 'blue',
        layer: layer.name
      }));

      return { config: layer, particles };
    });
  }

  function drawConnections(layer) {
    const particles = layer.particles;
    const maxDistance = Math.min(
      CONSTELLATION_CONFIG.lineDistance,
      width * CONSTELLATION_CONFIG.lineDistanceScale
    ) * layer.config.distanceScale;

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i];
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < maxDistance) {
          const alpha = (1 - dist / maxDistance) * CONSTELLATION_CONFIG.lineOpacity * layer.config.opacityScale;
          ctx.strokeStyle = `rgba(218, 198, 255, ${alpha})`;
          ctx.lineWidth = CONSTELLATION_CONFIG.lineWidth * layer.config.lineWidthScale;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
  }

  function moveParticle(p) {
    if (prefersReducedMotion) return;

    p.x += p.vx;
    p.y += p.vy;

    if (CONSTELLATION_CONFIG.edgeBehavior === 'wrap') {
      if (p.x < -20) p.x = width + 20;
      if (p.x > width + 20) p.x = -20;
      if (p.y < -20) p.y = height + 20;
      if (p.y > height + 20) p.y = -20;
      return;
    }

    if (p.x < p.r || p.x > width - p.r) {
      p.vx *= -1;
      p.x = Math.max(p.r, Math.min(width - p.r, p.x));
    }

    if (p.y < p.r || p.y > height - p.r) {
      p.vy *= -1;
      p.y = Math.max(p.r, Math.min(height - p.r, p.y));
    }
  }

  function drawParticle(p, layer, time) {
    moveParticle(p);

    const pulse = 0.72 + Math.sin(time + p.phase) * 0.22;
    const color = p.hue === 'red' ? '244, 114, 182' : '196, 181, 253';
    const gradient = ctx.createRadialGradient(
      p.x,
      p.y,
      0,
      p.x,
      p.y,
      p.r * CONSTELLATION_CONFIG.glowRadiusScale
    );
    gradient.addColorStop(0, `rgba(${color}, ${CONSTELLATION_CONFIG.glowOpacity * pulse * layer.config.opacityScale})`);
    gradient.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * CONSTELLATION_CONFIG.glowRadiusScale, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${color}, ${CONSTELLATION_CONFIG.pointOpacity * pulse * layer.config.opacityScale})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    const time = performance.now() * 0.001;
    for (const layer of particleLayers) {
      drawConnections(layer);

      for (const p of layer.particles) {
        drawParticle(p, layer, time);
      }
    }

    rafId = requestAnimationFrame(draw);
  }

  function updateThread() {
    const thread = document.querySelector('.thread-node');
    const threadTrack = document.querySelector('.red-thread');
    if (!thread || !threadTrack || !window.Reveal) return;
    const slide = Reveal.getCurrentSlide();
    const raw = slide && slide.dataset ? slide.dataset.thread : null;
    const progress = raw !== null && raw !== undefined ? Number(raw) : Reveal.getProgress();
    const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
    const width = threadTrack.clientWidth || window.innerWidth * 0.9;
    const nodeSize = thread.offsetWidth || 14;
    const x = Math.max(0, width - nodeSize) * clamped;
    thread.style.setProperty('--thread-node-x', `${x}px`);
    threadTrack.style.setProperty('--thread-x', `${x + nodeSize / 2}px`);

    if (prefersReducedMotion) return;
    thread.classList.remove('is-pulsing');
    void thread.offsetWidth;
    thread.classList.add('is-pulsing');

    if (threadPulseTimer) clearTimeout(threadPulseTimer);
    threadPulseTimer = setTimeout(function () {
      thread.classList.remove('is-pulsing');
    }, 850);
  }

  function setProblemCardFlipped(card, flipped) {
    card.classList.toggle('is-flipped', flipped);
    card.setAttribute('aria-pressed', String(flipped));

    const title = card.querySelector('.problem-front-title h3, .problem-back-header h3');
    const titleText = title ? title.textContent.trim() : 'card';
    card.setAttribute(
      'aria-label',
      flipped
        ? `${titleText}: revino la imagine`
        : `${titleText}: vezi codificarea SAT`
    );
  }

  function resetProblemCards() {
    document.querySelectorAll('.problem-flip-card.is-flipped').forEach((card) => {
      setProblemCardFlipped(card, false);
    });
  }

  function initializeProblemCards() {
    document.querySelectorAll('.problem-flip-card').forEach((card) => {
      if (!card.hasAttribute('role')) card.setAttribute('role', 'button');
      if (!card.hasAttribute('tabindex')) card.setAttribute('tabindex', '0');
      setProblemCardFlipped(card, card.classList.contains('is-flipped'));
    });
  }

  window.openDemo = function openDemo(url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  window.addEventListener('resize', resize);
  resize();
  draw();

  document.addEventListener('keydown', function (event) {
    const problemCard = event.target.closest && event.target.closest('.problem-flip-card');
    if (problemCard && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      setProblemCardFlipped(problemCard, !problemCard.classList.contains('is-flipped'));
      return;
    }

    if (event.key === 'Escape') {
      resetProblemCards();
      return;
    }

    if (event.key.toLowerCase() === 'f' && window.Reveal) {
      const slide = Reveal.getCurrentSlide();
      const demo = slide && slide.dataset ? slide.dataset.demo : null;
      if (demo) window.openDemo(demo);
    }
  });

  document.addEventListener('click', function (event) {
    const problemCard = event.target.closest && event.target.closest('.problem-flip-card');
    if (!problemCard) return;
    setProblemCardFlipped(problemCard, !problemCard.classList.contains('is-flipped'));
  });

  document.addEventListener('DOMContentLoaded', initializeProblemCards);

  if (window.Reveal) {
    Reveal.on('ready', function () {
      initializeProblemCards();
      updateThread();
    });
    Reveal.on('slidechanged', function () {
      updateThread();
      resetProblemCards();
    });
    Reveal.on('fragmentshown', updateThread);
    Reveal.on('fragmenthidden', updateThread);
  } else {
    document.addEventListener('DOMContentLoaded', updateThread);
  }

  window.addEventListener('beforeunload', function () {
    if (rafId) cancelAnimationFrame(rafId);
    if (threadPulseTimer) clearTimeout(threadPulseTimer);
  });
})();

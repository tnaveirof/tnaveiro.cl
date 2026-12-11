(() => {
  const canvas = document.querySelector('.network-canvas');
  const toggle = document.querySelector('.motion-toggle');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const nodes = [
    [0.10, 0.37], [0.33, 0.14], [0.39, 0.52],
    [0.57, 0.28], [0.62, 0.73], [0.81, 0.50],
    [0.91, 0.16], [0.88, 0.88], [0.24, 0.82]
  ];
  const edges = [
    [0, 1], [0, 2], [0, 8], [1, 3], [2, 3], [2, 4], [2, 8],
    [3, 5], [3, 6], [4, 5], [4, 7], [4, 8], [5, 6], [5, 7]
  ];
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = !preference.matches;
  let width = 0;
  let height = 0;
  let points = [];
  let pointer = null;
  let burst = null;
  let frame = 0;

  function glow(x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function draw(time, animate) {
    ctx.clearRect(0, 0, width, height);
    if (!points.length) return;

    const seconds = time / 1000;
    if (animate && pointer) {
      const radius = Math.min(width * 0.38, 290);
      const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, radius);
      halo.addColorStop(0, '#429bff30');
      halo.addColorStop(0.45, '#368efa14');
      halo.addColorStop(1, '#368efa00');
      glow(pointer.x, pointer.y, radius, halo);
    }

    ctx.lineWidth = 1;
    for (const [index, [start, end]] of edges.entries()) {
      const [x, y] = points[start];
      const [x2, y2] = points[end];
      const active = animate && burst && seconds - burst.time < 1.3 &&
        (burst.node === start || burst.node === end);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = active ? '#69cbffb3' : '#4e91cd54';
      ctx.stroke();

      if (animate && (index % 2 === 0 || active)) {
        const progress = (seconds * (active ? 0.8 : 0.30) + index * 0.29) % 1;
        const travel = active && burst.node === end ? 1 - progress : progress;
        const px = x + (x2 - x) * travel;
        const py = y + (y2 - y) * travel;
        glow(px, py, 7, '#4ebeff24');
        glow(px, py, 2.3, '#b2ecff');
      }
    }

    for (const [index, [x, y]] of points.entries()) {
      const distance = pointer ? Math.hypot(pointer.x - x, pointer.y - y) : Infinity;
      const highlight = animate ? Math.max(0, 1 - distance / 165) : 0;
      const pulse = animate ? 1 + 0.23 * Math.sin(seconds * 2.7 + index) : 1;
      const radius = (10 + index % 3 * 3 + highlight * 20) * pulse;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.4);
      halo.addColorStop(0, highlight > 0.45 ? '#74deff8a' : '#4ea7ff68');
      halo.addColorStop(1, '#4ea7ff00');
      glow(x, y, radius * 2.4, halo);
      glow(x, y, 3.3 + highlight * 2, '#89dfff');
    }
  }

  function tick(time) {
    draw(time, true);
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    toggle.textContent = enabled ? 'Pausar animación' : 'Activar animación';
    if (enabled && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(tick);
      return;
    }
    cancelAnimationFrame(frame);
    frame = 0;
    draw(0, false);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * scale);
    const pixelHeight = Math.round(height * scale);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const graphWidth = width * 0.92;
    const graphHeight = height * 0.9;
    const left = (width - graphWidth) / 2;
    const top = (height - graphHeight) / 2;
    points = nodes.map(([x, y]) => [left + x * graphWidth, top + y * graphHeight]);
    draw(0, false);
  }

  toggle.addEventListener('click', () => {
    enabled = !enabled;
    if (!enabled) burst = null;
    sync();
  });
  preference.addEventListener('change', () => {
    enabled = !preference.matches;
    burst = null;
    sync();
  });
  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') pointer = { x: event.clientX, y: event.clientY };
  }, { passive: true });
  document.addEventListener('pointerout', event => {
    if (!event.relatedTarget) pointer = null;
  });
  window.addEventListener('blur', () => { pointer = null; });
  document.addEventListener('pointerdown', event => {
    if (!enabled || event.target.closest('a, button') || !points.length) return;
    const nearest = points.reduce((best, [x, y], index) => {
      const distance = Math.hypot(event.clientX - x, event.clientY - y);
      return distance < best.distance ? { node: index, distance } : best;
    }, { node: 0, distance: Infinity });
    burst = { node: nearest.node, time: performance.now() / 1000 };
  });
  document.addEventListener('visibilitychange', sync);
  new ResizeObserver(resize).observe(canvas);
  toggle.hidden = false;
  resize();
  sync();
})();

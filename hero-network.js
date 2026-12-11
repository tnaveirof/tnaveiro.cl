(() => {
  const canvas = document.querySelector('.network-canvas');
  const toggle = document.querySelector('.motion-toggle');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = !preference.matches;
  let width = 0;
  let height = 0;
  let points = [];
  let pointer = null;
  let burst = null;
  let frame = 0;
  let lastTime = 0;

  function scatter(seed) {
    const hash = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
    return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
  }

  function network(seconds, animate) {
    const columns = width <= 660 ? 3 : width <= 1120 ? 5 : 7;
    const spacing = width <= 660 ? 176 : 228;
    const scroll = Math.max(0, window.scrollY);
    const firstRow = Math.max(0, Math.floor(scroll / spacing) - 1);
    const lastRow = Math.ceil((scroll + height) / spacing) + 1;
    const visiblePoints = [];
    let previousRow = [];

    for (let row = firstRow; row <= lastRow; row++) {
      const currentRow = [];
      for (let column = 0; column < columns; column++) {
        const id = row * columns + column;
        const seed = id * 1039 + 37;
        const phase = scatter(seed + 3) * Math.PI * 2;
        const x = width * (column + 0.18 + 0.64 * scatter(seed)) / columns
          + Math.sin(seconds * 0.83 + phase) * Math.min(23, width / 40);
        const y = spacing * (row + 0.12 + 0.72 * scatter(seed + 1)) - scroll
          + Math.cos(seconds * 0.69 + phase) * 21;
        const node = { x, y, id, phase };
        if (y >= -38 && y <= height + 38) visiblePoints.push(node);

        if (column > 0 && scatter(seed + 17) > 0.18) {
          drawConnection(currentRow[column - 1], node, seconds, seed, animate);
        }
        if (previousRow.length) {
          drawConnection(previousRow[column], node, seconds, seed + 1, animate);
          if (column > 0 && scatter(seed + 23) > 0.50) {
            drawConnection(previousRow[column - 1], node, seconds, seed + 2, animate);
          }
        }
        currentRow.push(node);
      }
      previousRow = currentRow;
    }
    return visiblePoints;
  }

  function glow(x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawConnection(start, end, seconds, seed, animate) {
    if (Math.max(start.y, end.y) < -14 || Math.min(start.y, end.y) > height + 14) return;
    const elapsed = burst ? seconds - burst.time : Infinity;
    const active = animate && elapsed >= 0 && elapsed < 1.25 &&
      (burst.node === start.id || burst.node === end.id);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.strokeStyle = active ? '#7fdaffdb' : '#5aa8ed72';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (!animate || (!active && scatter(seed + 9) < 0.45)) return;
    const phase = scatter(seed + 11);
    const progress = active ? elapsed / 1.25 :
      (seconds * (0.25 + phase * 0.36) + phase) % 1;
    const travel = active && burst.node === end.id ? 1 - progress : progress;
    const x = start.x + (end.x - start.x) * travel;
    const y = start.y + (end.y - start.y) * travel;
    if (y < -14 || y > height + 14) return;
    glow(x, y, active ? 12 : 8, '#4ebeff38');
    glow(x, y, active ? 3 : 2, '#b2ecff');
  }

  function draw(time, animate) {
    ctx.clearRect(0, 0, width, height);
    if (!width || !height) return;

    const seconds = time / 1000;
    if (animate && pointer) {
      const radius = Math.min(width * 0.38, 290);
      const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, radius);
      halo.addColorStop(0, '#429bff30');
      halo.addColorStop(0.45, '#368efa14');
      halo.addColorStop(1, '#368efa00');
      glow(pointer.x, pointer.y, radius, halo);
    }

    points = network(seconds, animate);
    for (const { x, y, id, phase } of points) {
      const distance = pointer ? Math.hypot(pointer.x - x, pointer.y - y) : Infinity;
      const highlight = animate ? Math.max(0, 1 - distance / 165) : 0;
      const pulse = 1 + 0.30 * Math.sin(seconds * 2.7 + phase);
      const radius = (10 + id % 3 * 3 + highlight * 20) * pulse;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.4);
      halo.addColorStop(0, highlight > 0.45 ? '#74deff8a' : '#4ea7ff68');
      halo.addColorStop(1, '#4ea7ff00');
      glow(x, y, radius * 2.4, halo);
      glow(x, y, 3.3 + highlight * 2, '#89dfff');
    }
  }

  function tick(time) {
    lastTime = time;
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
    draw(lastTime, false);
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
    draw(lastTime, enabled);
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
  window.addEventListener('scroll', () => {
    if (!frame) draw(lastTime, false);
  }, { passive: true });
  document.addEventListener('pointerdown', event => {
    if (!enabled || event.target.closest('a, button') || !points.length) return;
    const nearest = points.reduce((best, { x, y, id }) => {
      const distance = Math.hypot(event.clientX - x, event.clientY - y);
      return distance < best.distance ? { node: id, distance } : best;
    }, { node: 0, distance: Infinity });
    burst = { node: nearest.node, time: performance.now() / 1000 };
  });
  document.addEventListener('visibilitychange', sync);
  new ResizeObserver(resize).observe(canvas);
  toggle.hidden = false;
  resize();
  sync();
})();

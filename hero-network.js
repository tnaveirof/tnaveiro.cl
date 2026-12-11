(() => {
  const canvas = document.querySelector('.network-canvas');
  const toggle = document.querySelector('.motion-toggle');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const devices = [
    { color: '#a0d7ff', draw: serverIcon },
    { color: '#86dfff', draw: routerIcon },
    { color: '#90e7d7', draw: sensorIcon },
    { color: '#c4caff', draw: userIcon },
    { color: '#a7d8f5', draw: fileIcon },
    { color: '#94dcef', draw: cloudIcon }
  ];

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
    let hash = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
    hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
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
      const primary = (row * 2 + 1) % columns;
      const secondary = (primary + Math.ceil(columns / 2)) % columns;
      for (let column = 0; column < columns; column++) {
        const id = row * columns + column;
        const seed = id * 1039 + 37;
        const phase = scatter(seed + 3) * Math.PI * 2;
        const devicesPerRow = columns === 3 ? 1 : 2;
        const deviceIndex = row * devicesPerRow;
        const slot = column === primary ? deviceIndex :
          column === secondary && devicesPerRow === 2 ? deviceIndex + 1 : null;
        const device = slot === null ? null : devices[slot % devices.length];
        const x = width * (column + 0.24 + 0.52 * scatter(seed)) / columns;
        const y = spacing * (row + 0.23 + 0.54 * scatter(seed + 1)) - scroll;
        const node = { x, y, id, phase, device, activity: 0 };
        if (y >= -38 && y <= height + 38) visiblePoints.push(node);

        if (row === 0 && (column === 0 || column % 2 === 1 || column === columns - 1)) {
          drawConnection({ x, y: -32 - scroll, activity: 0 }, node, seconds, seed + 61, animate, true);
        }
        if (column === 0 && row % 3 !== 2) {
          drawConnection({ x: -22, y, activity: 0 }, node, seconds, seed + 71, animate, true);
        }
        if (column === columns - 1 && row % 3 !== 1) {
          drawConnection(node, { x: width + 22, y, activity: 0 }, seconds, seed + 81, animate, true);
        }
        // The adjoining nodes in each row form an unbroken path across the page.
        if (column > 0) {
          drawConnection(currentRow[column - 1], node, seconds, seed, animate, row % 3 === 1);
        }
        if (previousRow.length) {
          drawConnection(previousRow[column], node, seconds, seed + 1, animate, column === Math.floor(columns / 2));
          if (column > 0 && scatter(seed + 23) > 0.72) {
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

  function serverIcon() {
    for (const y of [-8, -2, 4]) {
      ctx.roundRect(-9, y, 18, 4, 1);
      ctx.moveTo(-6, y + 2);
      ctx.lineTo(-5, y + 2);
    }
  }

  function routerIcon() {
    ctx.roundRect(-9, 1, 18, 6, 2);
    ctx.moveTo(-6, 1);
    ctx.lineTo(-6, -6);
    ctx.moveTo(6, 1);
    ctx.lineTo(6, -6);
    ctx.moveTo(-3, 4);
    ctx.lineTo(-2, 4);
    ctx.moveTo(1, 4);
    ctx.lineTo(2, 4);
  }

  function sensorIcon() {
    ctx.roundRect(-4, -4, 8, 8, 1.4);
    for (const offset of [-2, 2]) {
      ctx.moveTo(-7, offset);
      ctx.lineTo(-4, offset);
      ctx.moveTo(4, offset);
      ctx.lineTo(7, offset);
      ctx.moveTo(offset, -7);
      ctx.lineTo(offset, -4);
      ctx.moveTo(offset, 4);
      ctx.lineTo(offset, 7);
    }
  }

  function userIcon() {
    ctx.moveTo(3.4, -4.7);
    ctx.arc(0, -4.7, 3.4, 0, Math.PI * 2);
    ctx.moveTo(-7, 8);
    ctx.bezierCurveTo(-7, 0, 7, 0, 7, 8);
    ctx.lineTo(-7, 8);
  }

  function fileIcon() {
    ctx.moveTo(-6, -9);
    ctx.lineTo(2, -9);
    ctx.lineTo(7, -4);
    ctx.lineTo(7, 9);
    ctx.lineTo(-6, 9);
    ctx.closePath();
    ctx.moveTo(2, -9);
    ctx.lineTo(2, -4);
    ctx.lineTo(7, -4);
    ctx.moveTo(-3, 1);
    ctx.lineTo(4, 1);
    ctx.moveTo(-3, 5);
    ctx.lineTo(4, 5);
  }

  function cloudIcon() {
    ctx.moveTo(-6, 6);
    ctx.bezierCurveTo(-12, 6, -12, -1, -6, -2);
    ctx.bezierCurveTo(-6, -9, 5, -10, 6, -3);
    ctx.bezierCurveTo(12, -3, 12, 6, 6, 6);
    ctx.closePath();
  }

  function drawDevice(node, exposure, seconds) {
    const { x, y, device } = node;
    const scale = width <= 660 ? 0.85 : 1.15;
    const float = Math.sin(seconds * 0.72 + node.phase) * 3;
    ctx.save();
    ctx.translate(x, y + float);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.roundRect(-16, -15, 32, 30, 6);
    ctx.fillStyle = '#102238f5';
    ctx.fill();
    ctx.strokeStyle = '#5381a5';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    if (exposure > 0) {
      ctx.globalAlpha = exposure * 0.45;
      ctx.strokeStyle = device.color;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    device.draw();
    ctx.strokeStyle = device.color;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fillStyle = exposure > 0.4 ? device.color : '#5a8daf';
    ctx.fillRect(10, -10, 2, 2);
    ctx.restore();
  }

  function cableRoute(start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const horizontal = Math.abs(dx) > Math.abs(dy);
    const diagonal = Math.min(Math.abs(dx), Math.abs(dy));
    if (diagonal < 1) return [start, end];
    const lead = (Math.max(Math.abs(dx), Math.abs(dy)) - diagonal) / 2;
    if (lead < 1) return [start, end];
    const bendX = horizontal ? Math.sign(dx) * lead : 0;
    const bendY = horizontal ? 0 : Math.sign(dy) * lead;
    const corners = [start, { x: start.x + bendX, y: start.y + bendY },
      { x: end.x - bendX, y: end.y - bendY }, end];
    const route = [start];
    for (let i = 1; i < corners.length - 1; i++) {
      const corner = corners[i];
      const previous = corners[i - 1];
      const next = corners[i + 1];
      const incoming = Math.hypot(previous.x - corner.x, previous.y - corner.y);
      const outgoing = Math.hypot(next.x - corner.x, next.y - corner.y);
      const inset = Math.min(13, incoming / 3, outgoing / 3);
      const entry = {
        x: corner.x + (previous.x - corner.x) * inset / incoming,
        y: corner.y + (previous.y - corner.y) * inset / incoming
      };
      const exit = {
        x: corner.x + (next.x - corner.x) * inset / outgoing,
        y: corner.y + (next.y - corner.y) * inset / outgoing
      };
      route.push(entry);
      for (const t of [1 / 3, 2 / 3]) {
        const u = 1 - t;
        route.push({
          x: u * u * entry.x + 2 * u * t * corner.x + t * t * exit.x,
          y: u * u * entry.y + 2 * u * t * corner.y + t * t * exit.y
        });
      }
      route.push(exit);
    }
    route.push(end);
    return route;
  }

  function drawConnection(start, end, seconds, seed, animate, trunk = false) {
    if (Math.max(start.y, end.y) < -14 || Math.min(start.y, end.y) > height + 14) return;
    const elapsed = burst ? seconds - burst.time : Infinity;
    const active = animate && elapsed >= 0 && elapsed < 1.25 &&
      (burst.node === start.id || burst.node === end.id);
    const route = cableRoute(start, end);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    for (const { x, y } of route.slice(1)) ctx.lineTo(x, y);
    ctx.strokeStyle = active ? '#7fdaff75' : trunk ? '#75a9d26b' : '#648eb453';
    ctx.lineWidth = trunk ? 1.4 : 0.85;
    ctx.lineJoin = 'round';
    ctx.stroke();

    if (!animate || (!active && scatter(seed + 9) < (trunk ? 0.48 : 0.72))) return;
    const phase = scatter(seed + 11);
    const progress = active ? elapsed / 1.25 :
      (seconds * (0.18 + phase * 0.24) + phase) % 1;
    const reverse = active ? burst.node === end.id : phase > 0.6;
    const segments = route.slice(1).map((endPoint, index) => {
      const startPoint = route[index];
      return { start: startPoint, end: endPoint, length: Math.hypot(endPoint.x - startPoint.x, endPoint.y - startPoint.y) };
    });
    if (reverse) {
      segments.reverse();
      for (const segment of segments) [segment.start, segment.end] = [segment.end, segment.start];
    }
    const length = segments.reduce((sum, segment) => sum + segment.length, 0);
    let remaining = length * progress;
    let segment = segments[0];
    for (const candidate of segments) {
      segment = candidate;
      if (remaining <= candidate.length) break;
      remaining -= candidate.length;
    }
    const position = Math.min(1, remaining / segment.length);
    const dx = segment.end.x - segment.start.x;
    const dy = segment.end.y - segment.start.y;
    const x = segment.start.x + dx * position;
    const y = segment.start.y + dy * position;
    if (y < -14 || y > height + 14) return;
    const receiver = reverse ? start : end;
    const arrival = Math.max(0, 1 - Math.abs(progress - 0.92) / 0.08);
    receiver.activity = Math.max(receiver.activity, arrival * 0.65);
    const tail = Math.max(0, position - 12 / segment.length);
    ctx.save();
    ctx.globalAlpha = 0.20 + 0.8 * Math.sin(Math.PI * progress);
    ctx.beginPath();
    ctx.moveTo(segment.start.x + dx * tail, segment.start.y + dy * tail);
    ctx.lineTo(x, y);
    ctx.strokeStyle = active ? '#8ee2ffab' : '#6dd1ff83';
    ctx.lineWidth = active ? 1.65 : 1.2;
    ctx.stroke();
    glow(x, y, active ? 6 : 4, '#4ebeff20');
    glow(x, y, active ? 2 : 1.5, '#a0dafdbd');
    ctx.restore();
  }

  function draw(time, animate) {
    ctx.clearRect(0, 0, width, height);
    if (!width || !height) return;

    const seconds = time / 1000;
    if (animate && pointer) {
      const radius = Math.min(width * 0.28, 210);
      const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, radius);
      halo.addColorStop(0, '#429bff20');
      halo.addColorStop(0.45, '#368efa0e');
      halo.addColorStop(1, '#368efa00');
      glow(pointer.x, pointer.y, radius, halo);
    }

    points = network(seconds, animate);
    for (const node of points) {
      const { x, y, id, phase, device, activity } = node;
      const distance = pointer ? Math.hypot(pointer.x - x, pointer.y - y) : Infinity;
      const highlight = animate ? Math.max(0, 1 - distance / 125) * 0.7 : 0;
      const exposure = Math.max(highlight, activity);
      const pulse = 1 + 0.14 * Math.sin(seconds * 1.9 + phase);
      const radius = (15 + id % 3 * 2 + exposure * 11) * pulse;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
      const opacity = Math.round(28 + exposure * 33).toString(16).padStart(2, '0');
      halo.addColorStop(0, '#63bbff' + opacity);
      halo.addColorStop(1, '#4ea7ff00');
      glow(x, y, radius, halo);
      if (device) {
        drawDevice(node, exposure, seconds);
      } else {
        ctx.fillStyle = '#83bddcbb';
        ctx.fillRect(x - 2, y - 2, 4, 4);
      }
    }
  }

  function tick(time) {
    lastTime = time;
    draw(time, true);
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    toggle.setAttribute('aria-label', enabled ? 'Pausar animación' : 'Activar animación');
    toggle.setAttribute('data-playing', String(enabled));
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

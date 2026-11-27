const canvas = document.querySelector('#radar-art');
const context = canvas.getContext('2d');
const radar = canvas.parentElement;
const links = [...radar.querySelectorAll('.blip-link')];
const handle = document.querySelector('#readout-handle');
const role = document.querySelector('#readout-role');
const seekButton = document.querySelector('.seek-button');
const arrivalButton = document.querySelector('.arrival');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const plate = document.createElement('canvas');
const plateContext = plate.getContext('2d');
const origin = links.find((link) => link.dataset.role === 'Original');
const TAU = 2 * Math.PI;
let width = 0;
let height = 0;
let ratio = 1;
let points = [];
let hovering = null;
let focused = null;
let frame;
let tuned = origin;
let lockTimer;

function show(link) {
  if (handle.textContent === link.dataset.handle) return;
  handle.textContent = link.dataset.handle;
  handle.href = link.href;
  role.textContent = link.dataset.role;
}

function path(ctx, vertices, color, thickness = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  for (const [i, vertex] of vertices.entries()) {
    if (i === 0) ctx.moveTo(...vertex);
    else ctx.lineTo(...vertex);
  }
  ctx.stroke();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.stroke();
}

function paintPlate() {
  const ctx = plateContext;
  const center = points[links.indexOf(origin)];
  const [cx, cy] = center;
  const size = Math.min(width, height);
  const step = size / 22;
  ctx.clearRect(0, 0, width, height);

  for (let x = cx % step; x < width; x += step) {
    path(ctx, [[x, 0], [x, height]], '#cf70bc26', .65);
  }
  for (let y = cy % step; y < height; y += step) {
    path(ctx, [[0, y], [width, y]], '#cf70bc26', .65);
  }
  for (const radius of [.16, .25, .35, .45, .55, .67, .79]) {
    ellipse(ctx, cx, cy, width * radius, height * radius, '#fc91cb4d');
  }
  for (let i = 0; i < 72; i += 1) {
    const angle = i * TAU / 72;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const outer = i % 6 === 0 ? .485 : .464;
    path(ctx, [
      [cx + width * .451 * x, cy + height * .451 * y],
      [cx + width * outer * x, cy + height * outer * y]
    ], i % 6 === 0 ? '#ff9acaad' : '#ed7fc458');
  }

  for (const [index, [x, y]] of points.entries()) {
    if (links[index] === origin) continue;
    ctx.setLineDash([3, 4]);
    path(ctx, [center, [x, y]], '#ffa1ce91');
    ctx.setLineDash([]);
  }

  const margin = Math.max(10, size * .04);
  const length = size * .05;
  for (const [x, y, dx, dy] of [
    [margin, margin, 1, 1], [width - margin, margin, -1, 1],
    [margin, height - margin, 1, -1], [width - margin, height - margin, -1, -1]
  ]) {
    path(ctx, [[x, y + length * dy], [x, y], [x + length * dx, y]], '#fa92c0b0');
  }

  // Specks from a fixed sequence keep the radar stable during a sweep.
  let seed = 77219;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let i = 0; i < 390; i += 1) {
    const x = random() * width;
    const y = random() * height;
    const light = random();
    ctx.fillStyle = light > .94 ? '#ffd1e4a6' : '#cb7ebc49';
    const dot = light > .94 ? 1.4 : .7;
    ctx.fillRect(x, y, dot, dot);
  }
}

function paint(angle) {
  if (!width || !height) return;
  const center = points[links.indexOf(origin)];
  const [cx, cy] = center;
  const selected = hovering || focused || tuned;
  context.clearRect(0, 0, width, height);
  context.drawImage(plate, 0, 0, width, height);

  if (angle !== undefined) {
    const radius = Math.hypot(width, height);
    const sweep = .86;
    for (let i = 0; i < 36; i += 1) {
      const start = angle - sweep + (i * sweep) / 36;
      context.fillStyle = 'rgba(227, 251, 128, ' + (i / 345) + ')';
      context.beginPath();
      context.moveTo(cx, cy);
      context.arc(cx, cy, radius, start, start + sweep / 36 + .001);
      context.closePath();
      context.fill();
    }
    path(context, [center, [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]], '#e2fb8088');
  }

  if (selected && selected !== origin) {
    const point = points[links.indexOf(selected)];
    path(context, [center, point], '#e2fb80bd', 1.5);
  }
}

function resize() {
  const box = radar.getBoundingClientRect();
  width = box.width;
  height = box.height;
  if (!width || !height) return;
  ratio = Math.min(devicePixelRatio || 1, 2);
  for (const surface of [canvas, plate]) {
    surface.width = Math.round(width * ratio);
    surface.height = Math.round(height * ratio);
    surface.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  points = links.map((link) => {
    const item = link.parentElement.style;
    return [width * parseFloat(item.getPropertyValue('--x')) / 100, height * parseFloat(item.getPropertyValue('--y')) / 100];
  });
  paintPlate();
  paint();
}

function startSweep(duration, startAngle, arc) {
  cancelAnimationFrame(frame);
  let startTime;
  function sweep(now) {
    startTime ??= now;
    const progress = (now - startTime) / duration;
    if (progress < 1 && motion.matches) {
      paint(startAngle + progress * arc);
      frame = requestAnimationFrame(sweep);
    } else {
      frame = undefined;
      paint();
    }
  }
  frame = requestAnimationFrame(sweep);
}

function update() {
  show(hovering || focused || tuned);
  if (context && frame === undefined) paint();
}

function tune(link) {
  tuned.removeAttribute('aria-current');
  tuned = link;
  tuned.setAttribute('aria-current', 'true');
  hovering = null;
  update();
  if (motion.matches) {
    clearTimeout(lockTimer);
    radar.classList.add('is-seeking');
    lockTimer = setTimeout(() => radar.classList.remove('is-seeking'), 160);
  }
  if (context && points.length && motion.matches) {
    const [cx, cy] = points[links.indexOf(origin)];
    const [x, y] = points[links.indexOf(tuned)];
    const target = Math.atan2(y - cy, x - cx);
    startSweep(420, target - 1.2, 1.2);
  }
}

for (const link of links) {
  link.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'touch') { hovering = link; update(); }
  });
  link.addEventListener('pointerleave', () => { hovering = null; update(); });
  link.addEventListener('focus', () => { focused = link; update(); });
  link.addEventListener('blur', () => { focused = null; update(); });
}

tuned.setAttribute('aria-current', 'true');
seekButton.addEventListener('click', () => tune(links[(links.indexOf(tuned) + 1) % links.length]));
const latest = links.find((link) => link.dataset.handle === arrivalButton?.dataset.signal);
if (latest) {
  arrivalButton.addEventListener('click', () => tune(latest));
  arrivalButton.hidden = false;
}
seekButton.hidden = false;

if (context && plateContext) {
  new ResizeObserver(resize).observe(radar);
  radar.querySelector('.rings').classList.add('is-painted');
  if (motion.matches) startSweep(2200, -1.8, TAU);
}

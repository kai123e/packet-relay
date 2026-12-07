import { clearRoute, freshRoutes, isComplete, linkUsage, moveStatus, step, undo } from './engine.mjs';
import { levels } from './levels.mjs';

const byId = (id) => document.getElementById(id);
const canvas = byId('terrain');
const map = byId('board');
const stationLayer = byId('stations');
const dispatchLayer = byId('dispatches');
const status = byId('board-status');
const levelNav = byId('levels');
const resultDialog = byId('result-dialog');
const helpDialog = byId('help-dialog');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const storageKey = 'packet-relay-progress-v1';
const packetColors = ['#f3ce78', '#8ad8c4', '#c9b4ff'];
const messages = {
  current: 'The selected route ends here. Choose a neighboring station.',
  delivered: 'This route has reached its destination. Undo a hop if you want to reroute it.',
  visited: 'The route already passes through this station.',
  disconnected: 'There is no link from the end of this route to that station.',
  budget: 'This dispatch is out of hops. Undo a hop or clear the route.',
  full: 'This link has no free slots. Reroute a dispatch to free room.',
};

let levelIndex = 0;
let unlocked = loadProgress();
let active = 0;
let routes = [];
let transmitting = false;
let sent = false;
let stationButtons = new Map();
let stationInfo = new Map();
let initialized = false;

function loadProgress() {
  try {
    const value = Number(localStorage.getItem(storageKey));
    return Number.isInteger(value) ? Math.max(0, Math.min(levels.length - 1, value)) : 0;
  } catch {
    return 0;
  }
}

function saveProgress() {
  try {
    localStorage.setItem(storageKey, String(unlocked));
  } catch {
    // The game also works in browsers that block persistent storage.
  }
}

function level() {
  return levels[levelIndex];
}

function stationName(id) {
  return stationInfo.get(id)[1];
}

function routePath(route) {
  return route.map(stationName).join(' → ');
}

function setStatus(message) {
  if (status.textContent !== message) status.textContent = message;
}

function sayWhereToGo() {
  const dispatch = level().dispatches[active];
  const route = routes[active];
  if (sent) {
    setStatus('Every dispatch arrived. Choose Replay or another unlocked level.');
  } else if (transmitting) {
    setStatus('Transmitting across the relay network.');
  } else if (route.at(-1) === dispatch.to) {
    setStatus(isComplete(level(), routes)
      ? 'Every route is ready. Transmit the dispatches.'
      : `P${active + 1} is ready. Select another dispatch to continue.`);
  } else {
    const left = dispatch.hops - route.length + 1;
    setStatus(`P${active + 1} at ${stationName(route.at(-1))}. ${left} ${left === 1 ? 'hop' : 'hops'} left to reach ${stationName(dispatch.to)}.`);
  }
}

function setLevel(index, focusTitle = false) {
  levelIndex = index;
  active = 0;
  routes = freshRoutes(level());
  transmitting = false;
  sent = false;
  stationInfo = new Map(level().stations.map((station) => [station[0], station]));
  byId('level-kicker').textContent = level().cover;
  byId('level-title').textContent = level().name;
  byId('level-description').textContent = level().description;
  const hint = byId('hint');
  hint.setAttribute('aria-expanded', 'false');
  hint.textContent = 'Show hint';
  byId('hint-text').hidden = true;
  byId('hint-text').textContent = level().hint;
  makeStations();
  makeDispatches();
  renderLevelNav();
  render();
  sayWhereToGo();
  if (focusTitle) byId('level-title').focus({ preventScroll: true });
}

function renderLevelNav() {
  levelNav.replaceChildren();
  levels.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'level-tab';
    button.textContent = String(index + 1);
    button.setAttribute('aria-label', `Level ${index + 1}, ${item.name}${index > unlocked ? ', locked' : ''}`);
    button.disabled = index > unlocked || transmitting;
    if (index === levelIndex) button.setAttribute('aria-current', 'step');
    button.addEventListener('click', () => setLevel(index, true));
    levelNav.append(button);
  });
}

function makeStations() {
  stationLayer.replaceChildren();
  stationButtons = new Map();
  for (const [id, name, x, y] of level().stations) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'station';
    button.style.left = `${x}%`;
    button.style.top = `${y}%`;

    const marker = document.createElement('span');
    marker.className = 'station-marker';
    marker.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'station-label';
    label.textContent = name;
    const role = document.createElement('span');
    role.className = 'station-role';
    role.setAttribute('aria-hidden', 'true');
    button.append(marker, label, role);
    button.addEventListener('click', () => chooseStation(id));
    button.addEventListener('keydown', (event) => arrowFocus(event, id));
    stationButtons.set(id, { button, role });
    stationLayer.append(button);
  }
}

function arrowFocus(event, id) {
  const directions = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  const [, , x, y] = stationInfo.get(id);
  const [dx, dy] = direction;
  let best = Infinity;
  let next;
  for (const [other, , targetX, targetY] of level().stations) {
    const horizontal = targetX - x;
    const vertical = targetY - y;
    const forward = horizontal * dx + vertical * dy;
    const across = Math.abs(horizontal * dy - vertical * dx);
    if (forward <= 0) continue;
    const cost = forward + across * 2;
    if (cost < best) {
      best = cost;
      next = other;
    }
  }
  stationButtons.get(next)?.button.focus();
}

function makeDispatches() {
  dispatchLayer.replaceChildren();
  level().dispatches.forEach((dispatch, index) => {
    const button = document.createElement('button');
    button.className = 'dispatch';
    button.type = 'button';
    button.style.setProperty('--packet', packetColors[index]);
    const token = document.createElement('span');
    token.className = 'dispatch-token';
    token.textContent = `P${index + 1}`;
    const body = document.createElement('span');
    body.className = 'dispatch-body';
    const title = document.createElement('span');
    title.className = 'dispatch-name';
    title.textContent = `${stationName(dispatch.from)} → ${stationName(dispatch.to)}`;
    const summary = document.createElement('span');
    summary.className = 'dispatch-summary';
    const routeStatus = document.createElement('span');
    routeStatus.className = 'dispatch-status';
    body.append(title, summary, routeStatus);
    const progress = document.createElement('span');
    progress.className = 'hop-progress';
    button.append(token, body, progress);
    button.addEventListener('click', () => {
      if (transmitting) return;
      active = index;
      render();
      sayWhereToGo();
    });
    dispatchLayer.append(button);
  });
}

function chooseStation(id) {
  if (transmitting || sent) return;
  const result = moveStatus(level(), routes, active, id);
  if (result !== 'available' && result !== 'undo') {
    setStatus(messages[result]);
    return;
  }

  routes = step(level(), routes, active, id);
  render();
  sayWhereToGo();
}

function editRoute(edit) {
  routes = edit(routes, active);
  render();
  sayWhereToGo();
}

function renderStations() {
  const dispatch = level().dispatches[active];
  const current = routes[active].at(-1);
  map.style.setProperty('--active-packet', packetColors[active]);
  stationButtons.forEach(({ button, role }, id) => {
    const result = moveStatus(level(), routes, active, id);
    button.dataset.move = result;
    button.classList.toggle('target', id === dispatch.to);
    button.classList.toggle('head', id === current);
    button.classList.toggle('source', id === dispatch.from);
    button.disabled = transmitting;
    const tags = [];
    if (id === dispatch.to) tags.push('destination');
    if (id === dispatch.from) tags.push('source');
    if (id === current) tags.push('current');
    if (result === 'available' && !sent) tags.push('available hop');
    if (result === 'undo' && !sent) tags.push('undo one hop');
    const roleText = id === dispatch.to ? 'Goal' : id === current ? 'Here' : id === dispatch.from ? 'Start' : '';
    role.textContent = roleText;
    button.setAttribute('aria-label', [stationName(id), ...tags].join(', '));
  });
}

function renderDispatches() {
  const count = routes.filter((route, index) => route.at(-1) === level().dispatches[index].to).length;
  byId('dispatch-count').textContent = `${count}/${routes.length} ready`;

  for (const [index, button] of [...dispatchLayer.children].entries()) {
    const dispatch = level().dispatches[index];
    const path = routes[index];
    const complete = path.at(-1) === dispatch.to;
    const used = path.length - 1;
    const summary = used ? routePath(path) : 'Waiting for route';
    const routeStatus = complete ? (sent ? 'Delivered' : 'Route ready') : '';
    button.setAttribute('aria-pressed', String(index === active));
    button.disabled = transmitting;
    button.querySelector('.dispatch-summary').textContent = summary;
    button.querySelector('.dispatch-status').textContent = routeStatus;
    button.querySelector('.hop-progress').textContent = `${used}/${dispatch.hops}`;
    button.setAttribute('aria-label', `P${index + 1}, ${stationName(dispatch.from)} to ${stationName(dispatch.to)}, ${used} of ${dispatch.hops} hops, ${summary}${routeStatus ? ', ' + routeStatus : ''}`);
  }

  const canEdit = !transmitting && !sent && routes[active].length > 1;
  byId('undo').disabled = !canEdit;
  byId('clear').disabled = !canEdit;
  byId('reset').disabled = transmitting;
  byId('transmit').disabled = transmitting || sent || !isComplete(level(), routes);
  byId('transmit-label').textContent = transmitting ? 'Transmitting…' : sent ? 'Dispatches delivered' :
    `Transmit ${routes.length === 1 ? 'dispatch' : 'dispatches'}`;
}

function render() {
  renderStations();
  renderDispatches();
  if (initialized) paintBoard();
}

function traceContour(context, w, h, rise, component) {
  context.beginPath();
  for (let x = 0; x <= w + 12; x += 6) {
    const phase = x / w;
    const y = rise * h + Math.sin(phase * 7.1 + rise * 4 + component) * h * .1 +
      Math.sin(phase * 15.5 + rise * 7) * h * .025;
    if (x === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.stroke();
}

function drawLand(context, w, h) {
  context.fillStyle = '#182620';
  context.fillRect(0, 0, w, h);
  const glow = context.createRadialGradient(w * .74, h * .17, 3, w * .74, h * .17, w * .83);
  glow.addColorStop(0, '#28382c');
  glow.addColorStop(1, '#13201b');
  context.fillStyle = glow;
  context.fillRect(0, 0, w, h);
  context.lineWidth = 1;
  for (let line = -2; line < 33; line += 1) {
    context.strokeStyle = line % 5 === 0 ? '#abb59632' : '#abb5961b';
    traceContour(context, w, h, line / 28, levelIndex * .31);
  }

  context.beginPath();
  context.moveTo(w * .65, -10);
  context.bezierCurveTo(w * .85, h * .23, w * .41, h * .4, w * .47, h * .65);
  context.bezierCurveTo(w * .51, h * .87, w * .34, h * .92, w * .3, h + 8);
  context.strokeStyle = '#0f1b1acc';
  context.lineWidth = Math.max(w * .12, 29);
  context.stroke();
  context.strokeStyle = '#35524977';
  context.lineWidth = Math.max(w * .076, 23);
  context.stroke();
  context.strokeStyle = '#5d877d33';
  context.lineWidth = 1;
  context.stroke();
}

function line(context, start, end, color, width, dashed = false) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.lineCap = 'round';
  context.setLineDash(dashed ? [3, 5] : []);
  context.beginPath();
  context.moveTo(...start);
  context.lineTo(...end);
  context.stroke();
  context.setLineDash([]);
}

function paintBoard(pulse = -1) {
  const w = map.clientWidth;
  const h = map.clientHeight;
  if (!w || !h) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(w * ratio);
  const height = Math.round(h * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawLand(context, w, h);
  const point = (id) => {
    const [, , x, y] = stationInfo.get(id);
    return [x * w / 100, y * h / 100];
  };

  for (const link of level().links) {
    const [a, b, capacity] = link;
    const start = point(a);
    const end = point(b);
    const occupied = linkUsage(routes, link);
    const vector = [end[0] - start[0], end[1] - start[1]];
    const distance = Math.hypot(...vector);
    const offset = [(-vector[1] / distance) * 3.2, (vector[0] / distance) * 3.2];
    const pair = capacity === 2;
    const laneCount = pair ? 2 : 1;

    for (let lane = 0; lane < laneCount; lane += 1) {
      const sign = pair ? lane * 2 - 1 : 0;
      const laneStart = [start[0] + sign * offset[0], start[1] + sign * offset[1]];
      const laneEnd = [end[0] + sign * offset[0], end[1] + sign * offset[1]];
      const owner = occupied[lane];
      line(context, laneStart, laneEnd, '#111814', owner !== undefined ? 7 : 4);
      line(context, laneStart, laneEnd, owner !== undefined ? packetColors[owner] : '#a9ba9c9c',
        owner !== undefined ? 3 : 1.45, owner === undefined);
    }

    if (pair) {
      const x = (start[0] + end[0]) / 2;
      const y = (start[1] + end[1]) / 2 - 13;
      context.fillStyle = '#15231c';
      context.fillRect(x - 10, y - 8, 20, 13);
      context.fillStyle = '#b8c4af';
      context.font = 'bold 10px system-ui';
      context.textAlign = 'center';
      context.fillText('×2', x, y + 2);
    }
  }

  if (pulse >= 0) {
    for (const [index, route] of routes.entries()) {
      const progress = pulse * (route.length - 1);
      const segment = Math.min(route.length - 2, Math.floor(progress));
      const start = point(route[segment]);
      const end = point(route[segment + 1]);
      const fraction = progress - segment;
      context.beginPath();
      context.arc(start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction, 5, 0, Math.PI * 2);
      context.fillStyle = '#fff3d0';
      context.shadowColor = packetColors[index];
      context.shadowBlur = 11;
      context.fill();
      context.shadowBlur = 0;
    }
  }
}

function transmit() {
  if (transmitting || sent || !isComplete(level(), routes)) return;
  if (helpDialog.open) helpDialog.close();
  transmitting = true;
  renderLevelNav();
  render();
  sayWhereToGo();

  if (reducedMotion.matches) {
    finishTransmission();
    return;
  }

  let start;
  function animate(time) {
    start ??= time;
    const progress = Math.min(1, (time - start) / 660);
    paintBoard(progress);
    if (progress < 1) requestAnimationFrame(animate);
    else finishTransmission();
  }
  requestAnimationFrame(animate);
}

function finishTransmission() {
  transmitting = false;
  sent = true;
  unlocked = Math.min(levels.length - 1, Math.max(unlocked, levelIndex + 1));
  saveProgress();
  renderLevelNav();
  render();
  sayWhereToGo();

  const finalLevel = levelIndex === levels.length - 1;
  byId('result-kicker').textContent = finalLevel ? 'Network restored' : `Level ${levelIndex + 1} complete`;
  byId('result-title').textContent = finalLevel ? 'The valley is back online.' : 'Signal received.';
  byId('result-text').textContent = finalLevel
    ? 'All six maps are open if you’d like to try a different route.'
    : `Every dispatch reached its destination. ${levels[levelIndex + 1].name} is now open.`;
  byId('keep-playing').textContent = finalLevel ? 'Back to the map' : 'Next level';
  if (helpDialog.open) helpDialog.close();
  resultDialog.showModal();
  byId('keep-playing').focus();
}

byId('open-help').addEventListener('click', () => helpDialog.showModal());
byId('undo').addEventListener('click', () => editRoute(undo));
byId('clear').addEventListener('click', () => editRoute(clearRoute));
byId('reset').addEventListener('click', () => setLevel(levelIndex, true));
byId('transmit').addEventListener('click', transmit);
byId('hint').addEventListener('click', (event) => {
  const hint = byId('hint-text');
  hint.hidden = !hint.hidden;
  event.currentTarget.textContent = hint.hidden ? 'Show hint' : 'Hide hint';
  event.currentTarget.setAttribute('aria-expanded', String(!hint.hidden));
});
byId('keep-playing').addEventListener('click', () => {
  resultDialog.close();
  if (levelIndex < levels.length - 1) setLevel(levelIndex + 1, true);
  else byId('level-title').focus({ preventScroll: true });
});
byId('replay').addEventListener('click', () => {
  resultDialog.close();
  setLevel(levelIndex, true);
});
resultDialog.addEventListener('close', () => byId('level-title').focus({ preventScroll: true }));
new ResizeObserver(() => { if (initialized && !transmitting) paintBoard(); }).observe(map);
setLevel(0);
initialized = true;
paintBoard();

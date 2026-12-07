import { broadcast, forecast, missionStatus, signalRating, startMission } from './engine.mjs';
import { missions } from './levels.mjs';

const byId = (id) => document.getElementById(id);
const board = byId('board');
const canvas = byId('map');
const help = byId('help-dialog');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const channelButtons = [...document.querySelectorAll('[data-channel]')];
const storageKey = 'packet-relay-night-channels-v1-best';
const bests = loadBests();
const packets = [
  { glyph: 'P', className: 'pip' },
  { glyph: 'D', className: 'dot' },
  { glyph: 'X', className: 'dash' },
];
const tones = { amber: '#ffbc70', cyan: '#72e8ef' };

let current = 0;
let state;
let forecastChannel;
let motion;
let animation;
let tokenEls = [];
let deliveryBeats = [];

function loadBests() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    return missions.map((mission, index) => {
      const score = stored?.[index];
      return Number.isInteger(score) && score >= mission.par && score <= mission.limit ? score : null;
    });
  } catch {
    return missions.map(() => null);
  }
}

function recordBest() {
  if (bests[current] && bests[current] <= state.beat) return;
  bests[current] = state.beat;
  try {
    localStorage.setItem(storageKey, JSON.stringify(bests));
  } catch {
    // Session records still work when the browser disallows persistence.
  }
}

function mission() {
  return missions[current];
}

function nameOf(station) {
  return mission().stations[station][0];
}

function pointOf(station) {
  return mission().stations[station].slice(1);
}

function marker(index) {
  const item = document.createElement('span');
  item.className = `packet-icon ${packets[index].className}`;
  item.textContent = packets[index].glyph;
  item.setAttribute('aria-hidden', 'true');
  return item;
}

function location(element, [x, y]) {
  element.style.left = `${x}%`;
  element.style.top = `${y}%`;
}

function loadMission(index) {
  clearTimeout(animation);
  current = index;
  state = startMission(mission());
  deliveryBeats = mission().packets.map(() => null);
  motion = undefined;
  forecastChannel = undefined;
  board.removeAttribute('data-pulse');
  byId('result').hidden = true;
  byId('mission-name').textContent = mission().name;
  byId('mission-description').textContent = mission().description;
  byId('status').textContent = 'Choose a broadcast. All packets react on the same beat.';
  buildBoard();
  buildNavigation();
  render();
}

function buildBoard() {
  const stations = byId('stations');
  const tokens = byId('tokens');
  stations.replaceChildren();
  tokens.replaceChildren();
  for (const [id, [name, x, y]] of Object.entries(mission().stations)) {
    const node = document.createElement('div');
    const goal = mission().packets.findIndex((packet) => packet.goal === id);
    node.className = `station${goal < 0 ? '' : ' goal ' + packets[goal].className}`;
    location(node, [x, y]);
    const label = document.createElement('span');
    label.className = 'station-name';
    label.textContent = name;
    const hub = document.createElement('span');
    hub.className = 'station-hub';
    if (goal >= 0) {
      const flag = marker(goal);
      flag.classList.add('goal-flag');
      flag.title = `Destination for ${mission().packets[goal].name}`;
      label.prepend(flag);
    }
    if (id === mission().interference) {
      node.classList.add('interference');
      const warning = document.createElement('span');
      warning.className = 'interference-label';
      warning.textContent = 'Jam relay';
      node.append(warning);
    }
    node.append(hub, label);
    stations.append(node);
  }

  tokenEls = mission().packets.map((_, index) => {
    const token = marker(index);
    token.classList.add('token', 'initial');
    tokens.append(token);
    return token;
  });

  placeTokens();
  // Establish an initial layout so switching missions or restarting never animates from a stale board.
  tokens.getBoundingClientRect();
  tokenEls.forEach((token) => token.classList.remove('initial'));
}

function placeTokens() {
  for (const [index, id] of state.positions.entries()) {
    const here = state.positions.flatMap((station, other) => station === id ? [other] : []);
    const [x, y] = pointOf(id);
    const slot = here.indexOf(index);
    const token = tokenEls[index];
    location(token, [x + (slot - (here.length - 1) / 2) * 4.5, y - (here.length > 1 ? 2 : 0)]);
    token.classList.toggle('docked', id === mission().packets[index].goal);
  }
}

function buildNavigation() {
  const nav = byId('mission-nav');
  nav.replaceChildren(...missions.map((item, index) => {
    const button = document.createElement('button');
    button.className = 'mission-tab';
    button.type = 'button';
    button.textContent = String(index + 1);
    button.title = item.name;
    button.setAttribute('aria-label', `Mission ${index + 1}, ${item.name}${bests[index] ? ', cleared' : ''}`);
    if (index === current) button.setAttribute('aria-current', 'step');
    if (bests[index]) button.classList.add('cleared');
    button.addEventListener('click', () => {
      loadMission(index);
      byId('mission-nav').children[index].focus({ preventScroll: true });
    });
    return button;
  }));
}

function setRoster() {
  const roster = byId('packet-roster');
  roster.replaceChildren(...mission().packets.map((packet, index) => {
    const chip = document.createElement('div');
    const currentStation = state.positions[index];
    const docked = currentStation === packet.goal;
    chip.className = `packet-chip ${packets[index].className}${docked ? ' arrived' : ''}`;
    const label = document.createElement('span');
    label.textContent = docked ? `${packet.name} docked · beat ${deliveryBeats[index]}`
      : `${packet.name}: ${nameOf(currentStation)} → ${nameOf(packet.goal)}`;
    if (docked) label.setAttribute('aria-label', `${packet.name} docked at ${nameOf(packet.goal)} on beat ${deliveryBeats[index]}`);
    chip.append(marker(index), label);
    return chip;
  }));
}

function forecastText(move) {
  if (move.kind === 'parked') return 'docked';
  if (move.kind === 'holds') return 'holds';
  if (move.kind === 'jammed') return `Jam at ${nameOf(move.jamAt)}`;
  return `→ ${nameOf(move.to)}${move.kind === 'delivered' ? ' ✓' : ''}`;
}

function render() {
  const remaining = mission().limit - state.beat;
  byId('beat-count').textContent = `${remaining} ${remaining === 1 ? 'beat' : 'beats'} left`;
  byId('beat-dots').replaceChildren(...Array.from({ length: mission().limit }, (_, i) => {
    const dot = document.createElement('span');
    if (i >= remaining) dot.className = 'spent';
    return dot;
  }));

  const won = missionStatus(mission(), state) === 'won';
  const ended = won || remaining === 0;
  channelButtons.forEach((button) => {
    const { channel } = button.dataset;
    const preview = byId(`${channel}-preview`);
    preview.replaceChildren(...forecast(mission(), state, channel).map((move, index) => {
      const item = document.createElement('span');
      item.className = `preview-row ${move.kind}`;
      const packet = document.createElement('span');
      packet.append(marker(index), document.createTextNode(mission().packets[index].name));
      const prediction = document.createElement('span');
      prediction.textContent = forecastText(move);
      if (move.kind === 'delivered') prediction.setAttribute('aria-label', `docks at ${nameOf(move.to)}`);
      item.append(packet, prediction);
      return item;
    }));
  });
  setChannelAvailability(ended);

  setRoster();
  placeTokens();
  const score = bests[current];
  byId('best').textContent = score ? `Best: ${score} beats · ${'★'.repeat(signalRating(mission(), score))}` :
    `Three stars in ${mission().par} beats`;
  paintBoard();
}

function setChannelAvailability(ended) {
  channelButtons.forEach((button) => {
    button.disabled = ended && !motion;
    button.setAttribute('aria-disabled', String(Boolean(motion) || ended));
    button.querySelector('.broadcast-state').textContent = motion?.channel === button.dataset.channel ? 'On air' : '';
  });
}

function broadcastFeedback(chosenChannel, plan) {
  const name = chosenChannel === 'amber' ? 'Amber' : 'Cyan';
  const phrases = plan.flatMap((move, index) => {
    const packet = mission().packets[index].name;
    if (move.kind === 'parked' || move.kind === 'jammed') return [];
    if (move.kind === 'holds') return [`${packet} held at ${nameOf(move.from)}`];
    const verb = move.kind === 'delivered' ? 'docked at' : 'moved to';
    return [`${packet} ${verb} ${nameOf(move.to)}`];
  });
  const jammed = plan.flatMap((move, index) => move.kind === 'jammed' ? [mission().packets[index].name] : []);
  if (jammed.length) {
    const relay = nameOf(plan.find((move) => move.kind === 'jammed').jamAt);
    phrases.unshift(`Jam at ${relay}: ${jammed.join(' and ')} held, 1 beat spent`);
  }
  return `${name}: ${phrases.join(' · ')}.`;
}

function play(channel) {
  if (motion || missionStatus(mission(), state) !== 'active') return;
  const plan = forecast(mission(), state, channel);
  state = broadcast(mission(), state, channel);
  plan.forEach((move, index) => {
    if (move.kind === 'delivered') deliveryBeats[index] = state.beat;
  });
  if (missionStatus(mission(), state) === 'won') recordBest();
  byId('status').textContent = broadcastFeedback(channel, plan);
  motion = { channel, plan };
  board.dataset.pulse = channel;
  render();
  if (reducedMotion.matches) settle();
  else animation = setTimeout(settle, 360);
}

function settle() {
  const jam = motion?.plan.find((move) => move.kind === 'jammed');
  motion = undefined;
  board.removeAttribute('data-pulse');
  paintBoard();
  const outcome = missionStatus(mission(), state);
  setChannelAvailability(outcome !== 'active');
  if (outcome === 'active') return;
  const won = outcome === 'won';
  const stamp = won ? '★'.repeat(signalRating(mission(), state.beat)) : '×';
  byId('result-imprint').textContent = stamp;
  byId('result').classList.toggle('successful', won);
  byId('result-title').textContent = won ? 'All packets delivered' : 'Out of beats';
  const missing = mission().packets.flatMap((packet, index) => {
    const at = state.positions[index];
    return at === packet.goal ? [] : [`${packet.name} at ${nameOf(at)}, needed ${nameOf(packet.goal)}`];
  });
  const loss = `${jam ? `Jam at ${nameOf(jam.jamAt)} spent the last beat. ` : ''}${missing.join(' · ')}.`;
  byId('result-note').textContent = won ? `${state.beat} broadcasts · ${stamp.length} of 3 stars` : loss;
  const feedback = byId('status');
  feedback.textContent = won ? `${feedback.textContent} All packets delivered.` : `Out of beats. ${loss}`;
  byId('next').hidden = !won || current === missions.length - 1;
  byId('result').hidden = false;
  if (!help.open) byId(won && !byId('next').hidden ? 'next' : 'replay').focus({ preventScroll: true });
  if (won) buildNavigation();
}

function pathFor(start, end, curved) {
  const [sx, sy] = start;
  const [ex, ey] = end;
  const dx = ex - sx;
  const dy = ey - sy;
  const length = Math.hypot(dx, dy);
  const bend = curved ? Math.min(length / 3, 21) : 0;
  return [start, [(sx + ex) / 2 - dy * bend / length, (sy + ey) / 2 + dx * bend / length], end];
}

function at(path, t) {
  const u = 1 - t;
  return path[0].map((_, coordinate) => u * u * path[0][coordinate] +
    2 * u * t * path[1][coordinate] + t * t * path[2][coordinate]);
}

function drawLink(context, path, channel, highlighted) {
  const [start, middle, end] = path;
  context.lineCap = 'round';
  context.strokeStyle = tones[channel];
  context.lineWidth = highlighted ? 3 : 1.4;
  context.globalAlpha = highlighted ? .95 : .62;
  context.setLineDash(channel === 'cyan' ? [3, 5] : []);
  context.beginPath();
  context.moveTo(...start);
  context.quadraticCurveTo(...middle, ...end);
  context.stroke();
  context.setLineDash([]);

  const tip = at(path, .64);
  const before = at(path, .57);
  const direction = Math.atan2(tip[1] - before[1], tip[0] - before[0]);
  const arrowSize = highlighted ? 8 : 6;
  context.fillStyle = tones[channel];
  context.globalAlpha = 1;
  context.beginPath();
  context.moveTo(...tip);
  context.lineTo(tip[0] - Math.cos(direction - .57) * arrowSize, tip[1] - Math.sin(direction - .57) * arrowSize);
  context.lineTo(tip[0] - Math.cos(direction + .57) * arrowSize, tip[1] - Math.sin(direction + .57) * arrowSize);
  context.closePath();
  context.fill();
}

function landscape(context, width, height) {
  const sky = context.createLinearGradient(0, 0, width * .3, height);
  sky.addColorStop(0, '#1a1b43');
  sky.addColorStop(.56, '#25234e');
  sky.addColorStop(1, '#141938');
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  const moonX = width * .84;
  const moonY = height * .19;
  const moonR = Math.min(width * .11, 84);
  const glow = context.createRadialGradient(moonX, moonY, 0, moonX, moonY, moonR * 2.1);
  glow.addColorStop(0, '#ab83fa45');
  glow.addColorStop(1, '#a35bff00');
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  for (let i = 0; i < 47; i += 1) {
    context.fillStyle = i % 6 === 0 ? '#ffefe07c' : '#c3c0ff39';
    const x = ((i * 103 + current * 37) % 487) / 487 * width;
    const y = ((i * 31 + 17) % 257) / 257 * height;
    context.fillRect(x, y, i % 6 === 0 ? 2 : 1, i % 6 === 0 ? 2 : 1);
  }

  context.strokeStyle = '#b39ae727';
  context.lineWidth = 1;
  for (let ring = 0; ring < 4; ring += 1) {
    context.beginPath();
    context.arc(moonX, moonY, moonR + ring * 12, 0, Math.PI * 2);
    context.stroke();
  }

  for (let layer = 0; layer < 3; layer += 1) {
    const offset = current * .8 + layer * .8;
    context.fillStyle = ['#45406c60', '#27294c', '#191e3b'][layer];
    context.beginPath();
    context.moveTo(0, height);
    for (let x = 0; x <= width + 9; x += 6) {
      const phase = x * 8 / width + offset;
      const y = height * (.58 + layer * .125) +
        (Math.cos(phase) * .1 + Math.sin(phase * 2.3) * .04) * height;
      context.lineTo(x, y);
    }
    context.lineTo(width, height);
    context.closePath();
    context.fill();
  }
}

function paintBoard() {
  if (!state) return;
  const width = board.clientWidth;
  const height = board.clientHeight;
  if (!width || !height) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  landscape(context, width, height);
  const scaled = (id) => {
    const [x, y] = pointOf(id);
    return [x * width / 100, y * height / 100];
  };

  const channel = motion?.channel ?? forecastChannel;
  const plan = motion?.plan ?? (channel ? forecast(mission(), state, channel) : []);
  const highlighted = plan.filter(({ from, to, jamAt }) => from !== to || jamAt);
  const edges = Object.entries(mission().links).flatMap(([from, directions]) =>
    Object.entries(directions).map(([kind, to]) => ({ from, to, kind }))
  );
  for (const { from, to, kind } of edges) {
    const path = pathFor(scaled(from), scaled(to), Object.values(mission().links[to] ?? {}).includes(from));
    drawLink(context, path, kind, false);
  }
  for (const { from, to, jamAt } of highlighted) {
    const target = jamAt ?? to;
    const path = pathFor(scaled(from), scaled(target), Object.values(mission().links[target] ?? {}).includes(from));
    drawLink(context, path, channel, true);
  }

  const jam = highlighted.find(({ jamAt }) => jamAt);
  if (jam) {
    const [x, y] = scaled(jam.jamAt);
    context.beginPath();
    context.arc(x, y, 18, 0, Math.PI * 2);
    context.lineWidth = 2;
    context.strokeStyle = '#ff91ae';
    context.stroke();
  }
}

for (const button of channelButtons) {
  const { channel } = button.dataset;
  button.addEventListener('click', () => play(channel));
  const showPreview = () => { if (!button.disabled && !motion) { forecastChannel = channel; paintBoard(); } };
  const clearPreview = () => { if (forecastChannel === channel) { forecastChannel = undefined; paintBoard(); } };
  button.addEventListener('pointerenter', showPreview);
  button.addEventListener('focus', showPreview);
  button.addEventListener('pointerleave', clearPreview);
  button.addEventListener('blur', clearPreview);
}
byId('restart').addEventListener('click', () => loadMission(current));
byId('help').addEventListener('click', () => help.showModal());
byId('replay').addEventListener('click', () => {
  loadMission(current);
  channelButtons[0].focus({ preventScroll: true });
});
byId('next').addEventListener('click', () => {
  loadMission(current + 1);
  channelButtons[0].focus({ preventScroll: true });
});
document.addEventListener('keydown', (event) => {
  if (help.open || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (!['a', 'c', 'r'].includes(key)) return;
  event.preventDefault();
  if (key === 'r') loadMission(current);
  else play(key === 'a' ? 'amber' : 'cyan');
});
new ResizeObserver(paintBoard).observe(board);
loadMission(0);

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clearRoute, freshRoutes, isComplete, linkBetween, linkUsage, moveStatus, step, undo, usesLink } from '../src/engine.mjs';
import { levels } from '../src/levels.mjs';

const solutions = [
  ['mpb'],
  ['rfsnl', 'ajnb'],
  ['ochb', 'mchs'],
  ['prsh', 'frcsl', 'acnb'],
  ['aucl', 'mpcs', 'bcpr'],
  ['mjnsl', 'fnsch', 'ajrh'],
];

for (const [index, level] of levels.entries()) {
  test(`clear level ${index + 1}: ${level.name}`, () => {
    const stationIds = new Set(level.stations.map(([id]) => id));
    assert.equal(stationIds.size, level.stations.length);
    let routes = freshRoutes(level);
    assert.equal(isComplete(level, routes), false);
    for (const [dispatchIndex, solution] of solutions[index].entries()) {
      assert.equal(solution[0], level.dispatches[dispatchIndex].from);
      for (const station of solution.slice(1)) {
        assert.ok(stationIds.has(station));
        assert.equal(moveStatus(level, routes, dispatchIndex, station), 'available');
        routes = step(level, routes, dispatchIndex, station);
      }
      assert.equal(routes[dispatchIndex].join(''), solution);
    }
    assert.equal(isComplete(level, routes), true);
  });
}

test('classic errors leave route state unchanged and Undo can recover a mistaken branch', () => {
  const level = levels[0];
  const start = freshRoutes(level);
  assert.equal(moveStatus(level, start, 0, 'm'), 'current');
  assert.equal(moveStatus(level, start, 0, 'b'), 'disconnected');
  assert.equal(step(level, start, 0, 'b'), start);
  assert.equal(undo(start, 0), start);
  assert.equal(clearRoute(start, 0), start);
  const atCairn = step(level, step(level, start, 0, 'r'), 0, 'c');
  assert.equal(moveStatus(level, atCairn, 0, 'b'), 'budget');
  assert.deepEqual(step(level, atCairn, 0, 'r'), [['m', 'r']]);
  assert.deepEqual(clearRoute(atCairn, 0), start);
  const atBeacon = step(level, step(level, start, 0, 'p'), 0, 'b');
  assert.equal(moveStatus(level, atBeacon, 0, 'c'), 'delivered');
});

test('loopy routes cannot revisit a station and reserve links independent of direction', () => {
  const level = levels[4];
  const m = freshRoutes(level);
  const routed = step(level, step(level, m, 0, 'u'), 0, 'p');
  assert.equal(moveStatus(level, routed, 0, 'a'), 'visited');
  assert.equal(usesLink(routed[0], 'p', 'u'), true);
  assert.equal(usesLink(routed[0], 'u', 'p'), true);
  assert.equal(usesLink(routed[0], 'p', 'r'), false);
  assert.deepEqual(linkBetween(level, 'c', 'p'), ['p', 'c', 2]);
});

test('capacity is shared in both directions and undo frees a slot', () => {
  const level = levels[1];
  let routes = freshRoutes(level);
  routes = step(level, step(level, routes, 0, 'j'), 0, 'n');
  routes = step(level, routes, 1, 'j');
  assert.equal(moveStatus(level, routes, 1, 'n'), 'full');
  assert.deepEqual(linkUsage(routes, ['n','j']), [0]);
  routes = undo(routes, 0);
  assert.deepEqual(linkUsage(routes, ['n','j']), []);
  assert.equal(moveStatus(level, routes, 1, 'n'), 'available');
});

test('a two-slot link accepts two dispatches and refuses a third', () => {
  const level = {
    links: [['x', 'y', 2]],
    dispatches: [{ from: 'x', to: 'y', hops: 1 }, { from: 'y', to: 'x', hops: 1 },
      { from: 'x', to: 'y', hops: 1 }],
  };
  let routes = freshRoutes(level);
  routes = step(level, step(level, routes, 0, 'y'), 1, 'x');
  assert.deepEqual(linkUsage(routes, level.links[0]), [0, 1]);
  assert.equal(moveStatus(level, routes, 2, 'y'), 'full');
  assert.equal(step(level, routes, 2, 'y'), routes);
  routes = clearRoute(routes, 1);
  assert.equal(moveStatus(level, routes, 2, 'y'), 'available');
  assert.deepEqual(routes[0], ['x', 'y']);
});

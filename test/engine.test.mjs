import assert from 'node:assert/strict';
import { test } from 'node:test';
import { broadcast, channels, forecast, missionStatus, signalRating, startMission } from '../src/engine.mjs';
import { missions } from '../src/levels.mjs';

function allWins(mission, state = startMission(mission), sequence = []) {
  switch (missionStatus(mission, state)) {
    case 'won': return [sequence];
    case 'lost': return [];
    default: return channels.flatMap((channel) => allWins(mission, broadcast(mission, state, channel), [...sequence, channel]));
  }
}

for (const mission of missions) {
  test(`${mission.name} has distinct and viable openings and a measured par`, () => {
    const initial = startMission(mission);
    assert.equal(new Set(mission.packets.map(({ goal }) => goal)).size, mission.packets.length);
    for (const [from, links] of Object.entries(mission.links)) {
      assert.ok(mission.stations[from]);
      for (const [channel, to] of Object.entries(links)) {
        assert.ok(channels.includes(channel));
        assert.ok(mission.stations[to]);
      }
    }

    assert.notDeepEqual(broadcast(mission, initial, 'amber').positions, broadcast(mission, initial, 'cyan').positions);
    const wins = allWins(mission);
    assert.ok(wins.length > 1);
    assert.ok(channels.every((channel) => wins.some((sequence) => sequence[0] === channel)));
    assert.equal(Math.min(...wins.map((sequence) => sequence.length)), mission.par);
    assert.ok(wins.some((sequence) => sequence.length === mission.limit));
  });
}

test('opening choices move all packets simultaneously with different consequences', () => {
  const mission = missions[0];
  const initial = startMission(mission);
  assert.deepEqual(forecast(mission, initial, 'amber'), [
    { from: 'w', to: 'j', kind: 'moves' }, { from: 's', to: 'd', kind: 'moves' },
  ]);
  assert.deepEqual(broadcast(mission, initial, 'cyan'), { beat: 1, positions: ['h', 'n'] });
  assert.deepEqual(initial, { beat: 0, positions: ['w', 's'] });
  assert.throws(() => forecast(mission, initial, 'green'), /Unknown channel/);
});

test('a packet holds without an outgoing link and stays parked at its own goal', () => {
  const mission = missions[0];
  const open = broadcast(mission, startMission(mission), 'amber');
  assert.deepEqual(forecast(mission, open, 'amber'), [
    { from: 'j', to: 'p', kind: 'delivered' }, { from: 'd', to: 'd', kind: 'holds' },
  ]);
  const next = broadcast(mission, open, 'amber');
  assert.equal(forecast(mission, next, 'cyan')[0].kind, 'parked');
  assert.deepEqual(broadcast(mission, next, 'cyan'), { beat: 3, positions: ['p', 'n'] });
});

test('reaching someone else’s goal does not park a packet', () => {
  const mission = missions[2];
  const initial = startMission(mission);
  assert.equal(initial.positions[2], mission.packets[1].goal);
  assert.deepEqual(forecast(mission, initial, 'amber')[2], { from: 'u', to: 'w', kind: 'moves' });
});

test('final beat can win, incomplete routes lose and end states do not change', () => {
  const mission = missions[0];
  const late = { beat: mission.limit - 1, positions: ['p', 'n'] };
  const win = broadcast(mission, late, 'cyan');
  assert.equal(missionStatus(mission, win), 'won');
  assert.equal(win.beat, mission.limit);
  const loss = broadcast(mission, late, 'amber');
  assert.equal(missionStatus(mission, loss), 'lost');
  assert.equal(broadcast(mission, win, 'amber'), win);
  assert.equal(broadcast(mission, loss, 'cyan'), loss);
  assert.deepEqual([4, 5, 6].map((beat) => signalRating(mission, beat)), [3, 2, 1]);
});

test('mission pars match the authored progression', () => {
  assert.deepEqual(missions.map(({ par }) => par), [4, 5, 7, 7]);
});

test('Counterflow keeps multiple packets in play through both initial broadcasts', () => {
  const mission = missions[1];
  for (const first of channels) {
    for (const second of channels) {
      const afterTwo = broadcast(mission, broadcast(mission, startMission(mission), first), second);
      const delivered = mission.packets.filter(({ goal }, index) => afterTwo.positions[index] === goal);
      assert.ok(delivered.length <= 1, `${first} then ${second} docks too many packets early`);
    }
  }
});

test('simultaneous arrivals jam only those entering the relay and still spend the beat', () => {
  const mission = missions[3];
  const initial = startMission(mission);
  assert.deepEqual(forecast(mission, initial, 'cyan'), [
    { from: 'n', to: 'n', kind: 'jammed', jamAt: 'c' },
    { from: 'e', to: 'e', kind: 'jammed', jamAt: 'c' },
    { from: 'u', to: 'v', kind: 'moves' },
  ]);
  assert.deepEqual(broadcast(mission, initial, 'cyan'), { beat: 1, positions: ['n', 'e', 'v'] });
  const singleArrival = { beat: 1, positions: ['n', 's', 'u'] };
  assert.equal(forecast(mission, singleArrival, 'cyan')[0].to, 'c');
});

test('a packet parked at the interference relay does not block a single incoming packet', () => {
  const mission = {
    interference: 'relay',
    links: { source: { cyan: 'relay' } },
    packets: [{ start: 'source', goal: 'elsewhere' }, { start: 'relay', goal: 'relay' }],
  };
  assert.deepEqual(forecast(mission, startMission(mission), 'cyan'), [
    { from: 'source', to: 'relay', kind: 'moves' },
    { from: 'relay', to: 'relay', kind: 'parked' },
  ]);
});

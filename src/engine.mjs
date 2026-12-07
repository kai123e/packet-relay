export const channels = ['amber', 'cyan'];

export function startMission(mission) {
  return { beat: 0, positions: mission.packets.map(({ start }) => start) };
}

export function missionStatus(mission, state) {
  if (mission.packets.every(({ goal }, index) => state.positions[index] === goal)) return 'won';
  return state.beat >= mission.limit ? 'lost' : 'active';
}

export function forecast(mission, state, channel) {
  if (!channels.includes(channel)) throw new Error(`Unknown channel: ${channel}`);
  return mission.packets.map(({ goal }, index) => {
    const from = state.positions[index];
    if (from === goal) return { from, to: from, kind: 'parked' };
    const to = mission.links[from]?.[channel] ?? from;
    if (to === goal) return { from, to, kind: 'delivered' };
    return { from, to, kind: from === to ? 'holds' : 'moves' };
  });
}

export function broadcast(mission, state, channel) {
  if (missionStatus(mission, state) !== 'active') return state;
  const plan = forecast(mission, state, channel);
  return { beat: state.beat + 1, positions: plan.map(({ to }) => to) };
}

export function signalRating(mission, beat) {
  if (beat <= mission.par) return 3;
  return beat === mission.par + 1 ? 2 : 1;
}

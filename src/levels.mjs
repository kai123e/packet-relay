export const missions = [
  {
    name: 'Two to Tango',
    description: 'Bring Pip to Peak and Dot to Bay. Both packets listen to each broadcast.',
    limit: 5,
    par: 4,
    stations: {
      w: ['Post', 14, 29], j: ['Ridge', 51, 27], p: ['Peak', 83, 25],
      h: ['Hollow', 36, 51], s: ['Port', 13, 71], d: ['Drift', 35, 83],
      n: ['Jetty', 60, 67], b: ['Bay', 85, 71],
    },
    links: {
      w: { amber: 'j', cyan: 'h' }, j: { amber: 'p', cyan: 'h' },
      h: { amber: 'j' }, s: { amber: 'd', cyan: 'n' },
      d: { cyan: 'n' }, n: { cyan: 'b' },
    },
    packets: [
      { name: 'Pip', start: 'w', goal: 'p' },
      { name: 'Dot', start: 's', goal: 'b' },
    ],
  },
  {
    name: 'Counterflow',
    description: 'Three packets are crossing in different directions. Find a rhythm that serves all three.',
    limit: 7,
    par: 5,
    stations: {
      w: ['West', 13, 51], a: ['Array', 34, 22], o: ['Outpost', 34, 78],
      b: ['Bridge', 53, 49], n: ['Needle', 68, 24], s: ['Shore', 68, 77],
      e: ['East', 87, 50],
    },
    links: {
      w: { amber: 'a', cyan: 'o' }, a: { amber: 'n', cyan: 'b' },
      o: { amber: 'b', cyan: 'w' }, b: { amber: 'e', cyan: 'n' },
      n: { amber: 's', cyan: 'e' }, s: { amber: 'o', cyan: 'b' },
      e: { amber: 's', cyan: 'b' },
    },
    packets: [
      { name: 'Pip', start: 'w', goal: 's' },
      { name: 'Dot', start: 'e', goal: 'o' },
      { name: 'Dash', start: 's', goal: 'w' },
    ],
  },
  {
    name: 'Parallax',
    description: 'Shortcuts fold back into the loop. Think one broadcast past the preview.',
    limit: 9,
    par: 7,
    stations: {
      w: ['West', 13, 53], n: ['Spur', 30, 24], t: ['Tarn', 66, 19],
      e: ['Yard', 87, 49], s: ['South', 68, 79], u: ['Gully', 29, 81],
      c: ['Core', 53, 48], v: ['Vault', 49, 69],
    },
    links: {
      w: { amber: 'n', cyan: 'u' }, n: { amber: 'u', cyan: 'c' },
      t: { amber: 'e', cyan: 'n' }, e: { amber: 's', cyan: 'c' },
      s: { amber: 'u', cyan: 'e' }, u: { amber: 'w', cyan: 'v' },
      c: { amber: 's', cyan: 't' }, v: { amber: 'c', cyan: 'u' },
    },
    packets: [
      { name: 'Pip', start: 'w', goal: 'e' },
      { name: 'Dot', start: 'e', goal: 'u' },
      { name: 'Dash', start: 'u', goal: 't' },
    ],
  },
  {
    name: 'Crosstalk',
    description: 'Two arrivals in one beat jam Mixer. Those packets hold and the beat still counts.',
    limit: 9,
    par: 7,
    interference: 'c',
    stations: {
      w: ['Spillway', 13, 56], n: ['Needle', 28, 24], t: ['Heights', 68, 20],
      e: ['Haven', 86, 51], s: ['Lowbank', 69, 80], u: ['Quay', 31, 81],
      c: ['Mixer', 55, 45], v: ['Gate', 48, 69],
    },
    links: {
      w: { amber: 'n', cyan: 'u' }, n: { amber: 'u', cyan: 'c' },
      t: { amber: 'v', cyan: 'n' }, e: { amber: 's', cyan: 'c' },
      s: { amber: 'u', cyan: 'n' }, u: { amber: 'w', cyan: 'v' },
      c: { amber: 's', cyan: 't' }, v: { amber: 'c', cyan: 'e' },
    },
    packets: [
      { name: 'Pip', start: 'n', goal: 'w' },
      { name: 'Dot', start: 'e', goal: 't' },
      { name: 'Dash', start: 'u', goal: 'e' },
    ],
  },
];

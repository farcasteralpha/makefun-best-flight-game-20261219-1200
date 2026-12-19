// Lentera Langit — shared tuning: canvas, palette and the three courier routes.

export const VIEW = { width: 1280, height: 800, horizon: 348 };

export const PALETTE = {
  ink: '#241239',
  parchment: '#fff3d6',
  lantern: '#ffb84d',
  lanternHot: '#ffe29a',
  teal: '#1d7a7a',
  seaDeep: '#173f63',
  seaShallow: '#2e7d8c',
  leaf: '#2f7d4f',
  leafDark: '#1d5c3a',
  sand: '#f2d492',
  coral: '#ff7a59',
  violet: '#4b2a72',
};

export const ROUTES = [
  {
    id: 1,
    name: 'Rute Lentera',
    subtitle: 'First light over the home islands',
    rings: 5, drops: 2, storms: 2, birds: 3,
    time: 150, wind: 0.25, ringRadius: 46,
    sky: ['#2b1a5e', '#7a3b7d', '#e2695c', '#ffb84d'],
    brief: 'Thread five lantern rings and drop two parcels on the glowing docks.',
  },
  {
    id: 2,
    name: 'Rute Badai',
    subtitle: 'Squall line over the strait',
    rings: 7, drops: 3, storms: 6, birds: 5,
    time: 165, wind: 0.8, ringRadius: 40,
    sky: ['#1c1440', '#4b2a72', '#9c4a6e', '#f28c5a'],
    brief: 'Storm cells shove the little plane sideways. Fuel is tight — boost with care.',
  },
  {
    id: 3,
    name: 'Rute Gunung Api',
    subtitle: 'Night run past the volcano',
    rings: 9, drops: 3, storms: 4, birds: 7,
    time: 180, wind: 0.55, ringRadius: 34,
    sky: ['#0d0a2e', '#33205e', '#7a3b6e', '#e2695c'],
    brief: 'Narrow rings, kite-birds in the dark, and one last landing strip of lanterns.',
  },
];

export const PLANE = {
  minSpeed: 38, cruiseSpeed: 92, maxSpeed: 168,
  stallSpeed: 46, climbRate: 46, turnRate: 0.9,
  fuelBurn: 0.55, boostBurn: 1.9,
};

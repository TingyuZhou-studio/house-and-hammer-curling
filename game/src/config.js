// House & Hammer — shared constants for the sheet, the stones and the match.
// The sheet is drawn top-down and horizontal: hack on the left, house on the
// right. All distances are in canvas pixels; one pixel is roughly 4.4 cm of
// real ice, so the house rings keep their true proportions.

export const W = 1280;
export const H = 720;

// Sheet geometry.
export const SHEET = {
  left: 56,            // back line of the delivering end
  right: 1224,         // back line behind the house
  top: 118,            // side line
  bottom: 602,
  hackX: 150,          // where a stone is released from
  teeX: 1052,          // centre of the house
  centreY: 360,
  hogX: 852,           // far hog line: a stone must fully cross it to stay
  backX: 1196,         // back line: a stone fully past it is removed
};

// House rings, outermost first: 12-foot, 8-foot, 4-foot, button.
export const RINGS = [
  { r: 172, fill: '#2e6db4', name: '12-foot' },
  { r: 114, fill: '#eef4f8', name: '8-foot' },
  { r: 57, fill: '#c63a3a', name: '4-foot' },
  { r: 20, fill: '#eef4f8', name: 'button' },
];

export const STONE_R = 17;

// Match shape: a short club game that fits in one sitting.
export const ENDS = 4;
export const STONES_PER_END = 6;   // per team

export const TEAMS = [
  { id: 0, name: 'You', short: 'YOU', colour: '#d23b3b', dark: '#8e2222', light: '#f08a7a' },
  { id: 1, name: 'The Skip', short: 'SKIP', colour: '#e8b93c', dark: '#9a7414', light: '#ffe08a' },
];

// Stone physics, tuned so a draw to the button and a firm take-out both sit
// comfortably inside the power range.
export const PHYS = {
  friction: 34,        // px/s^2 of deceleration on clean ice
  sweptFriction: 19,   // while the brush is working ahead of the stone
  curl: 1.15,          // lateral acceleration at full turn, px/s^2
  sweptCurl: 0.55,     // sweeping straightens the line
  restitution: 0.92,   // stone-on-stone energy kept
  stopSpeed: 4,        // below this a stone is at rest
  maxPower: 460,       // release speed at full weight, px/s
  minPower: 110,
};

export const COLOURS = {
  ice: '#dcebf4',
  iceDeep: '#c3dcee',
  line: '#7fa8c4',
  ink: '#12283c',
  panel: 'rgba(10, 26, 40, 0.88)',
  panelEdge: 'rgba(150, 200, 235, 0.35)',
  gold: '#e8b93c',
  paper: '#f4ead2',
};

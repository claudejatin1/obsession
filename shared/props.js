// Physical footprint of every prop (metres). `h` is used for sight lines and crouch cover.
// solid:false props are decoration that nobody can bump into.
const P = (w, d, h, solid = true) => ({ w, d, h, solid });
export const PROPS = {
  seat: P(0.6, 0.62, 1.0, false), seatBroken: P(0.6, 0.62, 0.7, false), chair: P(0.5, 0.5, 0.95), stool: P(0.4, 0.4, 0.75),
  armchair: P(0.9, 0.9, 1.0), sofa: P(2.0, 0.9, 0.9), table: P(1.4, 0.8, 0.76), roundTable: P(1.0, 1.0, 0.76), desk: P(1.6, 0.8, 0.78),
  counter: P(2.0, 0.7, 1.08), popcorn: P(0.8, 0.7, 1.75), register: P(0.45, 0.45, 0.4, false), glassCase: P(1.6, 0.7, 1.25),
  shelf: P(1.2, 0.45, 2.1), filmShelf: P(2.0, 0.7, 3.2), cabinet: P(0.6, 0.65, 1.4), locker: P(0.75, 0.6, 2.0), crate: P(0.8, 0.8, 0.8),
  boxes: P(0.9, 0.8, 1.1), barrel: P(0.6, 0.6, 0.9), boiler: P(1.8, 1.8, 2.6), generator: P(1.8, 1.0, 1.3), panel: P(1.2, 0.25, 1.9),
  projector: P(0.8, 1.6, 1.7), smallProjector: P(0.45, 0.6, 1.4), editBench: P(2.0, 0.8, 1.3), reels: P(0.6, 0.5, 0.3, false),
  sink: P(0.6, 0.5, 0.9), toilet: P(0.45, 0.7, 0.8), stall: P(0.06, 1.4, 2.0), mirror: P(1.8, 0.06, 1.9, false),
  poster: P(0.9, 0.05, 2.1, false), painting: P(0.8, 0.05, 1.9, false), curtain: P(1.0, 0.2, 3, false), ropePost: P(0.3, 0.3, 1.0),
  papers: P(0.8, 0.8, 0.02, false), debris: P(1.0, 1.0, 0.15, false), glass: P(0.9, 0.9, 0.03, false), blood: P(1.2, 1.2, 0.02, false),
  puddle: P(1.4, 1.4, 0.02, false), trash: P(0.45, 0.45, 0.75), plant: P(0.5, 0.5, 1.3), pipes: P(2.0, 0.2, 2.8, false), duct: P(2, 0.5, 2.8, false),
  chandelier: P(1.6, 1.6, 0, false), bed: P(1.6, 2.1, 0.7), wardrobe: P(1.3, 0.65, 2.1), bookcase: P(1.2, 0.4, 2.2), piano: P(1.5, 0.7, 1.3),
  clock: P(0.55, 0.4, 2.1), tv: P(0.7, 0.55, 1.15), radio: P(0.4, 0.25, 0.3, false), payphone: P(0.9, 0.9, 2.2), mannequin: P(0.45, 0.45, 1.8),
  streetlamp: P(0.3, 0.3, 4.6), car: P(1.9, 4.3, 1.5), bench: P(1.7, 0.6, 0.85), bin: P(0.6, 0.6, 1.0), hydrant: P(0.35, 0.35, 0.8),
  booth: P(1.6, 0.9, 1.35), jukebox: P(0.9, 0.7, 1.6), tapeRack: P(1.6, 0.5, 1.7), cell: P(2.4, 0.1, 2.6), press: P(2.0, 1.3, 1.5),
  tree: P(0.6, 0.6, 6), pine: P(0.6, 0.6, 7), bush: P(1.2, 1.2, 0.9, false), rock: P(1.3, 1.1, 0.8), tent: P(2.4, 2.6, 1.7), log: P(1.8, 0.5, 0.5),
  campfire: P(1.2, 1.2, 0.4), fence: P(2.0, 0.12, 1.2), sign: P(1.2, 0.12, 1.9), dock: P(2, 1, 0.1, false),
  crookedHouse: P(3.0, 2.4, 5), gallows: P(1.2, 0.4, 3.2), lantern: P(0.35, 0.35, 1.7), painted: P(2.0, 0.1, 2.6),
  floatSeat: P(0.6, 0.62, 0, false), ceilSeat: P(0.6, 0.62, 0, false), monolith: P(1.2, 0.5, 4), filmStrand: P(0.4, 0.4, 0, false), eye: P(1.2, 0.3, 0, false),
  barre: P(3.0, 0.3, 1.1), pillar: P(0.7, 0.7, 5), sewing: P(1.1, 0.6, 1.2), stairsRail: P(1, 0.1, 1, false), marquee: P(9, 1.6, 0, false), kiosk: P(1.6, 1.4, 2.6),
  acUnit: P(1.6, 1.2, 1.2), tank: P(2.2, 2.2, 3.4), vent: P(0.6, 0.6, 1.0), photo: P(0.35, 0.04, 1.7, false), rug: P(2.4, 1.6, 0.02, false), lamp: P(0.35, 0.35, 1.5, false),
  bodybag: P(0.7, 1.9, 0.35), screenSmall: P(5.4, 0.2, 3.2), bigScreen: P(18, 0.2, 7), whitesheet: P(0.6, 0.6, 1.2, false), micPanel: P(1.8, 0.8, 1.2),
};

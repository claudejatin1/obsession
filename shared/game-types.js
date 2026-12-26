/**
 * Shared vocabulary. This file has no logic, only names and item data.
 *
 * @typedef {{id:string,type:string,x:number,y:number,z:number,prompt?:string,when?:string}} LevelObject
 * @typedef {{kind:string,n:number}} Slot
 */
export const MODES = { SOLO: 'solo', COOP: 'coop', LAST_AUDIENCE: 'last-audience' };
export const ROLES = { SURVIVOR: 'survivor', ENTITY: 'entity' };

export const STATES = {
  DORMANT: 'dormant', OBSERVING: 'observing', STALKING: 'stalking', INVESTIGATING: 'investigating',
  HUNTING: 'hunting', CHASING: 'chasing', ATTACKING: 'attacking', RETREATING: 'retreating', DISAPPEARING: 'disappearing',
};

// team: carried by the whole group. Otherwise the item takes a slot in one player's inventory.
export const ITEMS = {
  ticket:       { name: 'Cinema Ticket', team: true, desc: 'SCREENING 001. ADMIT ONE. SHOWTIME: 12:00 AM. The paper is warm.' },
  flashlight:   { name: 'Usher\'s Flashlight', team: true, desc: 'Heavy, chrome, engraved "E.V." on the base.' },
  battery:      { name: 'Battery', stack: 3, use: true, desc: 'Restores half of the flashlight charge.' },
  medkit:       { name: 'First Aid Tin', stack: 2, use: true, desc: 'Gauze, iodine and a stale mint. Restores 50 health.' },
  tonic:        { name: 'Nerve Tonic', stack: 2, use: true, desc: 'Sold at the concession stand in 1962. Steadies the mind.' },
  flash:        { name: 'Magnesium Flash', stack: 3, use: true, desc: 'A photographer\'s flashbulb. Anything watching you will regret it.' },
  fuse:         { name: 'Ceramic Fuse', team: true, desc: 'Fits the main panel in the electrical room.' },
  officekey:    { name: 'Office Key', team: true, desc: 'Tagged MANAGER. Someone scratched out the name.' },
  boothkey:     { name: 'Projection Booth Key', team: true, desc: 'Brass. Worn smooth by the same thumb, night after night.' },
  frame:        { name: 'Missing Frame', team: true, desc: 'One frame cut from a 35mm print. Hold it to the light and it has already changed.' },
  archivekey:   { name: 'Archive Key', team: true, desc: 'You carried it out of a film made in 1922. It is still cold.' },
  recording:    { name: 'Audience Recording', team: true, desc: 'A reel of quarter-inch tape labelled with a seat number.' },
  strip:        { name: 'Crimson Negative', team: true, desc: 'A strip of camera negative. The dancer in it is looking at you.' },
  evidence:     { name: 'Case Evidence', team: true, desc: 'Part of the Blackwood disappearance file.' },
  housekey:     { name: 'Voss House Key', team: true, desc: 'Evidence bag 13. It was never collected.' },
  carpart:      { name: 'Station Wagon Part', team: true, desc: 'The script says the car will not start until the last reel.' },
  diary:        { name: 'Voss\'s Diary', team: true, desc: 'The last page is written in your handwriting.' },
  finalreel:    { name: 'The Final Cut', team: true, desc: 'You edited it. You already know how it ends.' },
  tornticket:   { name: 'Torn Ticket', desc: 'SEAT 13-M. RESERVED. You did not pick this up.', ghost: true },
};

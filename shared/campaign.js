// The campaign. Each step is finished when `done` is true. Steps drive objectives, checkpoints and XP.
const F = (k) => (s) => !!s.flags[k];
const T = (k, n = 1) => (s) => (s.team[k] ?? 0) >= n;
const count = (s, k, n) => ` (${Math.min(n, s.team[k] ?? 0)}/${n})`;

export const CHAPTERS = [
  { id: 0, name: 'The Invitation', tag: 'Prologue', level: 'cinema', point: 'start', quote: 'SCREENING 001. ADMIT ONE.', steps: [
    { id: 'ticket', text: 'Collect your ticket from the red kiosk, left of the front doors', done: (s) => (s.team.ticket ?? 0) > 0, at: ['cinema', 'ticket'] },
    { id: 'inside', text: 'Enter the Eclipse', done: F('inside'), at: ['cinema', 'frontDoors'] } ] },
  { id: 1, name: 'After Hours', tag: 'Chapter One', level: 'cinema', point: 'lobby', quote: 'Patrons are reminded that the building is empty.', steps: [
    { id: 'light', text: 'Find a light. Try the ticket booth', done: T('flashlight'), at: ['cinema', 'flashlight'] },
    { id: 'fuses', text: (s) => 'Search the ground floor for ceramic fuses' + count(s, 'fuse', 3), done: (s) => s.flags.power || (s.team.fuse ?? 0) >= 3 },
    { id: 'power', text: 'Restore power in the electrical room, past the west corridor', done: F('power'), at: ['cinema', 'fusebox'] },
    { id: 'office', text: 'Find the key to the manager\'s office', done: (s) => (s.team.officekey ?? 0) > 0 || (s.team.boothkey ?? 0) > 0 },
    { id: 'booth', text: 'Take the projection booth key from the office', done: T('boothkey'), at: ['cinema', 'boothkey'] },
    { id: 'frames', text: (s) => 'Find the frames missing from the print' + count(s, 'frame', 3), done: (s) => s.flags.spliced || (s.team.frame ?? 0) >= 3 },
    { id: 'splice', text: 'Restore the film at the splicing bench in the projection booth', done: F('spliced'), at: ['cinema', 'splice'] },
    { id: 'project', text: 'Start the projector', done: F('projecting'), at: ['cinema', 'mainProj'] } ] },
  { id: 2, name: 'The Audience', tag: 'Chapter Two', level: 'cinema', point: 'booth', quote: 'Please be considerate of those seated around you.', steps: [
    { id: 'theatre', text: 'Go down to the main theatre', done: F('audience'), at: ['cinema', 'theatreR'] },
    { id: 'living', text: (s) => `Find the living among the audience (${s.livingFound()}/3)`, done: (s) => s.livingFound() >= 3 },
    { id: 'screen', text: 'Step into the screen', done: (s) => s.flags.lanternIn, at: ['cinema', 'screenPortal'] },
    { id: 'lanterns', text: (s) => `Light the three lanterns (${s.leverCount('lanterns')}/3)`, done: F('lanternsLit') },
    { id: 'gravekey', text: 'Take the key from the gravestone in the square', done: T('archivekey'), at: ['lantern', 'archivekey'] },
    { id: 'leave', text: 'Leave the picture the way you came in', done: (s) => s.levelId === 'cinema' && T('archivekey')(s), at: ['lantern', 'filmExit'] } ] },
  { id: 3, name: 'The Film Archive', tag: 'Chapter Three', level: 'cinema', point: 'theatre', quote: 'A cut is a small death.', steps: [
    { id: 'archive', text: 'Unlock the archive in the basement', done: (s) => s.flags.archiveIn, at: ['cinema', 'archiveDoor'] },
    { id: 'tapes', text: (s) => 'Find the audience recordings' + count(s, 'recording', 3), done: (s) => s.flags.secretOpen || (s.team.recording ?? 0) >= 3 },
    { id: 'listen', text: 'Play the recordings in the Listening Room', done: F('secretOpen'), at: ['archive', 'soundtrack'] },
    { id: 'chamber', text: 'Follow the passage. Throw both breakers in the projection chamber', done: F('chamberOn'), at: ['archive', 'leverL'] },
    { id: 'crimson', text: 'Step into the second film', done: F('crimsonIn'), at: ['archive', 'crimsonPortal'] },
    { id: 'strips', text: (s) => 'Recover the crimson negatives' + count(s, 'strip', 3), done: (s) => s.flags.crimsonDone || (s.team.strip ?? 0) >= 3 },
    { id: 'bow', text: 'Take your bow on the little stage', done: F('crimsonDone'), at: ['crimson', 'filmExit'] },
    { id: 'lift', text: 'Take the service lift to the street', done: (s) => s.levelId === 'streets', at: ['archive', 'liftUp'] } ] },
  { id: 4, name: 'The Director', tag: 'Chapter Four', level: 'streets', point: 'start', quote: 'Voss, E. Member number 0013.', steps: [
    { id: 'evidence', text: (s) => 'Search Blackwood for evidence about Voss' + count(s, 'evidence', 3), done: (s) => s.flags.lockerOpen || (s.team.evidence ?? 0) >= 3 },
    { id: 'locker', text: 'Open the evidence locker at the police station', done: F('lockerOpen'), at: ['streets', 'evidenceLocker'] },
    { id: 'road', text: 'Follow Voss Road north to the house', done: (s) => s.levelId === 'house' || s.flags.campDone, at: ['streets', 'housePath'] },
    { id: 'study', text: 'Find the study combination among the photographs', done: F('studyOpen'), at: ['house', 'studyLock'] },
    { id: 'books', text: 'Search the study', done: F('cellarOpen'), at: ['house', 'bookLever'] },
    { id: 'tape', text: 'Find what Voss was watching', done: (s) => s.flags.campIn, at: ['house', 'campPortal'] },
    { id: 'parts', text: (s) => 'Survive Camp Hollow. Find the car parts' + count(s, 'carpart', 3), done: (s) => s.flags.campDone || (s.team.carpart ?? 0) >= 3 },
    { id: 'wagon', text: 'Start the station wagon', done: F('campDone'), at: ['camp', 'wagon'] },
    { id: 'static', text: 'Reach back into the static', done: (s) => s.levelId === 'cinema', at: ['house', 'backPortal'] } ] },
  { id: 5, name: 'Frame 13', tag: 'Chapter Five', level: 'cinema', point: 'lobby', quote: 'You are standing exactly where you are standing now.', steps: [
    { id: 'frame13', text: 'Look at what has been left for you in the lobby', done: F('filmFetched'), at: ['cinema', 'film13'] },
    { id: 'align', text: 'Align the three projectors: the booth, Screen Two and Screen Three', done: F('aligned'), at: ['cinema', 'align_main'] },
    { id: 'seat', text: 'Find your reserved seat in the main theatre', done: F('sat') },
    { id: 'behind', text: 'Go behind the screen by the stage door', done: (s) => s.levelId === 'negative', at: ['cinema', 'negPortal'] } ] },
  { id: 6, name: 'The Negative', tag: 'Chapter Six', level: 'negative', point: 'start', quote: '.TIXE ON SI EREHT', steps: [
    { id: 'loop', text: 'Reach the end of the corridor', done: (s) => s.flags.loopBroken || s.flags.anchorsDown },
    { id: 'anchors', text: (s) => `Stop the three projectors (${s.leverCount('anchor')}/3)`, done: F('anchorsDown') },
    { id: 'out', text: 'Step out through the screen', done: (s) => s.levelId === 'cinema', at: ['negative', 'finalPortal'] } ] },
  { id: 7, name: 'Final Screening', tag: 'Chapter Seven', level: 'cinema', point: 'booth', quote: 'YOUR SEAT IS ALREADY RESERVED.', steps: [
    { id: 'cut', text: 'Edit the final reel at the bench', done: F('cut'), at: ['cinema', 'finalcut'] },
    { id: 'relight', text: 'It has cut the power. Force the main breaker in the electrical room', done: F('relit'), at: ['cinema', 'breaker'] },
    { id: 'run', text: 'Get back to the booth and run the final reel', done: F('ended'), at: ['cinema', 'finalrun'] } ] },
];

// What must already be true when a chapter is started directly from chapter select.
export function seedChapter(n) {
  const flags = {}, team = {};
  if (n >= 1) { flags.inside = true; team.ticket = 1; }
  if (n >= 2) { Object.assign(flags, { power: true, spliced: true, projecting: true }); Object.assign(team, { flashlight: 1, officekey: 1, boothkey: 1 }); }
  if (n >= 3) { Object.assign(flags, { audience: true, screenOpen: true, lanternIn: true, lanternsLit: true, fig_fig0: true, fig_fig1: true, fig_fig2: true }); team.archivekey = 1; }
  if (n >= 4) Object.assign(flags, { archiveIn: true, secretOpen: true, chamberOn: true, crimsonIn: true, crimsonDone: true });
  if (n >= 5) { Object.assign(flags, { lockerOpen: true, houseIn: true, studyOpen: true, cellarOpen: true, campIn: true, campDone: true }); Object.assign(team, { evidence: 3, housekey: 1, diary: 1 }); }
  if (n >= 6) Object.assign(flags, { filmFetched: true, aligned: true, sat: true });
  if (n >= 7) Object.assign(flags, { loopBroken: true, anchorsDown: true });
  return { flags, team };
}

export const ACHIEVEMENTS = {
  ch0: ['Admit One', 'Enter the Eclipse.'], ch1: ['Showtime', 'Start the projector.'], ch2: ['Silent Partner', 'Escape Das letzte Licht.'], ch3: ['Seeing Red', 'Escape Crimson Sleep.'], ch4: ['Final Reel Survivor', 'Escape Camp Hollow.'],
  ch5: ['Reserved Seating', 'Find your seat.'], ch6: ['Overexposed', 'Stop the machine in the Negative.'], reels: ['Completist', 'Find all nine reels.'], firstdeath: ['Continuity Error', 'Die once.'], echo: ['Previously On', 'Witness the recreation of your own death.'],
  answered: ['Wrong Number', 'Answer the telephone.'], lookback: ['Never Look Back', 'Look back.'], reviver: ['Take Two', 'Revive a teammate.'], flash: ['Hold for the Camera', 'Stun an entity with a flash.'], perfect: ['Good Eye', 'Find the living without a single mistake.'],
  end_seat: ['No One Leaves', 'Ending I.'], end_burn: ['Nitrate', 'Ending II.'], end_director: ['Director\'s Cut', 'Ending III.'], end_houselights: ['House Lights', 'The true ending.'],
};

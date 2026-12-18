// What the shared test tools need to know about this site. The tools are wwwad-core's (test/tools: prod, fail, shot) and
// wwwad-walk's (test/tools: prod, live, presence, portal); each says at its top what it reads from here.
module.exports = {
  name: 'amagasa',                                          // the page is served to the tests at https://amagasa.test/
  called: 'the street',                                     // in the wording of checks
  flag: '__SCENE_TEST__',                                   // the global the page reads its test settings from
  quick: { q: { reflection: 256 } },                        // light enough to run a live frame loop under software rendering

  // Two browsers at once: two spots on open floor, and what the third entry of the Places menu is.
  presence: { front: [0.6, 50], behind: [1.0, 54.5], third: ['the market', [-14.6, 1.2]], phoneDensity: 2, cfg: { q: { reflection: 256 } } },

  // Where a visitor with no link starts, and one place by the name a link would use.
  spots: { start: [0.6, 58], named: ['crossing', [0.4, 10.5]] },

  // Each portal: where to stand to walk into it, what the page says, the place its link asks the other site for, and the
  // place here (and where that is) that the other site's portal asks for. The gate to the palace is on the catwalk, not on
  // the ground, so its start names a Place.
  portals: [
    { to: 'the palace', key: 'palazzo', start: { place: 'Catwalk', yaw: 180, pitch: 0 }, sign: 'To the Palazzo', asks: 'amagasa-door', back: 'palazzo-gate', at: [-3.6, 67.2], y: 4.4 },
    { to: 'the moor', key: 'hainmoor', start: { walk: [25.5, -38.7], yaw: 270 }, sign: 'To Hainmoor', asks: 'amagasa-gate', back: 'hainmoor-gate', at: [27.6, -38.7], y: 0 },
    { to: 'Nerathis', key: 'nerathis', start: { walk: [12.6, 14.5], yaw: 270 }, sign: 'To Nerathis', asks: 'amagasa-door', back: 'nerathis-gate', at: [14.6, 14.5], y: 0 },
    { to: 'Tallowwick', key: 'tallowwick', start: { walk: [-16, 2.4], yaw: 180 }, sign: 'To Tallowwick', asks: 'amagasa-door', back: 'tallowwick-gate', at: [-16, 4.0], y: 0 },
    { to: 'the Interstice', key: 'interstice', start: { walk: [0, 95.9], yaw: 180 }, sign: 'To the Interstice', asks: 'amagasa-door', back: 'interstice-gate', at: [0, 97.5], y: 0 },
  ],
};

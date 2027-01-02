// ===========================================================================
// Tours: a few views of one thing, for the owner to look at.
//
// When something has been built or changed, the owner is sent a link, and
// the link opens the page at a view of it with two arrows to step through
// the others. It is how they look at work on a phone without having to walk
// to it, and how the two of you come back to the same view after each
// change. CLAUDE.md, "Showing the owner", says when to make one and what
// goes in it. This file is the site template's src/70-tour.js, with the
// street's own stops.
//
//   ?tour=street               the first stop of the tour called street
//   ?tour=street.counter       that tour, at its stop called counter
//
// A tour is walked alone: the page makes no connection for presence, chat or
// voice, so nobody is met and no one need sign in (it still fetches its
// pictures). Walking and looking work as ever, and the arrows bring the view
// back. A tour is not a place: it is not in the Places menu, not in
// place.json, and no other site can ask for it. Whatever else the address
// holds is kept as the stops change (?tour=street.counter&paint=off, say,
// for a switch you have made to compare two ways of doing something). The
// same stops serve the pictures the tests take: a shot may name one
// ({ "tour": "street.counter" } in a spec for the shot tool).
//
// To add a tour, add a list. To add a stop, add a row:
//   [name, what the bar says, x, z, heading, how far up they look, more]
// The numbers are as for PLACES in 90-player.js (walk there with #position=on
// after the address to read them off). Keep the words short: about twenty
// letters fit a phone, and longer ones are cut off with dots. `more` may be
// left out. It can hold:
//   tall: [x, z, heading, up, zoom]   where to stand on a screen taller than it is wide, when the first framing loses the point there.
//                                Its zoom is its own: left out it is 1, whatever the stop's `zoom` is
//   zoom: times                  how much nearer the view is brought, for a thing no one can walk close enough to; less than 1 takes it
//                                further off, which can fit a wide thing on an upright screen. An ordinary stop is 1. The zoom stays while
//                                the visitor walks and looks about from the stop, and goes at the next stop
//   t: seconds                   the page's clock is put to this on arriving, and again when the bar's words are pressed: for something
//                                that moves, a second or two before the moment worth seeing, so that it need not be waited for
//   under: y                     the floor at or below this height, where one floor is over another
//
// For your own pictures of a stop (`npm run shot`), a shot names it: {"out":"shots/try.jpg","tour":"street.counter"}. With
// "address":"?tour=street" beside "shots" in the spec the page is opened at that address, as a link opens it, so the tour is
// open and the bar is in the picture. There is no test setting that opens a tour, and there should be none: one that stood in
// for the address would pass when the address itself was broken. Any shot may give "t", a time for the page's clock, and
// "zoom". A shot of a stop that has a time may give "after", seconds later than it: the start, the middle and the end of
// something are then three shots of one stop. The clock jumps there, and the frames between are not played: right for a thing
// worked out from the clock, while a thing that builds up as it goes (a trail, a line being drawn) must be able to make what
// it would have built by then.
//
// test/tour.json and test/tour-phone.json check this file's own tour (npm run test:tour). Change them when you change the
// tours.
// ===========================================================================
const TOURS = {
  street: [
    ['street', 'On arriving', 0.6, 58, 0, 5],
    ['counter', 'The noodle counter', -1.6, -17.4, 82, 3],
    ['screen', 'The big screen', 0, 85.5, 180, 15],
    ['interstice', 'The Interstice gate', 0, 89, 180, 2],
    ['moor', 'The moor gate', 22, -38.7, 270, 4],
    ['palace', 'The palace gate', -3.6, 63.5, 180, 0],
  ],
  // A trial, 2 January 2027: the views the street's art direction was written down from (docs/BRIEF.md), for Giles to look at
  // while it is talked over. To be kept or taken out when that is settled.
  look: [
    ['street', 'The street', 0.6, 58, 0, 5],
    ['up', 'Looking up', 0.6, 40, 0, 38],
    ['crossing', 'Under the viaduct', 0.4, 10.5, 0, 8],
    ['avenue', 'Along the avenue', 0.4, 4, 90, 10],
    ['market', 'The market', -14.6, 1.2, 80, 4],
    ['counter', 'The noodle counter', -1.6, -17.4, 82, 3],
    ['arcade', 'The arcade', 6.4, 11.2, 262, 0],
    ['shrine', 'The shrine alley', -19.5, 31.9, 90, 3],
    ['drinking', 'The drinking alley', 6.2, -38.7, 270, 4],
    ['catwalk', 'From the catwalk', -3.6, 62.5, 325, -9],
    ['screen', 'The big screen', 0, 85.5, 180, 15],
    // The ticker saying each announcement in Japanese and then in English (a trial of the same day; 10-paint.js).
    ['ticker', 'Ticker: 日本語, English', 0, 85.5, 180, 10, { zoom: 2.2, t: 0, tall: [0, 85.5, 180, 12, 1.3] }],
    ['ticker2', 'Ticker: overhead', 0.4, 10.5, 0, 24, { t: 0 }],
  ],
};

// Which tour was asked for, by the page's address: the tour's name, then a stop's if one is named. A stop's name need only be
// its own within its tour, since the address always says both. What the address says is only ever looked up in the lists
// above: a name that is not there opens the page as usual.
const tour = (() => {
  const asked = String(new URLSearchParams(location.search).get('tour') || '');
  const [name, stop] = asked.split('.'), stops = Object.hasOwn(TOURS, name) ? TOURS[name] : null;
  return stops ? { name, stops, at: Math.max(0, stops.findIndex((row) => row[0] === stop)) } : null;
})();

// A stop as a view: where to stand, which way to look, how near the view is brought, and the clock's time if it sets one.
// The shot tool's shots are the same shape, which is how one row serves a picture and a tour.
function tourView(row) {
  const more = row[6] || {}, tall = more.tall && camera.aspect < 1, v = tall ? more.tall : row.slice(2, 6);
  return { walk: [v[0], v[1]], yaw: v[2], pitch: v[3] || 0, under: more.under, t: more.t, zoom: (tall ? more.tall[4] : more.zoom) || 1 };
}
// The view of a stop named as an address names it ('street.counter'), or null. For the test hooks in 90-player.js. If that
// tour is the one open, the tour goes to the stop as it does for a visitor, so that the bar in the picture, and the address,
// are the stop's own.
function tourShot(asked) {
  const [name, stop] = String(asked).split('.'), stops = Object.hasOwn(TOURS, name) ? TOURS[name] : [], row = stops.find((r) => r[0] === stop) || (stop === undefined ? stops[0] : null);
  if (row && tour && tour.name === name) tourGo(stops.indexOf(row) - tour.at);
  return row ? tourView(row) : null;
}
// Go to the stop `step` on from this one (0 is this one again, from its start), and say so in the bar and in the address, so
// that a link copied now, or a page loaded again, opens here.
function tourGo(step) {
  const n = tour.stops.length; tour.at = (tour.at + step + n) % n;
  const row = tour.stops[tour.at], v = tourView(row);
  placeAt(v.walk[0], v.walk[1], v.yaw, v.pitch, v.under);
  if (v.t !== undefined) clock = v.t;
  camera.zoom = v.zoom; resize(true);                       // resize() and not the camera alone: the rain's drops are sized from the view there
  $('tourName').textContent = row[1]; $('tourCount').textContent = (tour.at + 1) + ' of ' + n;       // the words are this file's own, and are put in as text
  const address = new URL(location.href); address.searchParams.set('tour', tour.name + '.' + row[0]);       // only the tour's part of the address changes
  history.replaceState(null, '', address);
  address.searchParams.delete('tour'); $('tourExit').href = address.pathname + address.search + address.hash;       // the way out: the page as it is now, with no tour
}
// Called once the place is made, if a tour was asked for: show the bar and go to the first stop asked for.
function tourBegin() {
  document.body.classList.add('tour');
  $('tourPrev').onclick = () => tourGo(-1); $('tourNext').onclick = () => tourGo(1); $('tourHere').onclick = () => tourGo(0);
  tourGo(0);
}

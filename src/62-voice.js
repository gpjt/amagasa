// ===========================================================================
// Voice: hearing the people near you, and being heard by them. A FIRST CUT
// (19 December 2026), made to be played with and then done properly: the two
// buttons are ugly on purpose, so that nobody takes them for finished.
//
// The server passes sound between people who are near each other and never
// opens it (wwwad-core's docs/PROTOCOL.md, "Voice"). Everything else is here:
// the microphone, deciding when someone is speaking, packing their voice
// small (Opus), and unpacking and playing everyone else's, each at a volume
// that falls away with distance.
//
// Nothing is sent from the microphone until the visitor presses SEND, and
// the browser asks them as well. LISTEN needs no microphone. Both are off
// when the page loads, every time.
//
// This file knows nothing of the street: it is given the connection, where
// people are, and an element to put its buttons in. It is meant to be lifted
// out for other sites once it has been lived with.
//
//   const voice = streetVoice({
//     client,                               // from wwwadConnect: tells us of voice in 'welcome', and asks for a voice connection
//     bar,                                  // an element for the buttons; shown only where the place has voice and we are a denizen
//     me: () => [x, y, z],                  // where the visitor is
//     where: (id) => [x, y, z] or null,     // where someone else is
//     facing: () => [x, z],                 // optional: the way the visitor is looking, along the ground (any length). With it, a
//                                           // voice comes from the side its speaker is on; without it, from the middle
//   });
//   voice.stats()                           // counts, for a test or for someone looking into a fault
// ===========================================================================

function streetVoice(o) {
  const client = o.client, bar = o.bar;
  const STEP = 0.02;                                       // seconds of sound in one message: an Opus frame of 20 ms
  const FORMAT = 1;                                        // Opus, 48 kHz, one channel, 20 ms a frame: the only format there is so far
  // Playing. Sound is played a little behind its arrival, so that messages which come unevenly still play evenly. Measured on a
  // phone on mobile data (world-wide-wad's VOICE.md): 60 ms behind is too little, 120 covers all but a rare stall. After the
  // sound has run dry it is played further behind for a while, and comes back toward 120 at each new stretch of speech.
  const BEHIND = 0.12, BEHIND_MOST = 0.4, BEHIND_MORE = 0.06, BEHIND_LESS = 0.02;
  const PILE = 0.25;                                       // sound queued more than this far past its place arrived in a pile after a stall, and is thrown away
  const PAUSE_STEPS = 10;                                  // a silence this long (200 ms) or longer starts a new stretch of speech
  const FULL_WITHIN = 1.5;                                 // metres: nearer than this a voice is at full volume; from here it falls away to nothing at the place's radius
  // Which side a voice comes from. Someone straight to the right is at full volume in the right ear and FAR_EAR of it in the
  // left: never all in one ear, which is unpleasant in headphones and silent in one loudspeaker. Someone straight ahead, or
  // straight behind, is the same in both: ahead cannot be told from behind. Nobody is made louder by it, only the far ear
  // quieter. Nearer than SIDE_FROM a voice is in the middle, since two people standing on one spot have no side; by SIDE_BY it
  // is fully to its side. All three are guesses (19 December 2026), to be judged by ear.
  const FAR_EAR = 0.3, SIDE_FROM = 0.4, SIDE_BY = 1.6;
  // Sending. The gate decides whether the visitor is speaking, from how loud each 20 ms is against the room's own noise, which it
  // follows: a phone turns a quiet room up a long way, so no fixed level would do (measured, the same note).
  const GATE_ABOVE = 3.2;                                  // speaking is this many times the room's level (10 dB)
  const GATE_LEAST = 0.004;                                // and never less than this (-48 dB), however quiet the room
  const GATE_HOLD = 25;                                    // messages (half a second) sent on after the last loud one, so the end of a word is not cut
  const GATE_BEFORE = 3;                                   // messages from just before the first loud one that are sent too, so the start is not cut

  let settings = null;                                     // the place's voice settings while we are a denizen where there is voice, else null
  let listening = false, sending = false;                  // what the visitor has asked for with the two buttons
  let socket = null, asked = false, retryTimer = null, retries = 0;
  let ctx = null, out = null, meter = null, ears = null;   // one AudioContext for voice, apart from the street's own sound
  let mic = null;                                          // { stream, source, node, silent, encoder } while the microphone is open
  let said = '';                                           // the last thing worth telling the visitor, in the bar
  const speakers = new Map();                              // id -> what is needed to play one person's voice
  const count = { sent: 0, sentBytes: 0, heldBack: 0, received: 0, played: 0, dry: 0, thrownAway: 0, opened: 0 };

  // --- the buttons ------------------------------------------------------------------------------------------
  const sendBtn = document.createElement('button'), listenBtn = document.createElement('button'), line = document.createElement('span');
  sendBtn.type = listenBtn.type = 'button'; sendBtn.className = 'voice-send'; listenBtn.className = 'voice-listen'; line.className = 'voice-line';
  bar.append(sendBtn, listenBtn, line); bar.hidden = true;
  function show() {
    bar.hidden = !settings;
    sendBtn.textContent = 'SEND MIC VOICE CHAT: ' + (sending ? 'ON' : 'OFF'); sendBtn.setAttribute('aria-pressed', String(sending));
    listenBtn.textContent = 'LISTEN TO VOICE CHAT: ' + (listening ? 'ON' : 'OFF'); listenBtn.setAttribute('aria-pressed', String(listening));
    line.textContent = said;                                // textContent: some of this comes from the browser's own error messages
  }
  function say(text) { said = String(text).toUpperCase(); show(); }

  // --- the voice connection ---------------------------------------------------------------------------------
  // It is wanted while either button is on. The server gives an address to open, good once: when the connection drops we ask again.
  const wanted = () => !!settings && (listening || sending);
  function connect() {
    clearTimeout(retryTimer);
    if (!wanted() || socket || asked) return;
    asked = client.askForVoice();                          // the answer comes as a 'voice' event
    if (asked) retryTimer = setTimeout(() => { asked = false; connect(); }, 5000);       // no answer: ask again
  }
  function opened(url) {
    asked = false; clearTimeout(retryTimer);
    if (!wanted() || socket) return;
    let s; try { s = new WebSocket(url); } catch (err) { later(); return; }
    s.binaryType = 'arraybuffer'; socket = s;
    s.onopen = () => { if (s === socket) { retries = 0; count.opened++; say(''); } };
    s.onmessage = (event) => { if (s === socket && event.data instanceof ArrayBuffer) arrived(event.data); };
    s.onclose = () => { if (s === socket) { socket = null; later(); } };
    s.onerror = () => {};                                  // a close always follows
  }
  function later() {                                       // try again, a little later each time, for as long as it is wanted
    clearTimeout(retryTimer);
    if (!wanted()) return;
    retries++;
    retryTimer = setTimeout(connect, Math.min(30000, 1000 * Math.pow(2, Math.min(retries, 5))) * (0.75 + Math.random() * 0.5));
  }
  function disconnect() {
    clearTimeout(retryTimer); asked = false;
    const s = socket; socket = null;
    if (s) { s.onopen = s.onmessage = s.onclose = s.onerror = null; try { s.close(); } catch (err) { /* already closed */ } }
    forgetSpeakers();
  }
  const settle = () => { if (wanted()) connect(); else disconnect(); show(); };

  client.on('welcome', ({ voice }) => { settings = voice || null; if (!settings) allOff(); else settle(); });
  // The buttons are shown only to a denizen. The moment someone stops being one (they left, or the server went away, if only to
  // restart) both are turned off and the microphone is let go: they would have no button to do it with, and nobody should find
  // their microphone open again later without having asked. Coming back, they press again.
  client.on('status', ({ state }) => { if (state !== 'present') { settings = null; allOff(); } });
  function allOff() { listening = false; stopSending(); }      // stopSending lets go of the microphone and, with neither button on, of the connection
  client.on('voice', ({ url }) => opened(url));
  client.on('leave', (person) => forgetSpeaker(person.id));

  // --- sound, shared by both directions ---------------------------------------------------------------------
  function audio() {                                       // made at the first press of a button: a browser will not start sound before one
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC({ sampleRate: 48000, latencyHint: 'interactive' });
      out = ctx.createGain(); meter = ctx.createAnalyser(); meter.fftSize = 2048;
      out.connect(ctx.destination); out.connect(meter);     // voices are played as loud as they arrive (Giles, having heard it: "about right as it was")
      // For a test, or someone looking into a fault: what goes to each ear.
      out.channelCount = 2; out.channelCountMode = 'explicit';
      const split = ctx.createChannelSplitter(2); out.connect(split);
      ears = [0, 1].map((ear) => { const a = ctx.createAnalyser(); a.fftSize = 2048; split.connect(a, ear); return a; });
    }
    if (ctx.state !== 'running') { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); }
    return ctx;
  }

  // --- listening --------------------------------------------------------------------------------------------
  // A message: four bytes for who is speaking (the server's), then what their page sent: one byte for the format, two that
  // count 20 ms steps since they began to send, and one Opus frame.
  function arrived(data) {
    if (data.byteLength < 8) return;
    const view = new DataView(data), id = view.getUint32(0), format = view.getUint8(4), step = view.getUint16(5);
    count.received++;
    if (!listening || format !== FORMAT || !('AudioDecoder' in window)) return;
    let s = speakers.get(id);
    if (!s) {
      // Their sound goes through one volume for distance, then one for each ear, and the two ears are joined into one stereo sound.
      s = { id, decoder: null, gain: ctx.createGain(), left: ctx.createGain(), right: ctx.createGain(), both: ctx.createChannelMerger(2),
        steps: [], last: null, step: 0, next: 0, behind: BEHIND, played: 0 };
      s.gain.gain.value = 0; s.gain.connect(s.left); s.gain.connect(s.right); s.left.connect(s.both, 0, 0); s.right.connect(s.both, 0, 1); s.both.connect(out);
      try {
        s.decoder = new AudioDecoder({ output: (sound) => play(s, sound), error: () => forgetSpeaker(id) });
        s.decoder.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 1 });
      } catch (err) { say('this browser cannot play voice chat'); return; }
      speakers.set(id, s);
    }
    // The count goes round after 65,535. Unwound here into one that only rises, so a pause can be told from the next message.
    s.step = s.last === null ? 0 : s.step + (((step - s.last) & 0xffff) || 1);
    s.last = step;
    s.steps.push(s.step);                                  // the decoder gives its sound back in the order it was given the frames
    try { s.decoder.decode(new EncodedAudioChunk({ type: 'key', timestamp: s.step * 20000, data: new Uint8Array(data, 7) })); }
    catch (err) { s.steps.pop(); }
  }
  function play(s, sound) {
    const frames = sound.numberOfFrames, rate = sound.sampleRate, samples = new Float32Array(frames);
    try { sound.copyTo(samples, { planeIndex: 0, format: 'f32-planar' }); } catch (err) { sound.close(); return; }
    sound.close();
    const step = s.steps.length ? s.steps.shift() : (s.playedStep || 0) + 1, gap = s.playedStep === undefined ? PAUSE_STEPS : step - s.playedStep;
    s.playedStep = step;
    if (!speakers.has(s.id) || !listening) return;
    const now = ctx.currentTime;
    if (gap > 1) s.next += (gap - 1) * STEP;               // they paused: leave the same pause
    if (s.next < now + 0.005) {                            // nothing is waiting to be played
      if (gap === 1) { count.dry++; s.behind = Math.min(BEHIND_MOST, s.behind + BEHIND_MORE); }       // in the middle of speech: it ran dry, so play further behind for a while
      else if (gap >= PAUSE_STEPS) s.behind = Math.max(BEHIND, s.behind - BEHIND_LESS);                // a new stretch of speech: come back toward the usual
      s.next = now + s.behind;
    } else if (s.next > now + s.behind + PILE) { count.thrownAway++; return; }       // a pile arrived at once after a stall: sound that late is worth nothing
    volume(s, now);
    const buffer = ctx.createBuffer(1, frames, rate); buffer.copyToChannel(samples, 0);
    const source = ctx.createBufferSource(); source.buffer = buffer; source.connect(s.gain); source.start(s.next);
    s.next += frames / rate; s.played++; count.played++;
  }
  // How loud someone is: full when close, falling away evenly to nothing at the place's radius, which is where the server stops
  // sending them. Measured along the ground, as the server measures it here. And which side they are on: -1 is straight to the
  // left of the way the visitor is looking, 1 straight to the right, 0 ahead or behind (see FAR_EAR).
  function volume(s, now) {
    const a = o.me(), b = o.where(s.id), f = o.facing ? o.facing() : null;
    let level = 0, side = 0;
    if (a && b && settings) {
      const dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz);
      level = Math.max(0, Math.min(1, (settings.radius - d) / Math.max(0.1, settings.radius - FULL_WITHIN)));
      const looking = f ? Math.hypot(f[0], f[1]) : 0;
      // To the right of someone looking along (fx, fz) is (-fz, fx): looking north, along -z, the right is east, along +x.
      if (looking > 0.001 && d > SIDE_FROM) side = ((dx * -f[1] + dz * f[0]) / (d * looking)) * Math.min(1, (d - SIDE_FROM) / (SIDE_BY - SIDE_FROM));
    }
    s.level = level; s.side = side;
    s.gain.gain.setTargetAtTime(level, now, 0.05);
    s.left.gain.setTargetAtTime(1 - (1 - FAR_EAR) * Math.max(0, side), now, 0.05);
    s.right.gain.setTargetAtTime(1 - (1 - FAR_EAR) * Math.max(0, -side), now, 0.05);
  }
  function forgetSpeaker(id) {
    const s = speakers.get(id);
    if (!s) return;
    speakers.delete(id);
    try { s.decoder.close(); } catch (err) { /* closed already */ }
    s.gain.disconnect(); s.left.disconnect(); s.right.disconnect(); s.both.disconnect();
  }
  function forgetSpeakers() { for (const id of [...speakers.keys()]) forgetSpeaker(id); }

  // --- sending ----------------------------------------------------------------------------------------------
  // A small program that runs beside the sound and hands this page the microphone in pieces of 20 ms, each with how loud it was.
  const CHOP = `
class Chop extends AudioWorkletProcessor {
  constructor(options) { super(); this.size = options.processorOptions.size; this.piece = new Float32Array(this.size); this.n = 0; }
  process(inputs) {
    const channel = inputs[0][0];
    if (channel) for (let i = 0; i < channel.length;) {
      const take = Math.min(channel.length - i, this.size - this.n);
      this.piece.set(channel.subarray(i, i + take), this.n); this.n += take; i += take;
      if (this.n === this.size) { this.port.postMessage(this.piece.slice()); this.n = 0; }
    }
    return true;
  }
}
registerProcessor('street-voice-chop', Chop);`;
  let chopReady = null;

  async function openMicrophone() {
    if (!('AudioEncoder' in window) || !window.AudioWorkletNode) throw new Error('this browser cannot send voice chat');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('this page cannot ask for a microphone');
    const context = audio();
    // The browser's own echo cancelling, noise suppression and levelling, all on: measured, with them a page's own sound does not
    // come back through the microphone.
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }, video: false });
    const size = Math.round(context.sampleRate * STEP);
    const config = { codec: 'opus', sampleRate: context.sampleRate, numberOfChannels: 1, bitrate: 24000, opus: { frameDuration: 20000, application: 'voip' } };
    const plain = { codec: 'opus', sampleRate: context.sampleRate, numberOfChannels: 1, bitrate: 24000 };
    let use = null;
    for (const each of [config, plain]) { try { if ((await AudioEncoder.isConfigSupported(each)).supported) { use = each; break; } } catch (err) { /* try the next */ } }
    if (!use) { stream.getTracks().forEach((t) => t.stop()); throw new Error('this browser cannot pack voice as opus'); }
    chopReady = chopReady || context.audioWorklet.addModule(URL.createObjectURL(new Blob([CHOP], { type: 'text/javascript' })));
    await chopReady;

    const m = { stream, step: 0, openUntil: -1, held: [], room: 0.01 };
    m.encoder = new AudioEncoder({ output: (chunk) => packed(m, chunk), error: (err) => { say('the voice encoder failed: ' + err.message); stopSending(); } });
    m.encoder.configure(use);
    m.source = context.createMediaStreamSource(stream);
    m.node = new AudioWorkletNode(context, 'street-voice-chop', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit', processorOptions: { size } });
    m.silent = context.createGain(); m.silent.gain.value = 0;
    m.source.connect(m.node); m.node.connect(m.silent); m.silent.connect(context.destination);       // it must lead somewhere to be run; what it leads to is silence
    m.node.port.onmessage = (event) => {
      if (m !== mic || m.encoder.state !== 'configured') return;
      const piece = event.data, step = m.step++;
      gate(m, step, piece);
      m.encoder.encode(new AudioData({ format: 'f32', sampleRate: context.sampleRate, numberOfFrames: piece.length, numberOfChannels: 1, timestamp: step * 20000, data: piece }));
    };
    return m;
  }
  // Is this 20 ms speech? Louder than the room by a margin. The room's level is followed: down at once, up slowly, and more
  // slowly still while the gate is open, so that a long sentence does not come to count as the room.
  function gate(m, step, piece) {
    let sum = 0; for (let i = 0; i < piece.length; i++) sum += piece[i] * piece[i];
    const loud = Math.sqrt(sum / piece.length), open = step <= m.openUntil;
    m.room = loud < m.room ? loud : m.room + (loud - m.room) * (open ? 0.0007 : 0.01);
    m.loud = loud;
    if (loud > Math.max(GATE_LEAST, m.room * GATE_ABOVE)) {
      if (!open) { for (const packet of m.held) post(packet); m.held.length = 0; }       // the gate opens: what was held from just before goes first
      m.openUntil = step + GATE_HOLD;
    }
  }
  // One frame from the encoder, with its three bytes in front. Sent if the gate is open for it; otherwise kept a moment in case
  // the gate opens just after.
  function packed(m, chunk) {
    if (m !== mic) return;
    const step = Math.round(chunk.timestamp / 20000), packet = new Uint8Array(3 + chunk.byteLength);
    packet[0] = FORMAT; packet[1] = (step >> 8) & 0xff; packet[2] = step & 0xff;
    chunk.copyTo(packet.subarray(3));
    if (step <= m.openUntil) post(packet);
    else { count.heldBack++; m.held.push(packet); if (m.held.length > GATE_BEFORE) m.held.shift(); }
  }
  function post(packet) {
    if (!socket || socket.readyState !== 1 || !settings || packet.length > settings.messageBytes) return;
    socket.send(packet); count.sent++; count.sentBytes += packet.length;
  }
  function stopSending() {
    const m = mic; mic = null; sending = false;
    if (m) {
      m.node.port.onmessage = null;
      try { m.source.disconnect(); m.node.disconnect(); m.silent.disconnect(); } catch (err) { /* gone already */ }
      try { m.encoder.close(); } catch (err) { /* closed already */ }
      m.stream.getTracks().forEach((t) => t.stop());        // lets go of the microphone: the browser's own sign that it is in use goes out
    }
    settle();
  }

  sendBtn.onclick = async () => {
    if (sending || sendBtn.disabled) { stopSending(); return; }
    sendBtn.disabled = true; say('asking the browser for the microphone');
    try { const m = await openMicrophone(); mic = m; sending = true; say(''); }
    catch (err) { say('no microphone: ' + (err && (err.name === 'Error' ? err.message : err.name + ', ' + err.message))); }
    sendBtn.disabled = false; settle();
  };
  listenBtn.onclick = () => {
    listening = !listening;
    if (listening) audio(); else forgetSpeakers();
    if (listening && !('AudioDecoder' in window)) say('this browser cannot play voice chat');
    settle();
  };
  show();

  return {
    get listening() { return listening; }, get sending() { return sending; },
    stats() {
      let peak = 0;
      if (meter) { const wave = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(wave); for (const v of wave) peak = Math.max(peak, Math.abs(v)); }
      const loudest = (a) => { const wave = new Float32Array(a.fftSize); let most = 0; a.getFloatTimeDomainData(wave); for (const v of wave) most = Math.max(most, Math.abs(v)); return most; };
      return Object.assign({ ears: ears ? ears.map(loudest) : null, shown: !bar.hidden, listening, sending, microphone: !!mic && mic.stream.getTracks().some((t) => t.readyState === 'live'), connected: !!socket && socket.readyState === 1, said, peak, context: ctx ? ctx.state : null,
        gateOpen: !!mic && mic.step - 1 <= mic.openUntil, room: mic ? mic.room : null, loud: mic ? mic.loud : null,
        speakers: [...speakers.values()].map((s) => ({ id: s.id, played: s.played, level: s.level, side: s.side, behind: s.behind })) }, count);
    },
  };
}

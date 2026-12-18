/* A quiet, self-contained ambient music box. No audio file, no network.
   Starts only after the visitor taps the button (browser autoplay policy). */
(function () {
  'use strict';

  var KEY = 'hummingbird:music:v1';
  var btn = null;
  var ctx = null;
  var master = null;
  var wet = null;
  var playing = false;
  var timer = null;
  var padTimer = null;
  var step = 0;
  var chordIndex = 0;

  // C major pentatonic, kept in a narrow range so nothing is shrill.
  function hz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // A slow, repeating melody over four gentle chords.
  var MELODY = [
    60, 64, 67, 72, 71, 67, 64, 62,
    57, 60, 64, 69, 67, 64, 60, 59,
    53, 57, 60, 65, 64, 60, 57, 55,
    55, 59, 62, 67, 64, 62, 59, 57
  ];
  var CHORDS = [
    [48, 52, 55, 59], // Cmaj7
    [45, 48, 52, 55], // Am7
    [41, 45, 48, 52], // Fmaj7
    [43, 47, 50, 55]  // G6
  ];
  var BEAT = 1350; // ms between melody notes — deliberately slow

  function impulse(seconds, decay) {
    var rate = ctx.sampleRate;
    var len = Math.floor(rate * seconds);
    var buf = ctx.createBuffer(2, len, rate);
    for (var c = 0; c < 2; c++) {
      var data = buf.getChannelData(c);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function init() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();

    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    var conv = ctx.createConvolver();
    conv.buffer = impulse(2.6, 2.4);
    wet = ctx.createGain();
    wet.gain.value = 0.5;
    conv.connect(wet);
    wet.connect(master);

    ctx._reverb = conv;
    return true;
  }

  // One soft bell/pluck note with a slow attack and a long tail.
  function note(midi, when, level, dur) {
    var osc = ctx.createOscillator();
    var osc2 = ctx.createOscillator();
    var gain = ctx.createGain();
    var lp = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.value = hz(midi);
    osc2.frequency.value = hz(midi) * 1.002;
    osc2.detune.value = 4;

    lp.type = 'lowpass';
    lp.frequency.value = 1900;
    lp.Q.value = 0.4;

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(level, when + 0.09);
    gain.gain.exponentialRampToValueAtTime(level * 0.42, when + 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(lp);
    osc2.connect(lp);
    lp.connect(gain);
    gain.connect(master);
    gain.connect(ctx._reverb);

    osc.start(when);
    osc2.start(when);
    osc.stop(when + dur + 0.1);
    osc2.stop(when + dur + 0.1);
  }

  // A very quiet sustained chord underneath the melody.
  function pad(chord) {
    if (!playing) return;
    var now = ctx.currentTime;
    var dur = BEAT * 8 / 1000;
    chord.forEach(function (midi, i) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var lp = ctx.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.value = hz(midi);
      osc.detune.value = i % 2 ? 3 : -3;
      lp.type = 'lowpass';
      lp.frequency.value = 620;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.013, now + 1.8);
      gain.gain.setValueAtTime(0.013, now + dur - 1.8);
      gain.gain.linearRampToValueAtTime(0.0001, now + dur);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(master);
      gain.connect(ctx._reverb);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    });
  }

  function tick() {
    if (!playing) return;
    var now = ctx.currentTime + 0.03;
    var midi = MELODY[step % MELODY.length];
    // a light octave shimmer every eight notes
    if (step % 8 === 6) midi += 12;
    note(midi, now, 0.075, 3.4);
    if (step % 4 === 0) note(MELODY[step % MELODY.length] - 12, now + 0.02, 0.032, 4.2);
    step++;
  }

  function startPad() {
    if (!playing) return;
    pad(CHORDS[chordIndex % CHORDS.length]);
    chordIndex++;
  }

  function start() {
    if (!ctx && !init()) return;
    if (ctx.state === 'suspended') ctx.resume();
    playing = true;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 1.6);
    tick();
    startPad();
    timer = setInterval(tick, BEAT);
    padTimer = setInterval(startPad, BEAT * 8);
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
  }

  function stop() {
    playing = false;
    clearInterval(timer);
    clearInterval(padTimer);
    timer = padTimer = null;
    if (ctx) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
    }
    try { sessionStorage.setItem(KEY, '0'); } catch (e) {}
  }

  function paint() {
    if (!btn) return;
    btn.classList.toggle('is-playing', playing);
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    btn.setAttribute('aria-label', playing ? '关闭背景音乐' : '播放背景音乐');
    var label = btn.querySelector('.music-btn__label');
    if (label) label.textContent = playing ? '音乐开' : '音乐关';
  }

  function build() {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'music-btn';
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = '<span class="music-btn__icon" aria-hidden="true">♪</span><span class="music-btn__label">音乐关</span>';
    btn.addEventListener('click', function () {
      if (playing) stop(); else start();
      paint();
    });
    document.body.appendChild(btn);
    paint();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();

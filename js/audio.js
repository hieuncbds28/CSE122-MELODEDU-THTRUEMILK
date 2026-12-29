/* =====================================================
   MelodEdu – Âm thanh (Web Audio API)
   - Chuyển tên nốt -> tần số:  f = 440 * 2^((midi - 69) / 12)
   - Tổng hợp tiếng đàn bằng oscillator + envelope (không cần tệp mp3)
   - playSequence: phát chuỗi nốt theo BPM, có callback để tô sáng nốt trên khuông
   - Metronome: bộ đếm nhịp chính xác bằng đồng hồ của AudioContext
   - detectPitch: nhận diện cao độ từ micro bằng tự tương quan (AI-1 tùy chọn)
   ===================================================== */
(function (global) {
  'use strict';
  var ctx = null, master = null;
  var LETTERS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var SOLFEGE = { C: 'Đô', D: 'Rê', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
  var SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  function ensure() {
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) throw new Error('Trình duyệt không hỗ trợ Web Audio API.');
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = Settings.get().volume;
      master.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function parse(n) {
    var m = /^([A-G])(#|b)?(\d)$/.exec(String(n).trim());
    if (!m) return null;
    return { letter: m[1], acc: m[2] || '', oct: +m[3] };
  }
  function toMidi(n) {
    var p = parse(n);
    if (!p) throw new Error('Nốt không hợp lệ: "' + n + '" (ví dụ đúng: C4, F#4, Bb3)');
    return (p.oct + 1) * 12 + LETTERS[p.letter] + (p.acc === '#' ? 1 : p.acc === 'b' ? -1 : 0);
  }
  function fromMidi(m) { return SHARP_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); }
  function freq(n) { return 440 * Math.pow(2, (toMidi(n) - 69) / 12); }

  /** Nhãn hiển thị: "Đô", "Đô♯" hoặc "C", "C♯" tùy cài đặt */
  function label(n, style) {
    var p = parse(n); if (!p) return String(n);
    style = style || Settings.get().labelStyle;
    var base = style === 'letter' ? p.letter : SOLFEGE[p.letter];
    return base + (p.acc === '#' ? '♯' : p.acc === 'b' ? '♭' : '');
  }
  function fullLabel(n) { return label(n) + ' (' + n + ')'; }
  function isValid(n) { return !!parse(n); }

  /** Phát một nốt. dur: giây, when: trì hoãn (giây) */
  function playNote(n, dur, opts) {
    opts = opts || {}; dur = dur || 0.7;
    var c = ensure(), f = freq(n), t0 = c.currentTime + (opts.when || 0) + 0.01;
    var timbre = opts.timbre || Settings.get().timbre, vel = opts.velocity || 0.75;
    var g = c.createGain(); g.connect(opts.dest || master);
    var oscs = [];
    function osc(type, mult, gain) {
      var o = c.createOscillator(), og = c.createGain();
      o.type = type; o.frequency.value = f * mult; og.gain.value = gain;
      o.connect(og); og.connect(g); o.start(t0); oscs.push(o); return o;
    }
    var end = t0 + dur;
    if (timbre === 'organ') {
      osc('sine', 1, .6); osc('sine', 2, .25); osc('sine', 4, .1);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vel * .6, t0 + .03);
      g.gain.setValueAtTime(vel * .6, end); g.gain.linearRampToValueAtTime(0.0001, end + .08); end += .1;
    } else if (timbre === 'flute') {
      var main = osc('sine', 1, .8); osc('sine', 2, .08);
      var lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.2; lg.gain.value = f * .006;
      lfo.connect(lg); lg.connect(main.frequency); lfo.start(t0); oscs.push(lfo);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vel * .75, t0 + .08);
      g.gain.setValueAtTime(vel * .75, end); g.gain.linearRampToValueAtTime(0.0001, end + .12); end += .14;
    } else { // piano mềm
      osc('triangle', 1, .65); osc('sine', 2, .22); osc('sine', 3, .08);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vel, t0 + .008);
      g.gain.exponentialRampToValueAtTime(vel * .35, t0 + .28);
      g.gain.exponentialRampToValueAtTime(0.0001, end + .3); end += .32;
    }
    oscs.forEach(function (o) { o.stop(end + .05); });
    return { stop: function () { try { g.gain.cancelScheduledValues(0); g.gain.value = 0; } catch (e) { } } };
  }

  /**
   * Phát chuỗi [{n:'C4', d:1}, ...] (d = số phách; n = null là dấu lặng).
   * cb: onStep(index, item), onEnd(), onStop()
   * Trả về { duration, stop(), pause(), resume(), replay(), isPaused() }
   */
  function playSequence(seq, bpm, cb) {
    cb = cb || {};
    var spb = 60 / (bpm || 90), timers = [], bus = null, c = null;
    var startClock = 0, baseOffset = 0, resumeAt = { index: 0, into: 0 };
    var stopped = false, paused = false;
    var total = seq.reduce(function (a, s) { return a + (s.d || 1) * spb; }, 0);

    function positionAt(elapsed) {
      var acc = 0;
      for (var i = 0; i < seq.length; i++) {
        var dur = (seq[i].d || 1) * spb;
        if (acc + dur > elapsed) return { index: i, into: elapsed - acc };
        acc += dur;
      }
      return { index: seq.length, into: 0 };
    }
    function schedule(from, into) {
      c = ensure();
      bus = c.createGain(); bus.connect(master);
      var t = 0.05;
      for (var i = from; i < seq.length; i++) {
        var s = seq[i], played = (i === from ? into : 0), dur = (s.d || 1) * spb - played;
        if (dur <= 0.001) continue;
        if (s.n) playNote(s.n, Math.max(.06, dur * .92), { when: t, dest: bus });
        (function (idx, item, ms) {
          timers.push(setTimeout(function () { if (!stopped && !paused && cb.onStep) cb.onStep(idx, item); }, ms));
        })(i, s, t * 1000);
        t += dur;
      }
      timers.push(setTimeout(function () { if (!stopped && !paused) { stopped = true; if (cb.onEnd) cb.onEnd(); } }, t * 1000 + 120));
      startClock = c.currentTime; baseOffset = (from === resumeAt.index ? into : 0);
    }
    function kill() {
      timers.forEach(clearTimeout); timers = [];
      try { if (bus) { bus.gain.value = 0; bus.disconnect(); } } catch (e) { }
    }

    schedule(0, 0);
    return {
      duration: total,
      isPaused: function () { return paused; },
      stop: function () {
        if (stopped) return;
        stopped = true; paused = false; kill();
        if (cb.onStop) cb.onStop();
      },
      pause: function () {
        if (stopped || paused) return;
        paused = true; kill();
        var elapsed = baseOffset + (c.currentTime - startClock);
        resumeAt = positionAt(elapsed);
      },
      resume: function () {
        if (stopped || !paused) return;
        paused = false;
        schedule(resumeAt.index, resumeAt.into);
      },
      replay: function () {
        kill(); stopped = false; paused = false;
        resumeAt = { index: 0, into: 0 };
        schedule(0, 0);
      }
    };
  }

  /** Tiếng "tích" của metronome */
  function click(when, accent) {
    var c = ensure(), o = c.createOscillator(), g = c.createGain();
    o.type = 'square'; o.frequency.value = accent ? 1500 : 1000;
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(accent ? .5 : .3, when + .002);
    g.gain.exponentialRampToValueAtTime(0.0001, when + .045);
    o.connect(g); g.connect(master); o.start(when); o.stop(when + .06);
  }

  /**
   * Metronome dùng đồng hồ AudioContext (lookahead scheduler) để không bị lệch nhịp.
   * onBeat(beatIndexInBar, isAccent, audioTime) được gọi gần đúng lúc nghe thấy tiếng click.
   */
  function Metronome(opts) {
    this.bpm = opts.bpm || 80; this.beats = opts.beats || 4; this.onBeat = opts.onBeat || function () { };
    this.silent = !!opts.silent; this.running = false; this.beatTimes = []; this.counter = 0;
  }
  Metronome.prototype.start = function () {
    var self = this, c = ensure();
    if (self.running) return;
    self.running = true; self.counter = 0; self.beatTimes = [];
    self.next = c.currentTime + 0.12;
    function schedule() {
      while (self.next < c.currentTime + 0.15) {
        var idx = self.counter % self.beats, accent = idx === 0, when = self.next;
        if (!self.silent) click(when, accent);
        self.beatTimes.push(when);
        (function (i, a, w) {
          setTimeout(function () { if (self.running) self.onBeat(i, a, w, self.beatTimes.length); }, Math.max(0, (w - c.currentTime) * 1000));
        })(idx, accent, when);
        self.next += 60 / self.bpm; self.counter++;
      }
    }
    schedule();
    self.timer = setInterval(schedule, 25);
  };
  Metronome.prototype.stop = function () { this.running = false; clearInterval(this.timer); };
  Metronome.prototype.now = function () { return ensure().currentTime; };

  // ---------- Nhận diện cao độ ----------
  function autoCorrelate(buf, sampleRate) {
    var size = buf.length, rms = 0, i, j;
    for (i = 0; i < size; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / size);
    if (rms < 0.012) return -1;                      // quá nhỏ: chưa có tiếng hát
    var r1 = 0, r2 = size - 1, th = 0.2;
    for (i = 0; i < size / 2; i++) if (Math.abs(buf[i]) < th) { r1 = i; break; }
    for (i = 1; i < size / 2; i++) if (Math.abs(buf[size - i]) < th) { r2 = size - i; break; }
    buf = buf.slice(r1, r2); size = buf.length;
    var c = new Array(size).fill(0);
    for (i = 0; i < size; i++) for (j = 0; j < size - i; j++) c[i] += buf[j] * buf[j + i];
    var d = 0; while (c[d] > c[d + 1]) d++;
    var maxv = -1, maxp = -1;
    for (i = d; i < size; i++) if (c[i] > maxv) { maxv = c[i]; maxp = i; }
    var T0 = maxp, x1 = c[T0 - 1], x2 = c[T0], x3 = c[T0 + 1];
    var a = (x1 + x3 - 2 * x2) / 2, b = (x3 - x1) / 2;
    if (a) T0 = T0 - b / (2 * a);
    var f = sampleRate / T0;
    return (f > 70 && f < 1200) ? f : -1;
  }
  function freqToNote(f) {
    var midi = 12 * Math.log(f / 440) / Math.LN2 + 69, r = Math.round(midi);
    return { note: fromMidi(r), cents: Math.round((midi - r) * 100), midi: r };
  }
  /** Mở micro. Trả về {stop()}; onPitch(freq|-1), onError(err) */
  function listenPitch(onPitch, onError) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onError(new Error('Thiết bị/trình duyệt không hỗ trợ micro (cần HTTPS hoặc localhost).')); return { stop: function () { } };
    }
    var stream, raf, stopped = false, an, c = ensure();
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }).then(function (s) {
      if (stopped) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s;
      var src = c.createMediaStreamSource(s); an = c.createAnalyser(); an.fftSize = 2048; src.connect(an);
      var buf = new Float32Array(an.fftSize);
      (function loop() {
        if (stopped) return;
        an.getFloatTimeDomainData(buf); onPitch(autoCorrelate(buf, c.sampleRate));
        raf = requestAnimationFrame(loop);
      })();
    }).catch(function (e) {
      onError(e && e.name === 'NotAllowedError' ? new Error('Bạn chưa cho phép dùng micro.') : new Error('Không mở được micro: ' + (e && e.message || e)));
    });
    return { stop: function () { stopped = true; cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } };
  }

  /** Cập nhật âm lượng khi người dùng đổi cài đặt */
  function setVolume(v) { if (master) master.gain.value = v; }

  /** Tắt nhanh mọi âm đang phát (dùng cho nút "Dừng âm") */
  function stopAll() {
    if (!master || !ctx) return;
    var v = master.gain.value, t = ctx.currentTime;
    try {
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(0, t);
      setTimeout(function () { try { master.gain.setValueAtTime(v, ctx.currentTime); } catch (e) { } }, 150);
    } catch (e) { }
  }

  /** Giải mã tệp âm thanh (.mp3/.wav/.ogg/.m4a) cục bộ bằng Web Audio */
  function decodeAudioFile(file) {
    if (!file || typeof file.arrayBuffer !== 'function') {
      return Promise.reject(new Error('Trình duyệt không hỗ trợ đọc tệp âm thanh này.'));
    }
    var c = ensure();
    return file.arrayBuffer().then(function (buf) {
      return c.decodeAudioData(buf);
    });
  }

  /** Tính năng lượng tại tần số f (Hz) bằng thuật toán Goertzel */
  function goertzelMag(buf, sr, targetFreq) {
    var N = buf.length;
    var k = Math.round((N * targetFreq) / sr);
    var w = (2 * Math.PI * k) / N;
    var coeff = 2 * Math.cos(w);
    var s0 = 0, s1 = 0, s2 = 0;
    for (var i = 0; i < N; i++) {
      // Cửa sổ Hann giảm nhiễu biên
      var win = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));
      s0 = buf[i] * win + coeff * s1 - s2;
      s2 = s1;
      s1 = s0;
    }
    return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - coeff * s1 * s2)) / N;
  }

  /** Lọc dải tần giai điệu/giọng hát (250Hz – 1400Hz) để loại trống bass & nhiễu cao */
  function filterMelodyBand(audioBuffer, startSec, durationSec) {
    var OAC = global.OfflineAudioContext || global.webkitOfflineAudioContext;
    var sr = audioBuffer.sampleRate;
    var s0 = Math.max(0, Math.min(audioBuffer.duration - 0.5, startSec || 0));
    var dur = Math.min(audioBuffer.duration - s0, durationSec || audioBuffer.duration);
    if (!OAC || dur <= 0) {
      return Promise.resolve({ buffer: audioBuffer, startSec: s0, durationSec: dur });
    }
    var targetSr = Math.min(sr, 22050);
    var length = Math.max(1, Math.floor(dur * targetSr));
    var off = new OAC(1, length, targetSr);
    var src = off.createBufferSource();
    src.buffer = audioBuffer;
    var hp = off.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 250; hp.Q.value = 0.8;
    var lp = off.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.8;
    src.connect(hp); hp.connect(lp); lp.connect(off.destination);
    src.start(0, s0, dur);
    return off.startRendering().then(function (rendered) {
      return { buffer: rendered, startSec: s0, durationSec: Math.round(dur * 10) / 10 };
    }).catch(function () {
      return { buffer: audioBuffer, startSec: s0, durationSec: Math.round(dur * 10) / 10 };
    });
  }

  /**
   * Trích xuất chuỗi nốt chính từ AudioBuffer (hỗ trợ cả nhạc đơn âm lẫn bài hát nhiều nhạc cụ):
   * - Lọc dải tần giọng hát/giai điệu (250–1400 Hz)
   * - Dùng phổ bán cung Goertzel có trọng số họa âm bậc 2 (f + 0.45*2f) để bắt nốt chủ đạo
   * - Tự động đưa vào quãng C4–C6 của bàn phím
   */
  function extractNotesFromBuffer(audioBuffer, opts) {
    opts = opts || {};
    var startSec = Math.max(0, Number(opts.startSec) || 0);
    var maxSec = opts.maxSec ? Number(opts.maxSec) : audioBuffer.duration;
    var bpm = Number(opts.bpm) || 96;
    var maxNotes = Number(opts.maxNotes) || 96;
    var minMidi = opts.minMidi !== undefined ? opts.minMidi : 60; // C4
    var maxMidi = opts.maxMidi !== undefined ? opts.maxMidi : 84; // C6

    return filterMelodyBand(audioBuffer, startSec, maxSec).then(function (res) {
      var buf = res.buffer;
      var sr = buf.sampleRate;
      var data = buf.getChannelData(0);
      var frameSize = 2048;
      var hopSec = 0.14;
      var hop = Math.max(512, Math.floor(sr * hopSec));
      var frame = new Float32Array(frameSize);
      var candidates = [];
      for (var m = 55; m <= 84; m++) { // G3..C6
        var f1 = 440 * Math.pow(2, (m - 69) / 12);
        candidates.push({ midi: m, f1: f1, f2: f1 * 2 });
      }

      var raw = [];
      for (var pos = 0; pos + frameSize <= data.length; pos += hop) {
        var rms = 0;
        for (var i = 0; i < frameSize; i++) {
          var v = data[pos + i];
          frame[i] = v;
          rms += v * v;
        }
        rms = Math.sqrt(rms / frameSize);
        if (rms < 0.015) {
          raw.push(-1);
          continue;
        }
        // Thử autoCorrelate trước cho âm thanh đơn âm rõ, kết hợp Goertzel cho nhạc hòa âm
        var ac = autoCorrelate(frame, sr);
        var bestMidi = -1;
        if (ac > 0) {
          var acMidi = freqToNote(ac).midi;
          var bestScore = -1;
          for (var c = 0; c < candidates.length; c++) {
            var cand = candidates[c];
            var score = goertzelMag(frame, sr, cand.f1) + 0.45 * goertzelMag(frame, sr, cand.f2);
            if (cand.midi === acMidi) score *= 1.35;
            if (score > bestScore) { bestScore = score; bestMidi = cand.midi; }
          }
        } else {
          var bestScore2 = -1;
          for (var c2 = 0; c2 < candidates.length; c2++) {
            var cand2 = candidates[c2];
            var sc2 = goertzelMag(frame, sr, cand2.f1) + 0.45 * goertzelMag(frame, sr, cand2.f2);
            if (sc2 > bestScore2) { bestScore2 = sc2; bestMidi = cand2.midi; }
          }
        }
        if (bestMidi >= 0) {
          while (bestMidi < minMidi) bestMidi += 12;
          while (bestMidi > maxMidi) bestMidi -= 12;
          raw.push(bestMidi);
        } else {
          raw.push(-1);
        }
      }

      // Lọc nhiễu trung vị 3 khung (median-like smoothing) để giữ nốt ổn định
      var smooth = raw.slice();
      for (var k = 1; k < raw.length - 1; k++) {
        if (raw[k - 1] === raw[k + 1] && raw[k] !== raw[k - 1]) smooth[k] = raw[k - 1];
      }

      var notes = [];
      var cur = -1, run = 0;
      function flush() {
        if (cur >= 0 && run >= 2) {
          var beats = (run * hopSec) * (bpm / 60);
          var d = beats < 0.7 ? 0.5 : (beats < 1.35 ? 1 : (beats < 1.85 ? 1.5 : 2));
          notes.push({ n: fromMidi(cur), d: d });
        }
      }
      for (var j = 0; j < smooth.length; j++) {
        if (smooth[j] === cur) {
          run++;
        } else {
          flush();
          if (notes.length >= maxNotes) break;
          cur = smooth[j];
          run = 1;
        }
      }
      if (notes.length < maxNotes) flush();
      return {
        notes: notes,
        startSec: res.startSec,
        durationSec: res.durationSec,
        totalDurationSec: Math.round(audioBuffer.duration * 10) / 10
      };
    });
  }

  global.MelodAudio = {
    ensure: ensure, freq: freq, toMidi: toMidi, fromMidi: fromMidi, label: label, fullLabel: fullLabel, isValid: isValid, parse: parse,
    playNote: playNote, playSequence: playSequence, click: click, Metronome: Metronome, setVolume: setVolume, stopAll: stopAll,
    listenPitch: listenPitch, freqToNote: freqToNote, decodeAudioFile: decodeAudioFile, extractNotesFromBuffer: extractNotesFromBuffer, SOLFEGE: SOLFEGE,
    /** "C4:1, D4:0.5" -> [{n,d}] ; ném lỗi nếu sai cú pháp */
    parseNotes: function (text) {
      var items = String(text).split(/[\s,;]+/).filter(Boolean);
      if (!items.length) throw new Error('Chưa nhập nốt nào.');
      return items.map(function (tok) {
        var parts = tok.split(':'), n = parts[0], d = parts[1] === undefined ? 1 : parseFloat(parts[1]);
        if (!parse(n)) throw new Error('Nốt "' + n + '" không hợp lệ (dùng dạng C4, D#4, Bb3).');
        if (!(d > 0 && d <= 8)) throw new Error('Số phách của "' + tok + '" phải trong khoảng 0–8.');
        return { n: n, d: d };
      });
    },
    notesToText: function (notes) { return notes.map(function (x) { return x.n + (x.d !== 1 ? ':' + x.d : ''); }).join(' '); }
  };
})(window);

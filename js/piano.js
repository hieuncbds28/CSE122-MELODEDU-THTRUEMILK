/* =====================================================
   MelodEdu – Bàn phím đàn piano vẽ bằng Canvas
   const kb = new PianoKeyboard(canvas, { start:'C4', whites:15, onDown(note){}, onUp(note){} })
   Tương tác: chuột / chạm (multi-touch) / bàn phím máy tính (A S D F ...).
   Trạng thái hiển thị: pressed (đang bấm), hints (gợi ý nốt cần bấm), active (đang phát),
                         good / bad (đúng / sai khi tập chơi).
   ===================================================== */
(function (global) {
  'use strict';
  var WHITE_PC = [0, 2, 4, 5, 7, 9, 11];
  var BLACK_AFTER = [0, 2, 5, 7, 9];          // sau C, D, F, G, A mới có phím đen
  var WHITE_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', 'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'z', 'x', 'c', 'v', 'b', 'n', 'm'];
  var BLACK_KEYS = ['!', '@', '#', '$', '%', '^', '*', '(', ')', 'Q', 'W', 'E', 'T', 'Y', 'I', 'O', 'P', 'S', 'D', 'G', 'H', 'L', 'Z', 'C', 'V'];
  var KEYMAP = {};
  [48, 60, 72, 84, 96].forEach(function(base, octave) {
    [0, 2, 4, 5, 7, 9, 11].forEach(function(pc, i) {
      var key = WHITE_KEYS[(octave * 7) + i];
      if (key) KEYMAP[key] = MelodAudio.fromMidi(base + pc);
    });
    [1, 3, 6, 8, 10].forEach(function(pc, i) {
      KEYMAP[BLACK_KEYS[(octave * 5) + i]] = MelodAudio.fromMidi(base + pc);
    });
  });
  KEYMAP.m = MelodAudio.fromMidi(108);
  function eventKey(e) {
    if (!e.shiftKey) return e.key;
    if (/^Digit[0-9]$/.test(e.code)) return '!@#$%^&*()'[Number(e.code.slice(-1)) - 1];
    if (/^Key[A-Z]$/.test(e.code)) return e.code.slice(-1);
    return e.key;
  }

  var registry = [];

  function css(name, fb) { var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fb; }

  function PianoKeyboard(canvas, opts) {
    this.c = canvas;
    this.o = Object.assign({ start: 'C4', whites: 15, labels: true, showKeys: true, onDown: function () { }, onUp: function () { }, disabled: false }, opts || {});
    this.pressed = {}; this.hints = []; this.active = []; this.good = []; this.bad = [];
    this.ptr = {}; this.buildKeys(); this.bind(); this.resize();
    registry.push(this);
  }
  var P = PianoKeyboard.prototype;

  P.buildKeys = function () {
    var midi = MelodAudio.toMidi(this.o.start), whites = [], blacks = [];
    while (WHITE_PC.indexOf(midi % 12) < 0) midi++;
    var i = 0;
    while (whites.length < this.o.whites) {
      if (WHITE_PC.indexOf(midi % 12) >= 0) {
        whites.push({ note: MelodAudio.fromMidi(midi), i: i++ });
        if (BLACK_AFTER.indexOf(midi % 12) >= 0 && whites.length < this.o.whites) blacks.push({ note: MelodAudio.fromMidi(midi + 1), after: i - 1 });
      }
      midi++;
    }
    this.whites = whites; this.blacks = blacks;
    this.keyOf = {}; Object.keys(KEYMAP).forEach(function (k) { this.keyOf[KEYMAP[k]] = k; }, this);
  };

  P.has = function (n) { return this.whites.concat(this.blacks).some(function (k) { return k.note === n; }); };

  P.resize = function () {
    var w = this.c.clientWidth, h = this.c.clientHeight, dpr = global.devicePixelRatio || 1;
    if (!w) return;
    this.W = w; this.H = h; this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
    this.ctx = this.c.getContext('2d'); this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.kw = w / this.whites.length; this.bw = this.kw * .6; this.bh = h * .62;
    this.draw();
  };

  P.rectOf = function (k, black) {
    return black ? { x: (k.after + 1) * this.kw - this.bw / 2, y: 0, w: this.bw, h: this.bh } : { x: k.i * this.kw, y: 0, w: this.kw, h: this.H };
  };

  P.stateColor = function (note, black) {
    if (this.pressed[note]) return css('--primary', '#6d4aff');
    if (this.bad.indexOf(note) >= 0) return '#f87171';
    if (this.good.indexOf(note) >= 0) return '#4ade80';
    if (this.active.indexOf(note) >= 0) return css('--accent', '#ff8a3d');
    if (this.hints.indexOf(note) >= 0) return '#fcd34d';
    return black ? css('--key-black', '#1d1a2b') : css('--key-white', '#fff');
  };

  P.draw = function () {
    if (!this.ctx) return;
    var ctx = this.ctx, self = this, labelInk = css('--key-label', '#1d1a2b'), hintInk = css('--key-hint', '#6a6580'), border = css('--border-strong', '#bbb');
    ctx.clearRect(0, 0, this.W, this.H);
    this.whites.forEach(function (k) {
      var r = self.rectOf(k, false), col = self.stateColor(k.note, false);
      ctx.fillStyle = col; ctx.fillRect(r.x, 0, r.w, r.h);
      ctx.strokeStyle = border; ctx.lineWidth = 1; ctx.strokeRect(r.x + .5, .5, r.w - 1, r.h - 1);
      var colored = col !== css('--key-white', '#fff');
      if (self.o.showKeys && self.keyOf[k.note]) {
        ctx.fillStyle = colored ? '#fff' : hintInk; ctx.font = '600 11px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(self.keyOf[k.note], r.x + r.w / 2, r.h - 34);
      }
      if (self.o.labels) {
        ctx.fillStyle = colored && self.pressed[k.note] ? '#fff' : labelInk; ctx.font = '700 ' + (self.kw < 34 ? 10 : 12) + 'px system-ui, sans-serif'; ctx.textAlign = 'center';
        var lab = MelodAudio.label(k.note); if (k.note[0] === 'C') lab += k.note.slice(-1);
        ctx.fillText(lab, r.x + r.w / 2, r.h - 14);
      }
    });
    this.blacks.forEach(function (k) {
      var r = self.rectOf(k, true), col = self.stateColor(k.note, true);
      ctx.fillStyle = col; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(r.x, -4, r.w, r.h + 4, [0, 0, 5, 5]); else ctx.rect(r.x, 0, r.w, r.h);
      ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.stroke();
      if (self.o.showKeys && self.keyOf[k.note]) {
        ctx.fillStyle = '#d6d0ff'; ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(self.keyOf[k.note], r.x + r.w / 2, r.h - 8);
      }
    });
    this.c.setAttribute('role', 'application');
    this.c.setAttribute('aria-label', 'Bàn phím piano 5 octave từ C3 đến C8. Nhấn chuột, chạm màn hình hoặc dùng phím tắt in trên từng phím. Phím đen cần giữ Shift.');
  };

  P.hit = function (e) {
    var rect = this.c.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top, i;
    if (y <= this.bh) for (i = 0; i < this.blacks.length; i++) { var b = this.rectOf(this.blacks[i], true); if (x >= b.x && x <= b.x + b.w) return this.blacks[i].note; }
    var idx = Math.floor(x / this.kw); return this.whites[idx] ? this.whites[idx].note : null;
  };

  P.press = function (n) { if (this.o.disabled || this.pressed[n]) return; this.pressed[n] = true; this.draw(); this.o.onDown(n); };
  P.release = function (n) { if (!this.pressed[n]) return; delete this.pressed[n]; this.draw(); this.o.onUp(n); };
  P.set = function (what, arr) { this[what] = arr || []; this.draw(); };
  P.flash = function (list, key, ms) { var self = this; this[key] = list; this.draw(); setTimeout(function () { self[key] = []; self.draw(); }, ms || 350); };

  P.bind = function () {
    var self = this, c = this.c;
    c.addEventListener('pointerdown', function (e) {
      if (self.o.disabled) return; e.preventDefault(); c.focus && c.focus({ preventScroll: true });
      try { c.setPointerCapture(e.pointerId); } catch (x) { }
      var n = self.hit(e); if (n) { self.ptr[e.pointerId] = n; self.press(n); }
    });
    c.addEventListener('pointermove', function (e) {
      if (!(e.pointerId in self.ptr)) return;
      var n = self.hit(e), old = self.ptr[e.pointerId];
      if (n && n !== old) { self.release(old); self.ptr[e.pointerId] = n; self.press(n); }
    });
    function up(e) { var n = self.ptr[e.pointerId]; delete self.ptr[e.pointerId]; if (n) self.release(n); }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.tabIndex = 0;
  };

  /** Bàn phím máy tính. enabled() cho phép trang tạm tắt (ví dụ đang mở hộp thoại) */
  P.bindComputerKeys = function (enabled) {
    var self = this;
    function ok(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return false;
      var t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return false;
      if (document.querySelector('.modal-backdrop')) return false;
      return !enabled || enabled();
    }
    document.addEventListener('keydown', function (e) {
      if (e.repeat || !ok(e)) return; var n = KEYMAP[eventKey(e)]; if (n && self.has(n)) { e.preventDefault(); self.press(n); }
    });
    document.addEventListener('keyup', function (e) { var n = KEYMAP[eventKey(e)]; if (n && self.pressed[n]) self.release(n); });
    window.addEventListener('blur', function () { Object.keys(self.pressed).forEach(function (n) { self.release(n); }); });
  };

  var t; global.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { registry.forEach(function (k) { if (document.body.contains(k.c)) k.resize(); }); }, 120); });
  document.addEventListener('themechange', function () { registry.forEach(function (k) { k.draw(); }); });

  global.PianoKeyboard = PianoKeyboard;
})(window);

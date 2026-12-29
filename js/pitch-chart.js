/* Biểu đồ cao độ micro dùng chung cho các trang Hát thử. */
(function (global) {
  'use strict';
  function css(name, fallback) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  }

  function PitchChart(canvas, opts) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.points = [];
    this.startedAt = 0;
    this.targetFreq = 0;
    this.opts = opts || {};
    this.resize();
    if (global.ResizeObserver) {
      var self = this;
      this.observer = new ResizeObserver(function () { self.resize(); });
      this.observer.observe(canvas);
    }
  }

  PitchChart.prototype.resize = function () {
    var w = this.c.clientWidth, h = this.c.clientHeight, dpr = global.devicePixelRatio || 1;
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  };

  PitchChart.prototype.start = function (targetFreq) {
    this.points = []; this.startedAt = performance.now(); this.targetFreq = targetFreq;
    this.draw();
  };

  PitchChart.prototype.add = function (freq, targetFreq) {
    if (freq > 0) this.targetFreq = targetFreq;
    this.points.push({ t: performance.now() - this.startedAt, f: freq > 0 ? freq : null });
    if (this.points.length > 240) this.points.shift();
    this.draw();
  };

  PitchChart.prototype.summary = function () {
    var valid = this.points.filter(function (p) { return p.f !== null; });
    if (!valid.length) return { count: 0, accuracy: 0, avgCents: 0, high: 0, low: 0, advice: 'Chưa ghi nhận được giọng hát. Hãy hát to, rõ và giữ mic cách miệng khoảng 15–20 cm.' };
    var diffs = valid.map(function (p) { return 1200 * Math.log2(p.f / this.targetFreq); }, this);
    var avg = diffs.reduce(function (a, b) { return a + b; }, 0) / diffs.length;
    var avgAbs = diffs.reduce(function (a, b) { return a + Math.abs(b); }, 0) / diffs.length;
    var accuracy = Math.max(0, Math.min(100, Math.round(100 - avgAbs * .5)));
    var high = diffs.filter(function (n) { return n > 25; }).length;
    var low = diffs.filter(function (n) { return n < -25; }).length;
    var nearest = MelodAudio.freqToNote(valid[Math.floor(valid.length / 2)].f).note;
    var advice;
    if (avgAbs <= 25) advice = 'Cao độ rất chuẩn. Hãy giữ âm lượng ổn định và kéo dài nốt đều hơn.';
    else if (avgAbs <= 50) advice = 'Bạn đang hát khá chuẩn. Hãy nghe nốt chuẩn rồi giữ giọng ổn định, tránh dao động nhẹ cuối nốt.';
    else if (avg < 0) advice = 'Giọng đang có xu hướng thấp. Hãy nâng nhẹ âm lượng và hình dung nốt cao hơn, không gồng cổ.';
    else advice = 'Giọng đang có xu hướng cao. Hãy thả lỏng và hạ nhẹ giọng, giữ hơi thở đều.';
    if (high > valid.length * .55 || low > valid.length * .55) advice += ' Nốt gần nhất hệ thống nghe được là ' + MelodAudio.label(nearest) + '; hãy đối chiếu lại nốt mục tiêu.';
    return { count: valid.length, accuracy: accuracy, avgCents: Math.round(avg), avgAbs: Math.round(avgAbs), high: high, low: low, nearest: nearest, advice: advice };
  };

  PitchChart.prototype.draw = function () {
    if (!this.ctx || !this.w) return;
    var c = this.ctx, w = this.w, h = this.h, left = 54, right = 16, top = 20, bottom = 30;
    var pw = w - left - right, ph = h - top - bottom;
    c.clearRect(0, 0, w, h);
    var vals = this.points.filter(function (p) { return p.f !== null; }).map(function (p) { return p.f; });
    var target = this.targetFreq || 261.63;
    var min = Math.min.apply(null, [target * .75].concat(vals));
    var max = Math.max.apply(null, [target * 1.25].concat(vals));
    if (max - min < 20) { min -= 10; max += 10; }
    var y = function (f) { return top + ph - ((f - min) / (max - min)) * ph; };
    var text = css('--muted', '#777'), border = css('--border', '#ddd'), surface = css('--surface', '#fff');
    c.font = '11px system-ui, sans-serif'; c.textAlign = 'right'; c.fillStyle = text; c.strokeStyle = border; c.lineWidth = 1;
    for (var i = 0; i <= 4; i++) {
      var yy = top + ph * i / 4;
      c.beginPath(); c.moveTo(left, yy + .5); c.lineTo(w - right, yy + .5); c.stroke();
      c.fillText(Math.round(max - (max - min) * i / 4) + ' Hz', left - 7, yy + 4);
    }
    c.fillStyle = surface; c.fillRect(left - 5, top - 15, 112, 17);
    c.fillStyle = css('--accent', '#ff8a3d'); c.textAlign = 'left'; c.fillText('— Nốt mục tiêu', left, top - 4);
    c.strokeStyle = css('--accent', '#ff8a3d'); c.setLineDash([6, 5]); c.beginPath(); c.moveTo(left, y(target)); c.lineTo(w - right, y(target)); c.stroke(); c.setLineDash([]);
    if (this.points.length < 2) {
      c.fillStyle = text; c.textAlign = 'center'; c.fillText('Biểu đồ cao độ sẽ hiển thị khi nghe thấy giọng hát…', left + pw / 2, top + ph / 2); return;
    }
    var endT = Math.max(5000, this.points[this.points.length - 1].t);
    c.strokeStyle = css('--primary', '#6d4aff'); c.lineWidth = 2.5; c.beginPath(); var started = false, prev = null;
    this.points.forEach(function (p) {
      var x = left + (p.t / endT) * pw;
      if (p.f === null) { started = false; prev = null; return; }
      if (!started) { c.moveTo(x, y(p.f)); started = true; } else {
        if (prev) {
          var mx = (prev.t + p.t) / 2 / endT * pw + left;
          c.bezierCurveTo(mx, y(prev.f), mx, y(p.f), x, y(p.f));
        } else c.lineTo(x, y(p.f));
      }
      prev = p;
    });
    c.stroke();
    c.fillStyle = text; c.textAlign = 'center'; c.font = '11px system-ui, sans-serif';
    for (var s = 0; s <= 5; s++) c.fillText((endT * s / 5000).toFixed(0) + 's', left + pw * s / 5, h - 8);
  };

  var resizeTimer;
  global.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      document.querySelectorAll('.pitch-chart').forEach(function (cv) { if (cv._pitchChart) cv._pitchChart.resize(); });
    }, 120);
  });
  document.addEventListener('themechange', function () {
    document.querySelectorAll('.pitch-chart').forEach(function (cv) { if (cv._pitchChart) cv._pitchChart.draw(); });
  });
  global.PitchChart = PitchChart;
})(window);

/* =====================================================
   MelodEdu – Biểu đồ nhỏ bằng Canvas (không dùng thư viện ngoài)
   Charts.bar(canvas, { labels, series:[{name, values, color}], max, unit })
   Charts.doughnut(canvas, { labels, values, colors, centerText })
   ===================================================== */
(function (global) {
  'use strict';
  var registry = [];
  function css(name, fb) { var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fb; }
  function palette() { return [css('--primary', '#6d4aff'), css('--accent', '#ff8a3d'), css('--success', '#16a34a'), css('--info', '#0369a1'), css('--danger', '#dc2626'), '#9333ea']; }
  function setup(canvas) {
    var W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return null;
    var dpr = global.devicePixelRatio || 1; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    var ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    return { ctx: ctx, W: W, H: H };
  }
  function track(canvas, fn, cfg) { canvas._chart = { fn: fn, cfg: cfg }; if (registry.indexOf(canvas) < 0) registry.push(canvas); }
  function alt(canvas, text) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', text); }

  function bar(canvas, cfg) {
    track(canvas, bar, cfg);
    var s = setup(canvas); if (!s) return; var ctx = s.ctx, W = s.W, H = s.H, pal = palette();
    var series = cfg.series, labels = cfg.labels, n = labels.length;
    var max = cfg.max || Math.max.apply(null, [1].concat.apply([], series.map(function (x) { return x.values; })));
    var step = max <= 10 ? 2 : Math.pow(10, Math.floor(Math.log10(max))) * (max / Math.pow(10, Math.floor(Math.log10(max))) > 5 ? 2 : 1);
    max = Math.ceil(max / step) * step;
    var L = 38, R = 8, T = 12, B = 36, pw = W - L - R, ph = H - T - B;
    ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = css('--muted', '#777'); ctx.strokeStyle = css('--border', '#ddd'); ctx.lineWidth = 1;
    for (var v = 0; v <= max + .001; v += step) {
      var y = T + ph - (v / max) * ph; ctx.beginPath(); ctx.moveTo(L, y + .5); ctx.lineTo(W - R, y + .5); ctx.stroke(); ctx.fillText(String(v), L - 6, y + 4);
    }
    var gw = pw / n, bw = Math.min(46, (gw * .72) / series.length);
    labels.forEach(function (lab, i) {
      var gx = L + i * gw + (gw - bw * series.length) / 2;
      series.forEach(function (se, j) {
        var val = se.values[i] || 0, bh = (val / max) * ph, x = gx + j * bw, y2 = T + ph - bh;
        ctx.fillStyle = se.color || pal[j % pal.length];
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x + 1, y2, bw - 2, bh, [5, 5, 0, 0]); else ctx.rect(x + 1, y2, bw - 2, bh); ctx.fill();
        if (bw > 18 && val > 0) { ctx.fillStyle = css('--text', '#222'); ctx.textAlign = 'center'; ctx.font = '700 11px system-ui, sans-serif'; ctx.fillText(String(Math.round(val * 10) / 10) + (cfg.unit || ''), x + bw / 2, y2 - 4); }
      });
      ctx.fillStyle = css('--muted', '#777'); ctx.textAlign = 'center'; ctx.font = '12px system-ui, sans-serif';
      var t = String(lab); var maxc = Math.max(5, Math.floor(gw / 7)); if (t.length > maxc) t = t.slice(0, maxc - 1) + '…';
      ctx.fillText(t, L + i * gw + gw / 2, H - 14);
    });
    alt(canvas, (cfg.title || 'Biểu đồ cột') + ': ' + labels.map(function (l, i) { return l + ' ' + series.map(function (se) { return se.values[i] || 0; }).join('/'); }).join('; '));
  }

  function doughnut(canvas, cfg) {
    track(canvas, doughnut, cfg);
    var s = setup(canvas); if (!s) return; var ctx = s.ctx, W = s.W, H = s.H, pal = cfg.colors || palette();
    var total = cfg.values.reduce(function (a, b) { return a + b; }, 0), r = Math.min(W, H) / 2 - 8, cx = W / 2, cy = H / 2, a0 = -Math.PI / 2;
    if (!total) { ctx.fillStyle = css('--muted', '#777'); ctx.textAlign = 'center'; ctx.font = '14px system-ui'; ctx.fillText('Chưa có dữ liệu', cx, cy); alt(canvas, 'Biểu đồ trống'); return; }
    cfg.values.forEach(function (v, i) {
      var a1 = a0 + (v / total) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath();
      ctx.fillStyle = pal[i % pal.length]; ctx.fill(); a0 = a1;
    });
    ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(cx, cy, r * .6, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = css('--text', '#222'); ctx.textAlign = 'center'; ctx.font = '800 26px system-ui, sans-serif'; ctx.fillText(cfg.centerText !== undefined ? cfg.centerText : String(total), cx, cy + 4);
    ctx.font = '12px system-ui'; ctx.fillStyle = css('--muted', '#777'); ctx.fillText(cfg.centerLabel || 'tổng', cx, cy + 22);
    alt(canvas, (cfg.title || 'Biểu đồ tròn') + ': ' + cfg.labels.map(function (l, i) { return l + ' ' + cfg.values[i]; }).join('; '));
  }

  /** Chú giải HTML đi kèm biểu đồ */
  function legend(el, labels, colors) {
    var defaults = palette(), pal = colors || defaults;
    el.innerHTML = labels.map(function (l, i) { return '<span><i class="legend-tone-' + Math.max(0, defaults.indexOf(pal[i % pal.length])) + '"></i>' + String(l).replace(/</g, '&lt;') + '</span>'; }).join('');
  }

  var t; global.addEventListener('resize', function () {
    clearTimeout(t); t = setTimeout(function () {
      registry = registry.filter(function (c) { return document.body.contains(c); });
      registry.forEach(function (c) { c._chart.fn(c, c._chart.cfg); });
    }, 120);
  });
  document.addEventListener('themechange', function () {
    registry.filter(function (c) { return document.body.contains(c); }).forEach(function (c) { c._chart.fn(c, c._chart.cfg); });
  });
  global.Charts = { bar: bar, doughnut: doughnut, legend: legend, palette: palette };
})(window);

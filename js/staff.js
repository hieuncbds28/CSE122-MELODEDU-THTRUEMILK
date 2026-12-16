/* =====================================================
   MelodEdu – Vẽ khuông nhạc bằng Canvas
   Staff.draw(canvas, notes, {highlight, played, labels, beats, emptyText})
   Ý tưởng cốt lõi: mỗi nốt có "bậc" (step) = octave*7 + chỉ số chữ cái (C=0..B=6).
   Dòng kẻ dưới cùng của khuông Sol là E4 (step 30); mỗi bậc cao hơn = nửa khoảng cách dòng.
   y = yBottomLine - (step - 30) * (spacing / 2)
   ===================================================== */
(function (global) {
  'use strict';
  var LI = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  var registry = [];

  function parse(n) {
    var m = /^([A-G])(#|b)?(\d)$/.exec(n);
    if (!m) return { step: 30, acc: '' };
    return { step: (+m[3]) * 7 + LI[m[1]], acc: m[2] || '' };
  }
  function css(name, fb) { var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fb; }
  function baseOf(d) {
    if (d >= 4) return { v: 4, dot: false };
    if (d >= 3) return { v: 2, dot: true };
    if (d >= 2) return { v: 2, dot: false };
    if (d >= 1.5) return { v: 1, dot: true };
    if (d >= 1) return { v: 1, dot: false };
    if (d >= 0.75) return { v: 0.5, dot: true };
    return { v: 0.5, dot: false };
  }

  /** Khóa Sol vẽ bằng đường cong Bézier (đơn vị u = khoảng cách giữa hai dòng kẻ, gốc ở dòng Sol) */
  function drawClef(ctx, x, yG, u, color) {
    ctx.save(); ctx.translate(x, yG); ctx.scale(u, u);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 0.34; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0.55, -4.15);
    ctx.bezierCurveTo(1.75, -3.5, 1.55, -1.75, 0.15, -1.0);   // thùy trên bên phải
    ctx.bezierCurveTo(-1.55, -0.05, -1.35, 1.55, 0.4, 1.5);    // bụng trái
    ctx.bezierCurveTo(1.65, 1.42, 1.5, -0.55, 0.25, -0.55);    // lên bên phải
    ctx.bezierCurveTo(-0.55, -0.55, -0.5, 0.5, 0.2, 0.5);      // xoáy nhỏ ở giữa
    ctx.stroke();
    ctx.beginPath();                                           // thân khóa
    ctx.moveTo(0.55, -4.15); ctx.bezierCurveTo(0.5, -2.2, 0.35, 0.8, 0.3, 2.5);
    ctx.bezierCurveTo(0.28, 3.55, -0.85, 3.55, -0.8, 2.75);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(-0.8, 2.8, 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawSharp(ctx, x, y, sp, color, flat) {
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.3;
    if (flat) {
      ctx.beginPath(); ctx.moveTo(x - 2, y - sp * 1.5); ctx.lineTo(x - 2, y + sp * .5);
      ctx.moveTo(x - 2, y + sp * .5); ctx.bezierCurveTo(x + 6, y - sp * .1, x + 5, y - sp * .9, x - 2, y - sp * .3); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(x - 2.2, y - sp * 1.05); ctx.lineTo(x - 2.2, y + sp * 1.2);
      ctx.moveTo(x + 2.2, y - sp * 1.2); ctx.lineTo(x + 2.2, y + sp * 1.05);
      ctx.stroke(); ctx.lineWidth = 2.2; ctx.beginPath();
      ctx.moveTo(x - 4.5, y - sp * .25); ctx.lineTo(x + 4.5, y - sp * .6);
      ctx.moveTo(x - 4.5, y + sp * .6); ctx.lineTo(x + 4.5, y + sp * .25); ctx.stroke();
    }
    ctx.restore();
  }

  function draw(canvas, notes, opts) {
    opts = opts || {};
    canvas._staff = { notes: notes, opts: opts };
    if (registry.indexOf(canvas) < 0) registry.push(canvas);
    var W = canvas.clientWidth;
    if (!W) return null;                                    // đang bị ẩn (tab khác) -> vẽ lại khi hiện
    var seq = (notes || []).map(function (x) { return typeof x === 'string' ? { n: x, d: 1 } : x; });
    var sp = opts.spacing || 10, half = sp / 2;
    var topPad = 46, staffH = 4 * sp, botPad = opts.labels === false ? 40 : 58, sysH = topPad + staffH + botPad;
    var left = 62, right = 16, usable = Math.max(120, W - left - right);
    var ink = css('--text', '#1d1a2b'), lineCol = css('--muted', '#777'), hi = css('--accent', '#ff8a3d'),
      played = css('--success', '#16a34a'), cur = css('--primary', '#6d4aff'), surf = css('--surface', '#fff');

    // --- bố cục: chia vào các hàng (system) ---
    var items = [], systems = [[]], x = 0, beatAcc = 0;
    seq.forEach(function (s, i) {
      var p = parse(s.n || 'E4'), wi = 36 + 9 * Math.min(s.d || 1, 4) + (p.acc ? 12 : 0);
      var bar = false;
      beatAcc += s.d || 1;
      if (opts.beats && Math.abs(beatAcc / opts.beats - Math.round(beatAcc / opts.beats)) < 0.001) bar = true;
      var cur0 = systems[systems.length - 1];
      if (x + wi > usable && cur0.length) { systems.push([]); x = 0; cur0 = systems[systems.length - 1]; }
      var it = { i: i, s: s, p: p, x: x + wi / 2 + (p.acc ? 6 : 0), w: wi, bar: bar, sys: systems.length - 1 };
      cur0.push(it); items.push(it); x += wi + (bar ? 10 : 0);
    });
    var H = systems.length * sysH + 6;
    if (canvas._h !== H) { canvas.style.height = H + 'px'; canvas._h = H; }
    var dpr = global.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    var ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);

    systems.forEach(function (row, si) {
      var top = si * sysH + topPad, yB = top + staffH;       // yB: dòng kẻ dưới cùng (E4)
      ctx.strokeStyle = lineCol; ctx.globalAlpha = .75; ctx.lineWidth = 1;
      for (var l = 0; l < 5; l++) { ctx.beginPath(); ctx.moveTo(10, top + l * sp + .5); ctx.lineTo(W - right + 6, top + l * sp + .5); ctx.stroke(); }
      ctx.globalAlpha = 1;
      drawClef(ctx, 30, yB - sp, sp, ink);
      ctx.fillStyle = ink; ctx.strokeStyle = ink;
      row.forEach(function (it) {
        var nx = left + it.x, step = it.p.step, ny = yB - (step - 30) * half;
        var state = (opts.highlight === it.i || (Array.isArray(opts.highlight) && opts.highlight.indexOf(it.i) >= 0)) ? 'hi'
          : (opts.played && opts.played.indexOf(it.i) >= 0) ? 'played' : 'ink';
        var col = state === 'hi' ? hi : state === 'played' ? played : ink;
        var rx = sp * .64, ry = sp * .46, big = state === 'hi' ? 1.18 : 1;
        // dòng kẻ phụ
        ctx.strokeStyle = lineCol; ctx.lineWidth = 1.2;
        if (step <= 28) for (var s2 = 28; s2 >= step; s2 -= 2) { var ly = yB - (s2 - 30) * half; ctx.beginPath(); ctx.moveTo(nx - rx - 4, ly); ctx.lineTo(nx + rx + 4, ly); ctx.stroke(); }
        if (step >= 40) for (var s3 = 40; s3 <= step; s3 += 2) { var ly2 = yB - (s3 - 30) * half; ctx.beginPath(); ctx.moveTo(nx - rx - 4, ly2); ctx.lineTo(nx + rx + 4, ly2); ctx.stroke(); }
        var b = baseOf(it.s.d || 1);
        if (it.s.n) {
          if (it.p.acc) drawSharp(ctx, nx - rx - 9, ny, sp, col, it.p.acc === 'b');
          if (state === 'hi') { ctx.fillStyle = hi; ctx.globalAlpha = .18; ctx.beginPath(); ctx.arc(nx, ny, sp * 1.5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
          ctx.save(); ctx.translate(nx, ny); ctx.rotate(-0.3); ctx.beginPath(); ctx.ellipse(0, 0, rx * big, ry * big, 0, 0, Math.PI * 2);
          if (b.v >= 2) { ctx.fillStyle = surf; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke(); }
          else { ctx.fillStyle = col; ctx.fill(); }
          ctx.restore();
          if (b.v < 4) {
            var up = step < 34; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath();
            var sx = up ? nx + rx - 1 : nx - rx + 1, ey = up ? ny - sp * 3.4 : ny + sp * 3.4;
            ctx.moveTo(sx, ny); ctx.lineTo(sx, ey); ctx.stroke();
            if (b.v <= 0.5) { ctx.beginPath(); ctx.moveTo(sx, ey); ctx.bezierCurveTo(sx + (up ? 9 : 9), ey + (up ? 6 : -6), sx + 8, ey + (up ? 13 : -13), sx + 4, ey + (up ? 17 : -17)); ctx.stroke(); }
          }
          if (b.dot) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(nx + rx + 6, ny - (step % 2 === 0 ? half * .6 : 0), 1.8, 0, Math.PI * 2); ctx.fill(); }
        } else { // dấu lặng
          ctx.fillStyle = ink; ctx.fillRect(nx - 7, yB - 2 * sp - 3, 14, 5);
        }
        if (opts.labels !== false && it.s.n) {
          ctx.fillStyle = state === 'hi' ? hi : css('--muted', '#666'); ctx.font = (state === 'hi' ? '700 ' : '600 ') + '12px system-ui, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(global.MelodAudio ? global.MelodAudio.label(it.s.n) : it.s.n, nx, yB + 46);
        }
        if (it.bar) { var bx = left + it.x + it.w / 2 + 5; ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(bx, top); ctx.lineTo(bx, yB); ctx.stroke(); }
      });
      if (si === systems.length - 1 && seq.length && opts.endBar !== false) {
        var last = row[row.length - 1], ex = Math.min(W - right, left + last.x + last.w / 2 + (last.bar ? 15 : 8));
        ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(ex - 5, top); ctx.lineTo(ex - 5, yB); ctx.stroke();
        ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(ex, top); ctx.lineTo(ex, yB); ctx.stroke();
      }
    });
    if (!seq.length) {
      ctx.fillStyle = css('--muted', '#777'); ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(opts.emptyText || 'Chưa có nốt nào – hãy nhấn phím đàn.', left, topPad - 18);
    }
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', opts.ariaLabel || (seq.length ? 'Khuông nhạc: ' + seq.filter(function (s) { return s.n; }).map(function (s) { return s.n; }).join(', ') : 'Khuông nhạc trống'));
    return items;
  }

  function redrawAll() {
    registry = registry.filter(function (c) { return document.body.contains(c); });
    registry.forEach(function (c) { if (c._staff) draw(c, c._staff.notes, c._staff.opts); });
  }
  var t; global.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(redrawAll, 120); });

  global.Staff = { draw: draw, redrawAll: redrawAll, parse: parse };
})(window);

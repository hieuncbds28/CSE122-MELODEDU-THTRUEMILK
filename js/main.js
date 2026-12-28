/* =====================================================
   MelodEdu – App core: bố cục dùng chung, điều hướng theo vai trò, tiện ích UI
   Mỗi trang chỉ cần: <body data-layout="app|public" data-roles="student" data-title="...">
   rồi dùng App.ready(user => { ... }) trong js/modules/<trang>.js
   ===================================================== */
(function (global) {
  'use strict';
  const inPages = /\/pages\/[^/]*$/.test(location.pathname);
  const ROOT = inPages ? '../' : './';
  const curFile = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
  const href = f => (f === 'index.html' ? ROOT + 'index.html' : (inPages ? '' : 'pages/') + f);
  const ROLE_LABEL = { visitor: 'Khách', student: 'Học sinh', teacher: 'Giáo viên', admin: 'Quản trị viên' };

  const NAV = {
    student: [
      { f: 'student-dashboard.html', ico: '🏠', t: 'Tổng quan' }, { sep: 'Học tập' },
      { f: 'student-note-piano.html', ico: '🎹', t: 'Bàn phím nốt nhạc' },
      { f: 'student-listening-test.html', ico: '🎧', t: 'Luyện nghe & nhịp' },
      { f: 'student-song-library.html', ico: '🎼', t: 'Thư viện bài hát' }],
    teacher: [
      { f: 'teacher-dashboard.html', ico: '🏠', t: 'Tổng quan' }, { sep: 'Soạn bài' },
      { f: 'teacher-theory-manage.html', ico: '📘', t: 'Bài giảng nhạc lý' },
      { f: 'teacher-song-manage.html', ico: '🎵', t: 'Quản lý bài hát' },
      { f: 'teacher-exam-manage.html', ico: '📝', t: 'Đề luyện nghe' }, { sep: 'Đánh giá' },
      { f: 'teacher-listening-grading.html', ico: '✅', t: 'Chấm bài nghe' },
      { f: 'teacher-class-analysis.html', ico: '📊', t: 'Phân tích lớp' }],
    admin: [
      { f: 'admin-dashboard.html', ico: '🏠', t: 'Tổng quan' }, { sep: 'Quản trị' },
      { f: 'admin-user-management.html', ico: '👥', t: 'Người dùng & lớp' },
      { f: 'admin-catalog-config.html', ico: '🗂️', t: 'Cấu hình thư viện' }]
  };
  const COMMON = [
    { f: 'notifications.html', ico: '🔔', t: 'Thông báo' }, { f: 'profile.html', ico: '👤', t: 'Hồ sơ' }, { f: 'settings.html', ico: '⚙️', t: 'Cài đặt' }];
  const PUBLIC_NAV = [
    { f: 'index.html', t: 'Trang chủ' }, { f: 'visitor-music-overview.html', t: 'Khóa học' },
    { f: 'visitor-song-preview.html', t: 'Nghe thử' }, { f: 'visitor-music-feedback.html', t: 'Góp ý' }];

  const STATUS = {
    active: ['Đang hoạt động', 'success'], disabled: ['Vô hiệu hóa', 'danger'], archived: ['Lưu trữ', ''], pending: ['Đang chờ', 'warn'],
    graded: ['Hoàn thành', 'success'], rejected: ['Bị từ chối', 'danger'], canceled: ['Đã hủy', ''], draft: ['Bản nháp', 'warn'],
    published: ['Đã xuất bản', 'success'], new: ['Mới', 'info'], seen: ['Đã xem', 'primary'], done: ['Đã xử lý', 'success']
  };

  const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

  const App = { user: null, ok: false, _done: false, _q: [], ROLE_LABEL, href, esc, $, $$, el, STATUS, ROOT, curFile };

  App.ready = cb => { if (App._done) { if (App.ok) cb(App.user); } else App._q.push(cb); };
  App.go = f => { location.href = href(f); };
  App.qs = name => new URLSearchParams(location.search).get(name);

  // ---------------- Theme ----------------
  function applyTheme() {
    let t = Settings.get().theme;
    if (t === 'system') t = global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
  }
  App.applyTheme = applyTheme;
  App.toggleTheme = () => {
    const cur = document.documentElement.getAttribute('data-theme');
    Settings.set({ theme: cur === 'dark' ? 'light' : 'dark' }); applyTheme();
    if (global.Staff) Staff.redrawAll();
    document.dispatchEvent(new Event('themechange'));
    $$('[data-theme-btn]').forEach(b => { b.textContent = Settings.get().theme === 'dark' ? '☀️' : '🌙'; });
  };

  // ---------------- Formatters & helpers ----------------
  App.fmtDate = (iso, withTime) => {
    if (!iso) return '—'; const d = new Date(iso); if (isNaN(d)) return '—';
    const p = n => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}` + (withTime === false ? '' : ` ${p(d.getHours())}:${p(d.getMinutes())}`);
  };
  App.timeAgo = iso => {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (isNaN(s)) return ''; if (s < 60) return 'vừa xong'; if (s < 3600) return Math.floor(s / 60) + ' phút trước';
    if (s < 86400) return Math.floor(s / 3600) + ' giờ trước'; if (s < 86400 * 30) return Math.floor(s / 86400) + ' ngày trước'; return App.fmtDate(iso, false);
  };
  App.badge = (status, labelOverride) => { const [t, c] = STATUS[status] || [status, '']; return `<span class="badge ${c ? 'badge-' + c : ''}">${esc(labelOverride || t)}</span>`; };
  App.initials = name => String(name || '?').trim().split(/\s+/).slice(-2).map(w => w[0]).join('').toUpperCase();
  const avatarColors = ['#6d4aff', '#ff8a3d', '#0ea5a4', '#e11d74', '#2563eb', '#16a34a', '#9333ea', '#d97706'];
  App.avatar = (u, cls) => {
    const color = Math.max(0, avatarColors.indexOf(u?.avatarColor));
    return `<span class="avatar avatar-tone-${color} ${cls || ''}" aria-hidden="true">${esc(App.initials(u && u.name))}</span>`;
  };
  App.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms || 250); }; };
  App.avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  App.round1 = n => Math.round(n * 10) / 10;
  App.byId = list => Object.fromEntries(list.map(x => [x.id, x]));
  App.download = (filename, text, mime) => {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' }); const a = el('a'); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 500);
  };
  App.scoreOf = s => (s.teacherScore !== null && s.teacherScore !== undefined ? s.teacherScore : s.autoScore);
  App.KIND_LABEL = { pitch: 'Nốt đơn', interval: 'Quãng', rhythm: 'Trường độ', melody: 'Giai điệu', tap: 'Gõ nhịp' };
  App.TOPIC_LABEL = { note: 'Nốt nhạc', interval: 'Quãng', rhythm: 'Nhịp – trường độ', symbol: 'Ký hiệu' };

  // ---------------- Nhật ký luyện tập (LocalStorage, theo người dùng) ----------------
  const pKey = id => 'melodedu_practice_' + id;
  const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  App.logPractice = (kind, n) => {
    if (!App.user) return; try {
      const data = JSON.parse(localStorage.getItem(pKey(App.user.id)) || '{}'); const k = dayKey(new Date());
      data[k] = data[k] || {}; data[k][kind] = (data[k][kind] || 0) + (n || 1); localStorage.setItem(pKey(App.user.id), JSON.stringify(data));
    } catch (e) { /* bỏ qua */ }
  };
  App.practiceStats = id => {
    let data = {}; try { data = JSON.parse(localStorage.getItem(pKey(id)) || '{}'); } catch (e) { }
    let streak = 0; const d = new Date(); if (!data[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (data[dayKey(d)]) { streak++; d.setDate(d.getDate() - 1); }
    const total = Object.values(data).reduce((a, o) => a + Object.values(o).reduce((x, y) => x + y, 0), 0);
    const today = Object.values(data[dayKey(new Date())] || {}).reduce((x, y) => x + y, 0);
    return { streak, total, today };
  };

  // ---------------- Toast ----------------
  App.toast = (msg, type) => {
    let box = $('.toasts'); if (!box) { box = el('div', 'toasts'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const t = el('div', 'toast toast-' + (type || 'info')); t.textContent = msg; box.appendChild(t);
    setTimeout(() => { t.classList.add('toast-out'); setTimeout(() => t.remove(), 320); }, type === 'error' ? 5200 : 3200);
  };

  // ---------------- Modal ----------------
  App.modal = o => {
    const prev = document.activeElement;
    const bd = el('div', 'modal-backdrop');
    bd.innerHTML = `<div class="modal ${o.size === 'lg' ? 'modal-lg' : ''}" role="dialog" aria-modal="true" aria-labelledby="mdlTitle">
      <div class="modal-head"><h2 id="mdlTitle"></h2><button class="btn btn-ghost btn-icon" type="button" aria-label="Đóng hộp thoại" data-close>✕</button></div>
      <div class="modal-body"></div><div class="modal-foot"></div></div>`;
    $('#mdlTitle', bd).textContent = o.title || '';
    const body = $('.modal-body', bd), foot = $('.modal-foot', bd);
    if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.appendChild(o.body);
    if (o.foot) { if (typeof o.foot === 'string') foot.innerHTML = o.foot; else foot.appendChild(o.foot); } else foot.remove();
    document.body.appendChild(bd); document.body.classList.add('modal-open');
    let closed = false;
    const close = () => {
      if (closed) return; closed = true; document.removeEventListener('keydown', onKey); bd.remove();
      if (!$('.modal-backdrop')) document.body.classList.remove('modal-open'); if (prev && prev.focus) prev.focus(); if (o.onClose) o.onClose();
    };
    function onKey(e) {
      if (bd !== $$('.modal-backdrop').pop()) return;
      if (e.key === 'Escape' && !o.persistent) { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        const f = $$('button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', bd).filter(x => x.offsetParent !== null);
        if (!f.length) return; const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey);
    bd.addEventListener('mousedown', e => { if (e.target === bd && !o.persistent) close(); });
    $('[data-close]', bd).addEventListener('click', close);
    $$('[data-cancel]', bd).forEach(b => b.addEventListener('click', close));
    const focusEl = $('input:not([type=hidden]),select,textarea', body) || $('.btn-primary', foot) || $('[data-close]', bd); if (focusEl) setTimeout(() => focusEl.focus(), 30);
    return { el: bd, body, foot, close };
  };

  App.confirm = o => new Promise(resolve => {
    if (typeof o === 'string') o = { message: o };
    let result = false;
    const m = App.modal({
      title: o.title || 'Xác nhận', body: `<p>${o.message || ''}</p>`,
      foot: `<button class="btn" type="button" data-cancel>${esc(o.cancelLabel || 'Hủy')}</button><button class="btn ${o.danger ? 'btn-danger' : 'btn-primary'}" type="button" data-ok>${esc(o.okLabel || 'Đồng ý')}</button>`,
      onClose: () => resolve(result)
    });
    $('[data-ok]', m.el).addEventListener('click', () => { result = true; m.close(); });
  });

  // ---------------- Form: render + validate ----------------
  const FIELD_ID = n => 'f_' + n;
  function fieldHTML(f, v) {
    const id = FIELD_ID(f.name), req = f.required ? '<span class="req" aria-hidden="true"> *</span>' : '';
    const common = `id="${id}" name="${f.name}" ${f.required ? 'required aria-required="true"' : ''} aria-describedby="e_${f.name}${f.help ? ' h_' + f.name : ''}"`;
    let input;
    const val = v === undefined || v === null ? (f.default !== undefined ? f.default : '') : v;
    if (f.type === 'textarea') input = `<textarea ${common} rows="${f.rows || 4}" placeholder="${esc(f.placeholder || '')}" ${f.maxLength ? 'maxlength="' + f.maxLength + '"' : ''}>${esc(val)}</textarea>`;
    else if (f.type === 'select') input = `<select ${common}>${(f.options || []).map(o => { o = typeof o === 'object' ? o : { value: o, label: o }; return `<option value="${esc(o.value)}" ${String(o.value) === String(val) ? 'selected' : ''}>${esc(o.label)}</option>`; }).join('')}</select>`;
    else if (f.type === 'checkbox') return `<div class="field check${f.full ? ' field-wide' : ''}"><input type="checkbox" ${common} ${val ? 'checked' : ''}><label for="${id}">${esc(f.label)}</label><span class="field-error" id="e_${f.name}" role="alert"></span></div>`;
    else input = `<input ${common} type="${f.type || 'text'}" value="${esc(val)}" placeholder="${esc(f.placeholder || '')}" ${f.min !== undefined ? 'min="' + f.min + '"' : ''} ${f.max !== undefined ? 'max="' + f.max + '"' : ''} ${f.step ? 'step="' + f.step + '"' : ''} ${f.autocomplete ? 'autocomplete="' + f.autocomplete + '"' : ''} ${f.maxLength ? 'maxlength="' + f.maxLength + '"' : ''}>`;
    return `<div class="field${(f.full || f.type === 'textarea') ? ' field-wide' : ''}"><label for="${id}">${esc(f.label)}${req}</label>${input}${f.help ? `<span class="field-help" id="h_${f.name}">${esc(f.help)}</span>` : ''}<span class="field-error" id="e_${f.name}" role="alert"></span></div>`;
  }
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /** Kiểm tra form theo rules {name:{label,required,minLength,maxLength,email,min,max,pattern,patternMsg,match,validate(v,all)}} */
  App.checkForm = (form, rules) => {
    const values = {}; let first = null, ok = true;
    const read = n => { const e = form.elements[n]; if (!e) return undefined; return e.type === 'checkbox' ? e.checked : String(e.value).trim(); };
    Object.keys(rules).forEach(n => { values[n] = read(n); });
    Object.keys(rules).forEach(n => {
      const r = rules[n], e = form.elements[n]; if (!e) return; const v = values[n], label = r.label || n; let msg = '';
      const empty = v === '' || v === false || v === undefined;
      if (r.required && empty) msg = r.requiredMsg || (e.type === 'checkbox' ? `Bạn cần đồng ý: ${label}.` : `${label} không được để trống.`);
      else if (!empty && typeof v === 'string') {
        if (r.minLength && v.length < r.minLength) msg = `${label} cần ít nhất ${r.minLength} ký tự.`;
        else if (r.maxLength && v.length > r.maxLength) msg = `${label} tối đa ${r.maxLength} ký tự.`;
        else if ((r.email || e.type === 'email') && !EMAIL_RE.test(v)) msg = 'Email không hợp lệ (ví dụ: ten@truong.edu.vn).';
        else if (r.pattern && !r.pattern.test(v)) msg = r.patternMsg || `${label} không đúng định dạng.`;
        else if (e.type === 'number') {
          const num = Number(v);
          if (isNaN(num)) msg = `${label} phải là số.`;
          else if (r.min !== undefined && num < r.min || r.max !== undefined && num > r.max) msg = `${label} phải trong khoảng ${r.min} – ${r.max}.`;
        } else if (r.match && values[r.match] !== v) msg = r.matchMsg || `${label} không khớp.`;
      }
      if (!msg && r.validate) msg = r.validate(v, values) || '';
      const field = e.closest('.field') || e.parentElement; let err = $('.field-error', field);
      if (!err) { err = el('span', 'field-error'); err.setAttribute('role', 'alert'); field.appendChild(err); }
      err.textContent = msg; field.classList.toggle('invalid', !!msg); e.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) { ok = false; if (!first) first = e; }
    });
    if (first) first.focus();
    if (!ok) return null;
    Object.keys(values).forEach(n => { const e = form.elements[n]; if (e && e.type === 'number' && values[n] !== '') values[n] = Number(values[n]); });
    return values;
  };
  /** Xóa lỗi của ô khi người dùng gõ lại */
  App.liveClear = form => form.addEventListener('input', e => {
    const f = e.target.closest && e.target.closest('.field'); if (!f) return; f.classList.remove('invalid'); const er = $('.field-error', f); if (er) er.textContent = ''; e.target.removeAttribute('aria-invalid');
  });
  App.readForm = (form, fields) => {
    const v = {}; fields.forEach(f => { const e = form.elements[f.name]; if (!e) return; v[f.name] = e.type === 'checkbox' ? e.checked : (e.type === 'number' && e.value !== '' ? Number(e.value) : String(e.value).trim()); }); return v;
  };
  App.setBusy = (btn, busy, text) => {
    if (!btn) return; if (busy) { btn.dataset.old = btn.innerHTML; btn.disabled = true; if (text) btn.textContent = text; } else { btn.disabled = false; if (btn.dataset.old) btn.innerHTML = btn.dataset.old; }
  };

  /**
   * Hộp thoại biểu mẫu tái sử dụng cho mọi trang CRUD.
   * await App.formModal({title, fields:[{name,label,type,required,...}], values, onSubmit: async vals => result})
   * Trả về kết quả onSubmit khi lưu thành công, hoặc null nếu người dùng hủy.
   */
  App.formModal = o => new Promise(resolve => {
    const fields = o.fields, vals = o.values || {}; let done = false;
    const rules = {}; fields.forEach(f => { rules[f.name] = { label: f.label, required: f.required, minLength: f.minLength, maxLength: f.maxLength, email: f.type === 'email', min: f.min, max: f.max, pattern: f.pattern, patternMsg: f.patternMsg, match: f.match, validate: f.validate }; });
    const fid = 'mf' + (App._mf = (App._mf || 0) + 1), errId = fid + 'Err';
    const html = `<form novalidate id="${fid}">${o.intro ? `<p class="muted">${o.intro}</p>` : ''}<div class="form-grid">${fields.map(f => fieldHTML(f, vals[f.name])).join('')}</div>${o.extraHTML || ''}<div class="alert alert-error hidden" id="${errId}" role="alert"></div></form>`;
    const m = App.modal({
      title: o.title, body: html, size: o.size, persistent: !!o.persistent,
      foot: `<button class="btn" type="button" data-cancel>Hủy</button><button class="btn btn-primary" type="submit" form="${fid}">${esc(o.submitLabel || 'Lưu')}</button>`,
      onClose: () => { if (!done) resolve(null); }
    });
    const form = $('#' + fid, m.el), submit = $('[type=submit]', m.el), err = $('#' + errId, m.el);
    App.liveClear(form);
    if (o.onInput) form.addEventListener('input', () => o.onInput(App.readForm(form, fields), form));
    if (o.afterRender) o.afterRender(form, m);
    form.addEventListener('submit', e => {
      e.preventDefault(); err.classList.add('hidden');
      const values = App.checkForm(form, rules); if (!values) return;
      App.setBusy(submit, true, 'Đang lưu…');
      Promise.resolve().then(() => o.onSubmit(values)).then(r => { done = true; m.close(); resolve(r === undefined ? true : r); })
        .catch(ex => { err.textContent = ex.message || 'Có lỗi xảy ra, vui lòng thử lại.'; err.classList.remove('hidden'); App.setBusy(submit, false); });
    });
  });

  // ---------------- Trạng thái: đang tải / rỗng / lỗi ----------------
  App.state = (target, kind, o) => {
    o = o || {};
    if (kind === 'loading') {
      const n = o.count || 3;
      target.innerHTML = (o.layout === 'rows'
        ? `<div class="stack">${Array.from({ length: n + 2 }, () => '<div class="skeleton skeleton-row"></div>').join('')}</div>`
        : `<div class="grid grid-cards">${Array.from({ length: n }, () => '<div class="skeleton skeleton-card"></div>').join('')}</div>`) + '<span class="sr-only" role="status">Đang tải dữ liệu…</span>';
      target.setAttribute('aria-busy', 'true'); return;
    }
    target.removeAttribute('aria-busy');
    if (kind === 'empty') {
      target.innerHTML = `<div class="state"><div class="state-icon" aria-hidden="true">${o.icon || '📭'}</div><h3>${esc(o.title || 'Chưa có dữ liệu')}</h3><p>${esc(o.text || '')}</p>${o.actionLabel ? `<button class="btn btn-primary" type="button" data-state-act>${esc(o.actionLabel)}</button>` : ''}</div>`;
      const b = $('[data-state-act]', target); if (b && o.onAction) b.addEventListener('click', o.onAction); return;
    }
    if (kind === 'error') {
      target.innerHTML = `<div class="state state-error" role="alert"><div class="state-icon" aria-hidden="true">⚠️</div><h3>Không tải được dữ liệu</h3><p>${esc(o.message || 'Đã xảy ra lỗi không xác định.')}</p><div class="row justify-center"><button class="btn btn-primary" type="button" data-retry>↻ Thử lại</button><a class="btn" href="${href('settings.html')}">Kiểm tra cài đặt</a></div></div>`;
      const b = $('[data-retry]', target); if (b && o.onRetry) b.addEventListener('click', o.onRetry);
    }
  };
  /** Mẫu chuẩn: tải -> (rỗng | lỗi | hiển thị). render(data) tự ghi vào target. */
  App.load = (target, fetcher, render, o) => {
    o = o || {};
    const run = () => {
      App.state(target, 'loading', o);
      return Promise.resolve().then(fetcher).then(data => {
        if (Array.isArray(data) && !data.length && !o.allowEmpty) { App.state(target, 'empty', o.empty || {}); return data; }
        target.removeAttribute('aria-busy'); target.innerHTML = ''; render(data); return data;
      }).catch(err => { console.error(err); App.state(target, 'error', { message: err.message, onRetry: run }); });
    };
    return run();
  };

  // ---------------- Tabs ----------------
  App.tabs = (root, o) => {
    o = o || {}; const tabs = $$('[role="tab"]', root), panels = tabs.map(t => $('#' + t.getAttribute('aria-controls')));
    function select(name, focus) {
      tabs.forEach((t, i) => { const on = t.dataset.tab === name; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; panels[i].hidden = !on; if (on && focus) t.focus(); });
      if (global.Staff) Staff.redrawAll(); if (global.Charts) window.dispatchEvent(new Event('resize'));
      if (o.onChange) o.onChange(name);
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t.dataset.tab));
      t.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); select(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].dataset.tab, true); }
      });
    });
    select(o.initial || tabs[0].dataset.tab); return { select };
  };

  App.pager = (target, total, page, size, onPage) => {
    const pages = Math.max(1, Math.ceil(total / size)); if (total <= size) { target.innerHTML = ''; return; }
    target.innerHTML = `<span class="muted small">Trang ${page}/${pages} · ${total} mục</span><button class="btn btn-sm" ${page <= 1 ? 'disabled' : ''} data-p="${page - 1}">‹ Trước</button><button class="btn btn-sm" ${page >= pages ? 'disabled' : ''} data-p="${page + 1}">Sau ›</button>`;
    $$('[data-p]', target).forEach(b => b.addEventListener('click', () => onPage(+b.dataset.p)));
  };

  /** Phát chuỗi nốt và tô sáng nốt đang chơi trên khuông */
  App.playOnStaff = (canvas, seq, bpm, o) => {
    o = o || {}; const played = []; const base = { labels: o.labels, beats: o.beats };
    Staff.draw(canvas, seq, Object.assign({}, base));
    return MelodAudio.playSequence(seq, bpm, {
      onStep: i => { Staff.draw(canvas, seq, Object.assign({ highlight: i, played: played.slice() }, base)); played.push(i); if (o.onStep) o.onStep(i); },
      onEnd: () => { Staff.draw(canvas, seq, Object.assign({ played: played.slice() }, base)); if (o.onEnd) o.onEnd(false); },
      onStop: () => { Staff.draw(canvas, seq, Object.assign({}, base)); if (o.onEnd) o.onEnd(true); }
    });
  };

  // ---------------- Shell: app (có sidebar) ----------------
  function mountApp(user) {
    const main = $('#main'); if (!main) return;
    const items = (NAV[user.role] || []).concat([{ sep: 'Tài khoản' }], COMMON);
    const nav = items.map(it => it.sep ? `<li class="nav-sep" aria-hidden="true">${esc(it.sep)}</li>`
      : `<li><a class="nav-link" href="${href(it.f)}" ${it.f === curFile ? 'aria-current="page"' : ''}><span class="ico" aria-hidden="true">${it.ico}</span>${esc(it.t)}</a></li>`).join('');
    const skip = el('a', 'skip-link'); skip.href = '#main'; skip.textContent = 'Bỏ qua điều hướng, tới nội dung chính';
    const shell = el('div', 'app');
    shell.innerHTML = `
      <aside class="sidebar" id="sidebar" aria-label="Thanh điều hướng">
        <a class="brand" href="${href(Auth.homeFor(user.role))}"><span class="brand-mark" aria-hidden="true">♪</span>MelodEdu</a>
        <div class="role-chip">${esc(ROLE_LABEL[user.role])}</div>
        <nav aria-label="Menu chính"><ul>${nav}</ul></nav>
        <div class="sidebar-foot">${App.avatar(user)}<div><strong>${esc(user.name)}</strong><span>${esc(ROLE_LABEL[user.role])}</span></div></div>
      </aside>
      <div class="sidebar-backdrop" id="navBackdrop"></div>
      <div class="content-wrap">
        <header class="topbar">
          <button class="btn btn-icon menu-btn" type="button" id="menuBtn" aria-label="Mở menu" aria-controls="sidebar" aria-expanded="false">☰</button>
          <div class="crumb">${esc(document.body.dataset.title || '')}</div>
          <a class="btn btn-icon pos-rel" href="${href('notifications.html')}" aria-label="Thông báo">🔔<span class="badge-dot hidden" id="bellBadge"></span></a>
          <button class="btn btn-icon" type="button" data-theme-btn aria-label="Đổi giao diện sáng/tối">${Settings.get().theme === 'dark' ? '☀️' : '🌙'}</button>
          <div class="user-menu">
            <button class="btn btn-ghost" type="button" id="userBtn" aria-haspopup="true" aria-expanded="false">${App.avatar(user)}<span class="hide-sm">${esc(user.name.split(' ').slice(-1)[0])} ▾</span></button>
            <div class="menu-pop hidden" id="userPop" role="menu">
              <a href="${href('profile.html')}" role="menuitem">👤 Hồ sơ của tôi</a>
              <a href="${href('settings.html')}" role="menuitem">⚙️ Cài đặt</a>
              <button type="button" id="logoutBtn" role="menuitem">🚪 Đăng xuất</button>
            </div>
          </div>
        </header>
      </div>`;
    document.body.insertBefore(skip, document.body.firstChild);
    main.parentNode.insertBefore(shell, main);
    $('.content-wrap', shell).appendChild(main);
    if (!main.classList.contains('content')) main.classList.add('content');
    main.setAttribute('tabindex', '-1');

    const setNav = open => { document.body.classList.toggle('nav-open', open); $('#menuBtn').setAttribute('aria-expanded', open); };
    $('#menuBtn').addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
    $('#navBackdrop').addEventListener('click', () => setNav(false));
    $$('.nav-link', shell).forEach(a => a.addEventListener('click', () => setNav(false)));
    const pop = $('#userPop'), ub = $('#userBtn');
    ub.addEventListener('click', e => { e.stopPropagation(); const show = pop.classList.toggle('hidden') === false; ub.setAttribute('aria-expanded', show); });
    document.addEventListener('click', () => { pop.classList.add('hidden'); ub.setAttribute('aria-expanded', 'false'); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { pop.classList.add('hidden'); setNav(false); } });
    $('#logoutBtn').addEventListener('click', () => { Auth.logout(); App.go('login.html'); });
    $$('[data-theme-btn]').forEach(b => b.addEventListener('click', App.toggleTheme));
    App.refreshBell();
  }
  App.refreshBell = () => {
    if (!App.user) return;
    API.list('notifications', { userId: App.user.id, read: false }, { noSim: true }).then(rows => {
      const b = $('#bellBadge'); if (!b) return; b.textContent = rows.length > 9 ? '9+' : rows.length; b.classList.toggle('hidden', !rows.length);
    }).catch(() => { });
  };

  // ---------------- Shell: public ----------------
  function mountPublic(session) {
    const main = $('#main'); if (!main) return;
    const links = PUBLIC_NAV.map(l => `<a href="${href(l.f)}" ${l.f === curFile ? 'aria-current="page"' : ''}>${esc(l.t)}</a>`).join('');
    const actions = session
      ? `<a class="btn btn-primary btn-sm" href="${href(Auth.homeFor(session.role))}">Vào hệ thống</a><button class="btn btn-sm" type="button" id="pubLogout">Đăng xuất</button>`
      : `<a class="btn btn-sm" href="${href('login.html')}">Đăng nhập</a><a class="btn btn-primary btn-sm" href="${href('register.html')}">Đăng ký</a>`;
    const skip = el('a', 'skip-link'); skip.href = '#main'; skip.textContent = 'Bỏ qua điều hướng, tới nội dung chính';
    const header = el('header', 'pub-header', `<div class="inner"><a class="brand" href="${href('index.html')}"><span class="brand-mark" aria-hidden="true">♪</span>MelodEdu</a><nav class="pub-nav" aria-label="Điều hướng chính">${links}</nav><div class="pub-actions"><button class="btn btn-icon btn-sm" type="button" data-theme-btn aria-label="Đổi giao diện sáng/tối">${Settings.get().theme === 'dark' ? '☀️' : '🌙'}</button>${actions}</div></div>`);
    const footer = el('footer', 'pub-footer', `<p><strong>MelodEdu</strong> – Hệ thống hỗ trợ giảng dạy &amp; học tập môn Âm nhạc · Bài tập lớn CSE122 – Phát triển ứng dụng Web cơ bản</p><p class="small">Dữ liệu chạy trên mock API (LocalStorage / JSON Server). <a href="${href('visitor-music-feedback.html')}">Gửi góp ý</a> · <a href="${href('settings.html')}">Cài đặt</a></p>`);
    document.body.insertBefore(skip, document.body.firstChild);
    main.parentNode.insertBefore(header, main); main.parentNode.insertBefore(footer, main.nextSibling);
    if (!main.classList.contains('pub-main')) main.classList.add('pub-main');
    main.setAttribute('tabindex', '-1');
    $$('[data-theme-btn]').forEach(b => b.addEventListener('click', App.toggleTheme));
    const lo = $('#pubLogout'); if (lo) lo.addEventListener('click', () => { Auth.logout(); location.reload(); });
  }

  // ---------------- Boot ----------------
  function finish(ok) { App.ok = ok; App._done = true; if (ok) App._q.forEach(cb => { try { cb(App.user); } catch (e) { console.error(e); App.toast('Có lỗi khi khởi tạo trang: ' + e.message, 'error'); } }); App._q = []; }
  async function boot() {
    applyTheme();
    const layout = document.body.dataset.layout;
    const roles = (document.body.dataset.roles || '').split(',').filter(Boolean);
    let session = Auth.session();
    if (session && (layout === 'app' || Settings.get().apiMode === 'local')) {
      let user;
      if (Settings.get().apiMode === 'local') {
        user = API.peek('users').find(x => x.id === session.id);
      } else {
        try {
          user = (await API.list('users', { id: session.id }, { noSim: true }))[0];
        } catch (error) {
          App.state(document.querySelector('main'), 'error', {
            message: error.message, onRetry: () => location.reload()
          });
          return finish(false);
        }
      }
      if (!user || user.status !== 'active') {
        Auth.logout();
        session = null;
      } else {
        session = Auth.snapshot(user);
      }
    }
    App.user = session;
    if (layout === 'app') {
      if (!session) { location.replace(href('login.html') + '?next=' + encodeURIComponent(curFile)); return finish(false); }
      if (roles.length && roles.indexOf(session.role) < 0) { location.replace(href('403.html')); return finish(false); }
      mountApp(session);
    } else if (layout === 'public') mountPublic(session);
    finish(true);
  }
  /** Dữ liệu trong phạm vi giáo viên: lớp mình dạy, học sinh của lớp, đề mình tạo và bài nộp liên quan */
  App.teacherData = user => Promise.all([API.list('classes'), API.list('users'), API.list('listeningExams'), API.list('submissions')]).then(([cl, us, ex, sb]) => {
    const myClasses = cl.filter(c => c.teacherId === user.id), cids = myClasses.map(c => c.id);
    const students = us.filter(u => u.role === 'student' && cids.includes(u.classId)), sid = new Set(students.map(s => s.id));
    const myExam = new Set(ex.filter(e => e.createdBy === user.id).map(e => e.id));
    return { classes: cl, myClasses, users: us, students, exams: ex, subs: sb.filter(s => sid.has(s.studentId) || myExam.has(s.examId)) };
  });

  global.App = App;
  boot();
})(window);

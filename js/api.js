/* =====================================================
   MelodEdu – Mock API
   - Chế độ "local" (mặc định): lưu dữ liệu trong LocalStorage, khởi tạo từ js/seed.js (= db.json)
   - Chế độ "server": gọi JSON Server thật (npx json-server --watch db.json --port 3000)
   Mọi hàm đều trả về Promise để mô phỏng độ trễ mạng, trạng thái tải và lỗi.
   Có thể ép trạng thái để demo bằng tham số URL:  ?simulate=error | empty | slow
   ===================================================== */
(function (global) {
  'use strict';
  var DB_KEY = 'melodedu_db_v1';
  var SET_KEY = 'melodedu_settings_v1';
  var SESSION_KEY = 'melodedu_session_v1';

  // ---------- Settings ----------
  var DEFAULTS = {
    theme: 'light', volume: 0.7, timbre: 'piano', labelStyle: 'solfege',
    simulate: 'none', latency: 300, apiMode: 'local', apiBase: 'http://localhost:3000'
  };
  var Settings = {
    get: function () {
      try {
        var s = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(SET_KEY) || '{}'));
        if (s.timbre !== 'organ') s.timbre = 'piano';
        return s;
      } catch (e) { return Object.assign({}, DEFAULTS); }
    },
    set: function (patch) {
      var s = Object.assign(Settings.get(), patch);
      try { localStorage.setItem(SET_KEY, JSON.stringify(s)); } catch (e) { /* bỏ qua */ }
      return s;
    },
    reset: function () { localStorage.removeItem(SET_KEY); }
  };

  // ---------- Local DB ----------
  var bootPromise = null;
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function isValidDB(data) {
    return !!(data && typeof data === 'object' && Array.isArray(data.users) && Array.isArray(data.songs) && Array.isArray(data.listeningExams) && Array.isArray(data.submissions));
  }
  function defaultDbUrl() {
    return /\/pages\/[^/]*$/.test(location.pathname) ? '../db.json' : './db.json';
  }
  function loadDB() {
    try {
      var raw = localStorage.getItem(DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* dữ liệu hỏng -> dùng lại seed */ }
    var db = clone(global.MELODEDU_SEED || {});
    saveDB(db);
    return db;
  }
  function saveDB(db) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
    catch (e) { throw new Error('Không lưu được dữ liệu (bộ nhớ trình duyệt đầy hoặc bị chặn).'); }
  }
  function loadFromJson(url) {
    var proto = location && location.protocol;
    if ((proto !== 'http:' && proto !== 'https:') || typeof fetch !== 'function') {
      loadDB();
      return Promise.resolve(false);
    }
    return fetch(url || defaultDbUrl(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) return false;
      return r.json().then(function (data) {
        if (!isValidDB(data)) return false;
        saveDB(data);
        return true;
      });
    }).catch(function () {
      loadDB();
      return false;
    });
  }
  function ensureBootstrapped() {
    try {
      if (localStorage.getItem(DB_KEY)) return Promise.resolve(true);
    } catch (e) { return Promise.resolve(false); }
    if (!bootPromise) {
      bootPromise = loadFromJson().then(function (ok) {
        if (!ok) loadDB();
        return ok;
      });
    }
    return bootPromise;
  }

  // ---------- Phân quyền & Validate tầng API ----------
  function isPlaysOnlyPatch(patch) {
    if (!patch || typeof patch !== 'object') return false;
    var keys = Object.keys(patch).filter(function (k) { return k !== 'updatedAt'; });
    return keys.length > 0 && keys.every(function (k) { return k === 'plays'; });
  }
  function can(role, action, entity, ctx) {
    ctx = ctx || {};
    if (role === 'admin') return true;
    var r = role || 'visitor';
    if (r === 'teacher') {
      if (action === 'create') return ['lessons', 'songs', 'sheetNotes', 'listeningExams', 'feedbacks', 'notifications'].indexOf(entity) !== -1;
      if (action === 'update') {
        if (entity === 'users') return ctx.userId !== undefined && String(ctx.id) === String(ctx.userId);
        return ['lessons', 'songs', 'sheetNotes', 'listeningExams', 'submissions', 'notifications'].indexOf(entity) !== -1;
      }
      if (action === 'remove') return ['lessons', 'songs', 'sheetNotes', 'listeningExams'].indexOf(entity) !== -1;
      return false;
    }
    if (r === 'student') {
      if (action === 'create') return ['sheetNotes', 'submissions', 'feedbacks', 'notifications'].indexOf(entity) !== -1;
      if (action === 'update') {
        if (entity === 'users') return ctx.userId !== undefined && String(ctx.id) === String(ctx.userId);
        if (entity === 'songs') return isPlaysOnlyPatch(ctx.patch);
        return ['sheetNotes', 'submissions', 'notifications'].indexOf(entity) !== -1;
      }
      if (action === 'remove') return entity === 'sheetNotes';
      return false;
    }
    // Khách (chưa đăng nhập)
    if (action === 'create') return ['feedbacks', 'users', 'notifications'].indexOf(entity) !== -1;
    if (action === 'update') {
      if (entity === 'songs') return isPlaysOnlyPatch(ctx.patch);
      return ['feedbacks', 'users'].indexOf(entity) !== -1;
    }
    if (action === 'remove') return entity === 'feedbacks';
    return false;
  }
  function assertPerm(action, entity, opts, ctx) {
    if (opts && opts.noAuth) return;
    var session = Auth.session();
    var role = session ? session.role : 'visitor';
    var info = Object.assign({ userId: session ? session.id : undefined }, ctx || {});
    if (!can(role, action, entity, info)) {
      throw new Error('Bạn không có quyền thực hiện thao tác này.');
    }
  }
  function assertObject(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      throw new Error('Dữ liệu gửi lên không hợp lệ.');
    }
  }

  // ---------- Helpers ----------
  function urlSim() { return new URLSearchParams(location.search).get('simulate'); }
  function simMode() { return urlSim() || Settings.get().simulate; }
  function wait(opts) {
    var s = Settings.get(), mode = simMode();
    var ms = (opts && opts.noSim) ? 0 : (mode === 'slow' ? 1800 : s.latency);
    return new Promise(function (res, rej) {
      setTimeout(function () {
        if (mode === 'error' && !(opts && opts.noSim)) rej(new Error('Không kết nối được máy chủ giả lập (đang mô phỏng lỗi mạng).'));
        else res();
      }, ms);
    });
  }
  function matches(item, params) {
    return Object.keys(params).every(function (k) {
      if (k === 'q' || k.charAt(0) === '_') return true;
      var want = params[k]; if (want === undefined || want === '' || want === null) return true;
      if (Array.isArray(want)) return want.map(String).indexOf(String(item[k])) !== -1;
      return String(item[k]) === String(want);
    });
  }
  function textMatch(item, q) {
    q = String(q).toLowerCase().trim(); if (!q) return true;
    return Object.keys(item).some(function (k) {
      var v = item[k]; return (typeof v === 'string' || typeof v === 'number') && String(v).toLowerCase().indexOf(q) !== -1;
    });
  }
  function toQuery(params) {
    var u = new URLSearchParams();
    Object.keys(params || {}).forEach(function (k) {
      var v = params[k]; if (v === undefined || v === '' || v === null) return;
      (Array.isArray(v) ? v : [v]).forEach(function (x) { u.append(k === 'q' ? 'q' : k, x); });
    });
    var s = u.toString(); return s ? '?' + s : '';
  }
  function remote(method, path, body) {
    var base = Settings.get().apiBase.replace(/\/$/, '');
    return fetch(base + path, {
      method: method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error('Máy chủ trả về lỗi ' + r.status);
      return r.status === 204 ? null : r.json();
    });
  }
  function isServer(opts) { return Settings.get().apiMode === 'server' && !(opts && opts.local); }
  function table(db, entity) {
    if (!Array.isArray(db[entity])) throw new Error('Không có bảng dữ liệu "' + entity + '".');
    return db[entity];
  }

  // ---------- Public API ----------
  var API = {
    /** list('songs', {genreId: 2, status:'active', q:'sao', _sort:'title', _order:'asc', _page:1, _limit:10}) */
    list: function (entity, params, opts) {
      params = params || {};
      var prep = isServer(opts) ? Promise.resolve() : ensureBootstrapped();
      return prep.then(function () { return wait(opts); }).then(function () {
        if (simMode() === 'empty' && !(opts && opts.noSim)) return [];
        if (isServer(opts)) return remote('GET', '/' + entity + toQuery(params));
        var rows = table(loadDB(), entity).filter(function (it) { return matches(it, params) && (!params.q || textMatch(it, params.q)); });
        if (params._sort) {
          var f = params._sort, dir = params._order === 'desc' ? -1 : 1;
          rows.sort(function (a, b) { return (a[f] > b[f] ? 1 : a[f] < b[f] ? -1 : 0) * dir; });
        }
        var limit = Number(params._limit);
        if (limit > 0) {
          var page = Math.max(1, Number(params._page) || 1);
          rows = rows.slice((page - 1) * limit, page * limit);
        }
        return clone(rows);
      });
    },
    get: function (entity, id, opts) {
      var prep = isServer(opts) ? Promise.resolve() : ensureBootstrapped();
      return prep.then(function () { return wait(opts); }).then(function () {
        if (isServer(opts)) return remote('GET', '/' + entity + '/' + id);
        var row = table(loadDB(), entity).find(function (r) { return String(r.id) === String(id); });
        if (!row) throw new Error('Không tìm thấy bản ghi #' + id + ' trong "' + entity + '".');
        return clone(row);
      });
    },
    create: function (entity, data, opts) {
      return wait(opts).then(function () {
        assertObject(data);
        assertPerm('create', entity, opts);
        var now = new Date().toISOString();
        if (isServer(opts)) return remote('POST', '/' + entity, Object.assign({ createdAt: now, updatedAt: now }, data));
        var db = loadDB(), rows = table(db, entity);
        if (entity === 'users' && data.email) {
          var mail = String(data.email).trim().toLowerCase();
          if (rows.some(function (u) { return String(u.email || '').trim().toLowerCase() === mail; })) {
            throw new Error('Email này đã tồn tại trong hệ thống.');
          }
        }
        var id = rows.reduce(function (m, r) { return Math.max(m, +r.id || 0); }, 0) + 1;
        var row = Object.assign({ id: id, createdAt: now, updatedAt: now }, data);
        row.id = id; rows.push(row); saveDB(db); return clone(row);
      });
    },
    update: function (entity, id, patch, opts) {
      return wait(opts).then(function () {
        assertObject(patch);
        assertPerm('update', entity, opts, { id: id, patch: patch });
        patch = Object.assign({}, patch, { updatedAt: new Date().toISOString() });
        if (isServer(opts)) return remote('PATCH', '/' + entity + '/' + id, patch);
        var db = loadDB(), rows = table(db, entity);
        var i = rows.findIndex(function (r) { return String(r.id) === String(id); });
        if (i < 0) throw new Error('Không tìm thấy bản ghi #' + id + ' để cập nhật.');
        rows[i] = Object.assign({}, rows[i], patch, { id: rows[i].id }); saveDB(db); return clone(rows[i]);
      });
    },
    remove: function (entity, id, opts) {
      return wait(opts).then(function () {
        assertPerm('remove', entity, opts, { id: id });
        if (isServer(opts)) return remote('DELETE', '/' + entity + '/' + id);
        var db = loadDB(), rows = table(db, entity);
        var i = rows.findIndex(function (r) { return String(r.id) === String(id); });
        if (i < 0) throw new Error('Không tìm thấy bản ghi #' + id + ' để xóa.');
        rows.splice(i, 1); saveDB(db); return true;
      });
    },
    /** Tạo thông báo cho người dùng (không làm hỏng luồng chính nếu lỗi) */
    notify: function (userId, type, title, message, link) {
      return API.create('notifications', { userId: userId, type: type, title: title, message: message, link: link || '', read: false }, { noSim: true, noAuth: true }).catch(function () { });
    },
    can: can,
    loadFromJson: loadFromJson,
    /** Dữ liệu tiện dụng: đọc đồng bộ (chỉ chế độ local) */
    peek: function (entity) { try { return clone(table(loadDB(), entity)); } catch (e) { return []; } },
    resetData: function () { bootPromise = null; localStorage.removeItem(DB_KEY); loadDB(); },
    exportJSON: function () { return JSON.stringify(loadDB(), null, 2); },
    importJSON: function (text) {
      var data = JSON.parse(text);
      if (!isValidDB(data)) throw new Error('Tệp không đúng cấu trúc db.json của MelodEdu.');
      saveDB(data);
    },
    sizeKB: function () { return Math.round(((localStorage.getItem(DB_KEY) || '').length * 2) / 1024); },
    ping: function () { return remote('GET', '/users?_limit=1'); }
  };
  API.patch = API.update;

  // ---------- Auth (mô phỏng – KHÔNG dùng cho hệ thống thật) ----------
  var Auth = {
    session: function () { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; } },
    snapshot: function (u) {
      var s = { id: u.id, name: u.name, email: u.email, role: u.role, classId: u.classId || null, avatarColor: u.avatarColor };
      localStorage.setItem(SESSION_KEY, JSON.stringify(s)); return s;
    },
    login: function (email, password) {
      return API.list('users', { email: String(email).trim().toLowerCase() }, { noSim: true }).then(function (rows) {
        var u = rows[0];
        if (!u || u.password !== password) throw new Error('Email hoặc mật khẩu không đúng.');
        if (u.status === 'pending') throw new Error('Tài khoản đang chờ quản trị viên duyệt. Vui lòng quay lại sau.');
        if (u.status === 'disabled') throw new Error('Tài khoản đã bị vô hiệu hóa. Hãy liên hệ quản trị viên.');
        if (u.status === 'archived') throw new Error('Tài khoản đã được lưu trữ và không thể đăng nhập.');
        return Auth.snapshot(u);
      });
    },
    logout: function () { localStorage.removeItem(SESSION_KEY); },
    homeFor: function (role) {
      return { student: 'student-dashboard.html', teacher: 'teacher-dashboard.html', admin: 'admin-dashboard.html' }[role] || 'index.html';
    }
  };

  global.API = API; global.Auth = Auth; global.Settings = Settings;
})(window);

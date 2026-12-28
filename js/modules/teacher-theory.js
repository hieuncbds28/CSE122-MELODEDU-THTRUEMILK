/* teacher-theory-manage.html – Quản lý bài giảng nhạc lý: tìm kiếm, lọc, nghe ví dụ, soạn/sửa/xuất bản/lưu trữ/xóa (C/R/U/D) */
App.ready(user => {
  const list = App.$('#list');
  const info = App.$('#resultInfo');
  const qEl = App.$('#q');
  const topicEl = App.$('#topic');
  const levelEl = App.$('#level');
  const statusEl = App.$('#status');

  let lessons = [];
  let levels = {};
  let levelList = [];
  let player = null;
  let playingId = null;

  const stopPlay = () => {
    if (player) player.stop();
    player = null;
    playingId = null;
  };

  // Khởi tạo tùy chọn cố định cho chủ đề và trạng thái
  topicEl.innerHTML = '<option value="">Mọi chủ đề</option>' +
    Object.keys(App.TOPIC_LABEL).map(k => `<option value="${k}">${App.esc(App.TOPIC_LABEL[k])}</option>`).join('');

  statusEl.innerHTML = '<option value="">Mọi trạng thái</option>' +
    ['draft', 'published', 'archived'].map(k => `<option value="${k}">${App.esc(App.STATUS[k][0])}</option>`).join('');

  function parseExampleNotes(raw) {
    return String(raw || '').split(/[\s,;]+/).map(s => s.trim()).filter(Boolean);
  }

  function openForm(item) {
    const isEdit = !!item;
    const topicOpts = Object.keys(App.TOPIC_LABEL).map(k => ({ value: k, label: App.TOPIC_LABEL[k] }));
    const levelOpts = levelList.map(lv => ({ value: String(lv.id), label: lv.name }));
    const statusOpts = [
      { value: 'draft', label: App.STATUS.draft[0] },
      { value: 'published', label: App.STATUS.published[0] }
    ];
    if (isEdit && item.status === 'archived') {
      statusOpts.push({ value: 'archived', label: App.STATUS.archived[0] });
    }

    const values = isEdit ? {
      title: item.title,
      topic: item.topic,
      levelId: String(item.levelId || ''),
      summary: item.summary,
      content: item.content,
      exampleNotes: (item.exampleNotes || []).join(' '),
      status: item.status
    } : {
      topic: topicOpts[0].value,
      levelId: levelOpts[0] ? levelOpts[0].value : '',
      status: 'draft'
    };

    return App.formModal({
      title: isEdit ? 'Chỉnh sửa bài giảng' : 'Soạn bài giảng mới',
      size: 'lg',
      values,
      fields: [
        { name: 'title', label: 'Tiêu đề bài giảng', required: true, minLength: 5, maxLength: 120, full: true, placeholder: 'Ví dụ: Khuông nhạc và khóa Sol' },
        { name: 'topic', label: 'Chủ đề', type: 'select', required: true, options: topicOpts },
        { name: 'levelId', label: 'Cấp độ', type: 'select', options: levelOpts },
        { name: 'summary', label: 'Tóm tắt ngắn', type: 'textarea', rows: 2, required: true, maxLength: 300, placeholder: 'Mô tả mục tiêu bài giảng…' },
        { name: 'content', label: 'Nội dung chi tiết', type: 'textarea', rows: 5, required: true, minLength: 20, placeholder: 'Kiến thức trọng tâm và hướng dẫn đọc nốt…' },
        {
          name: 'exampleNotes',
          label: 'Nốt nhạc minh họa',
          help: 'Ví dụ: C4 D4 E4 (tối đa 16 nốt, viết cách nhau bởi dấu cách)',
          placeholder: 'C4 D4 E4 F4 G4',
          validate: v => {
            if (!v) return '';
            const tokens = parseExampleNotes(v);
            if (tokens.length > 16) return 'Tối đa 16 nốt minh họa.';
            const bad = tokens.find(t => !MelodAudio.isValid(t));
            if (bad) return `Nốt "${bad}" không hợp lệ (ví dụ đúng: C4, F#4, Bb3).`;
            return '';
          }
        },
        { name: 'status', label: 'Trạng thái', type: 'select', options: statusOpts }
      ],
      onSubmit: vals => {
        const payload = {
          title: vals.title,
          topic: vals.topic,
          levelId: vals.levelId ? Number(vals.levelId) : null,
          summary: vals.summary,
          content: vals.content,
          exampleNotes: parseExampleNotes(vals.exampleNotes),
          status: vals.status,
          authorId: user.id
        };
        const req = isEdit ? API.update('lessons', item.id, payload) : API.create('lessons', payload);
        return req.then(() => {
          App.toast(isEdit ? 'Đã cập nhật bài giảng.' : 'Đã lưu bài giảng mới.', 'success');
          load();
        });
      }
    });
  }

  function viewLesson(item) {
    const notes = Array.isArray(item.exampleNotes) ? item.exampleNotes : [];
    const lvName = (levels[item.levelId] || {}).name || 'Chung';
    const body = `<div class="stack">
      <div class="row">
        <span class="badge badge-primary">${App.esc(App.TOPIC_LABEL[item.topic] || item.topic)}</span>
        ${App.badge(item.status)}
        <span class="badge">${App.esc(lvName)}</span>
      </div>
      <p class="muted m-0">${App.esc(item.summary || '')}</p>
      <div class="lesson-body">${App.esc(item.content || '')}</div>
      ${notes.length ? `<div class="t-staff-preview">
        <div class="row-between">
          <span class="small muted">Khuông nhạc minh họa (${App.esc(notes.map(n => MelodAudio.label(n)).join(' – '))})</span>
          <button class="btn btn-sm" type="button" id="viewLessonPlay">🔊 Nghe ví dụ</button>
        </div>
        <canvas class="staff-canvas" id="lessonStaffPreview" role="img" aria-label="Khuông nhạc minh họa bài giảng"></canvas>
      </div>` : ''}
    </div>`;
    const m = App.modal({
      title: item.title,
      size: 'lg',
      body,
      foot: '<button class="btn btn-primary" type="button" data-cancel>Đóng</button>',
      onClose: stopPlay
    });
    if (notes.length) {
      const cv = App.$('#lessonStaffPreview', m.el);
      if (cv && window.Staff) setTimeout(() => Staff.draw(cv, notes.map(n => ({ n, d: 1 }))), 40);
      const pb = App.$('#viewLessonPlay', m.el);
      if (pb) pb.addEventListener('click', () => {
        stopPlay();
        try {
          player = MelodAudio.playSequence(notes.map(n => ({ n, d: 1 })), 90);
        } catch (e) {
          App.toast(e.message, 'error');
        }
      });
    }
  }

  function draw() {
    if (!lessons.length) {
      info.textContent = '';
      App.state(list, 'empty', {
        icon: '📘',
        title: 'Chưa có bài giảng',
        text: 'Hãy soạn bài giảng nhạc lý đầu tiên cho học sinh của bạn.',
        actionLabel: 'Soạn bài đầu tiên',
        onAction: () => openForm()
      });
      return;
    }

    const q = qEl.value.trim().toLowerCase();
    const tp = topicEl.value;
    const lv = levelEl.value;
    const st = statusEl.value;

    const rows = lessons.filter(l =>
      (!tp || l.topic === tp) &&
      (!lv || String(l.levelId) === lv) &&
      (!st || l.status === st) &&
      (!q || (l.title + ' ' + l.summary + ' ' + l.content).toLowerCase().includes(q))
    );

    info.textContent = `Hiển thị ${rows.length}/${lessons.length} bài giảng`;

    if (!rows.length) {
      App.state(list, 'empty', {
        icon: '🔎',
        title: 'Không có bài giảng phù hợp',
        text: 'Thử bỏ bớt bộ lọc hoặc đổi từ khóa tìm kiếm.',
        actionLabel: 'Xóa bộ lọc',
        onAction: () => {
          qEl.value = '';
          topicEl.value = '';
          levelEl.value = '';
          statusEl.value = '';
          draw();
        }
      });
      return;
    }

    list.innerHTML = `<div class="grid grid-cards">${rows.map(l => {
      const notes = Array.isArray(l.exampleNotes) ? l.exampleNotes : [];
      const lvName = (levels[l.levelId] || {}).name || 'Chung';
      const nextBtn = l.status === 'draft'
        ? `<button class="btn btn-sm btn-primary" type="button" data-status="${l.id}" data-next="published">Xuất bản</button>`
        : l.status === 'published'
          ? `<button class="btn btn-sm" type="button" data-status="${l.id}" data-next="archived">Lưu trữ</button>`
          : `<button class="btn btn-sm" type="button" data-status="${l.id}" data-next="draft">Khôi phục</button>`;

      return `<article class="card item-card t-lesson${l.status === 'archived' ? ' is-archived' : ''}">
        <div class="meta">
          <span class="badge badge-primary">${App.esc(App.TOPIC_LABEL[l.topic] || l.topic)}</span>
          ${App.badge(l.status)}
          <span class="badge">${App.esc(lvName)}</span>
        </div>
        <h3>${App.esc(l.title)}</h3>
        <p class="small m-0">${App.esc(l.summary)}</p>
        ${notes.length ? `<p class="t-notes m-0">Ví dụ: ${App.esc(notes.map(n => MelodAudio.label(n)).join(' – '))}</p>` : ''}
        <div class="actions">
          <button class="btn btn-sm" type="button" data-view="${l.id}">👁 Xem</button>
          ${notes.length ? `<button class="btn btn-sm" type="button" data-play="${l.id}">${playingId === l.id ? '⏹ Dừng' : '🔊 Nghe ví dụ'}</button>` : ''}
          <button class="btn btn-sm" type="button" data-edit="${l.id}">✏️ Sửa</button>
          ${nextBtn}
          ${l.status === 'draft' ? `<button class="btn btn-sm btn-danger" type="button" data-del="${l.id}">🗑 Xóa</button>` : ''}
        </div>
      </article>`;
    }).join('')}</div>`;

    App.$$('[data-play]', list).forEach(b => b.addEventListener('click', () => {
      const id = +b.dataset.play;
      const was = playingId;
      stopPlay();
      if (was === id) { draw(); return; }
      const l = lessons.find(x => x.id === id);
      if (!l || !l.exampleNotes || !l.exampleNotes.length) return;
      playingId = id;
      try {
        player = MelodAudio.playSequence(l.exampleNotes.map(n => ({ n, d: 1 })), 90, {
          onEnd: () => { playingId = null; draw(); }
        });
      } catch (e) {
        playingId = null;
        App.toast(e.message, 'error');
      }
      draw();
    }));

    App.$$('[data-view]', list).forEach(b => b.addEventListener('click', () => {
      const l = lessons.find(x => x.id === +b.dataset.view);
      if (l) viewLesson(l);
    }));

    App.$$('[data-edit]', list).forEach(b => b.addEventListener('click', () => {
      const l = lessons.find(x => x.id === +b.dataset.edit);
      if (l) openForm(l);
    }));

    App.$$('[data-status]', list).forEach(b => b.addEventListener('click', () => {
      const id = +b.dataset.status;
      const next = b.dataset.next;
      App.setBusy(b, true, 'Đang lưu…');
      API.update('lessons', id, { status: next }).then(() => {
        App.toast('Đã cập nhật trạng thái bài giảng.', 'success');
        load();
      }).catch(e => {
        App.setBusy(b, false);
        App.toast(e.message, 'error');
      });
    }));

    App.$$('[data-del]', list).forEach(b => b.addEventListener('click', () => {
      const l = lessons.find(x => x.id === +b.dataset.del);
      if (!l) return;
      App.confirm({
        title: 'Xóa bản nháp',
        message: `Bạn có chắc muốn xóa bài giảng "${App.esc(l.title)}"?`,
        okLabel: 'Xóa',
        danger: true
      }).then(ok => {
        if (!ok) return;
        API.remove('lessons', l.id).then(() => {
          App.toast('Đã xóa bài giảng.', 'success');
          load();
        }).catch(e => App.toast(e.message, 'error'));
      });
    }));
  }

  function load() {
    stopPlay();
    return App.load(
      list,
      () => Promise.all([API.list('lessons', { authorId: user.id }), API.list('levels')]),
      ([ls, lv]) => {
        lessons = ls;
        levelList = lv;
        levels = App.byId(lv);
        const prevLv = levelEl.value;
        levelEl.innerHTML = '<option value="">Mọi cấp độ</option>' +
          lv.map(x => `<option value="${x.id}">${App.esc(x.name)}</option>`).join('');
        if (lv.some(x => String(x.id) === prevLv)) levelEl.value = prevLv;
        draw();
      },
      {
        allowEmpty: true,
        empty: {
          icon: '📘',
          title: 'Chưa có bài giảng',
          text: 'Hãy soạn bài giảng nhạc lý đầu tiên cho học sinh.',
          actionLabel: 'Soạn bài đầu tiên',
          onAction: () => openForm()
        }
      }
    );
  }

  App.$('#addBtn').addEventListener('click', () => openForm());
  const reDraw = App.debounce(() => { if (lessons.length) draw(); }, 200);
  qEl.addEventListener('input', reDraw);
  [topicEl, levelEl, statusEl].forEach(el => el.addEventListener('change', reDraw));
  window.addEventListener('pagehide', stopPlay);

  load();
});

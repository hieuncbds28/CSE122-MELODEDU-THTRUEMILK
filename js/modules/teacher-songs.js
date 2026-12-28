/* teacher-song-manage.html – Quản lý thư viện bài hát: tìm kiếm, lọc thể loại/độ khó/trạng thái, bảng chuyển thẻ trên mobile, thêm/sửa bài hát và nốt nhạc */
App.ready(user => {
  const list = App.$('#list');
  const info = App.$('#resultInfo');
  const qEl = App.$('#q');
  const genreEl = App.$('#genre');
  const levelEl = App.$('#level');
  const statusEl = App.$('#status');
  const pubEl = App.$('#pubFilter');

  let songs = [];
  let genres = {};
  let genreList = [];
  let levels = {};
  let levelList = [];
  let sheets = {};
  let player = null;
  let playingId = null;

  const stopPlay = () => {
    if (player) player.stop();
    player = null;
    playingId = null;
  };

  statusEl.innerHTML = '<option value="">Mọi trạng thái</option>' +
    ['active', 'disabled', 'archived'].map(k => `<option value="${k}">${App.esc(App.STATUS[k][0])}</option>`).join('');

  function formatNotes(notes) {
    return (notes || []).map(x => `${x.n}:${x.d}`).join(' ');
  }

  function updateStaffPreview(canvas, notesText) {
    if (!canvas || !window.Staff) return;
    try {
      const parsed = MelodAudio.parseNotes(notesText);
      Staff.draw(canvas, parsed, { beats: 4 });
    } catch (e) {
      Staff.draw(canvas, [], { emptyText: 'Nhập đúng cú pháp nốt:phách để xem trước' });
    }
  }

  function openForm(item) {
    const isEdit = !!item;
    const sh = isEdit ? (sheets[item.sheetId] || {}) : {};
    const genreOpts = genreList.map(g => ({ value: String(g.id), label: g.name }));
    const levelOpts = levelList.map(l => ({ value: String(l.id), label: l.name }));
    const keyOpts = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'Am', 'Em', 'Dm'];
    const statusOpts = [
      { value: 'active', label: App.STATUS.active[0] },
      { value: 'disabled', label: App.STATUS.disabled[0] }
    ];
    if (isEdit && item.status === 'archived') {
      statusOpts.push({ value: 'archived', label: App.STATUS.archived[0] });
    }

    const values = isEdit ? {
      title: item.title,
      composer: item.composer,
      genreId: String(item.genreId || ''),
      levelId: String(item.levelId || ''),
      key: item.key || 'C',
      bpm: item.bpm || 90,
      notes: formatNotes(sh.notes),
      description: item.description || '',
      isPublic: !!item.isPublic,
      status: item.status
    } : {
      genreId: genreOpts[0] ? genreOpts[0].value : '',
      levelId: levelOpts[0] ? levelOpts[0].value : '',
      key: 'C',
      bpm: 90,
      notes: 'C4:1 D4:1 E4:1 G4:1',
      isPublic: true,
      status: 'active'
    };

    return App.formModal({
      title: isEdit ? 'Chỉnh sửa bài hát' : 'Thêm bài hát mới',
      size: 'lg',
      values,
      fields: [
        { name: 'title', label: 'Tên bài hát', required: true, minLength: 2, maxLength: 80, placeholder: 'Ví dụ: Ngôi sao lấp lánh' },
        { name: 'composer', label: 'Tác giả / Nguồn', required: true, placeholder: 'Ví dụ: Dân ca Việt Nam' },
        { name: 'genreId', label: 'Thể loại', type: 'select', required: true, options: genreOpts },
        { name: 'levelId', label: 'Độ khó', type: 'select', options: levelOpts },
        { name: 'key', label: 'Giọng', type: 'select', options: keyOpts },
        { name: 'bpm', label: 'Nhịp độ (BPM)', type: 'number', required: true, min: 40, max: 200 },
        {
          name: 'notes',
          label: 'Bản nhạc (nốt:phách)',
          type: 'textarea',
          rows: 3,
          required: true,
          help: 'Định dạng nốt:phách, ví dụ C4:1 D4:1 E4:2 (tối thiểu 4 nốt)',
          validate: v => {
            try {
              const arr = MelodAudio.parseNotes(v);
              if (arr.length < 4) return 'Cần ít nhất 4 nốt nhạc.';
              return '';
            } catch (e) {
              return e.message;
            }
          }
        },
        { name: 'description', label: 'Mô tả ngắn', type: 'textarea', rows: 2, maxLength: 300, placeholder: 'Ghi chú luyện tập cho học sinh…' },
        { name: 'status', label: 'Trạng thái', type: 'select', options: statusOpts },
        { name: 'isPublic', label: 'Cho phép khách nghe thử', type: 'checkbox' }
      ],
      extraHTML: '<div class="t-staff-preview"><p class="small muted m-0">Xem trước khuông nhạc</p><canvas class="staff-canvas" id="songStaffPreview" role="img" aria-label="Xem trước khuông nhạc"></canvas></div>',
      afterRender: form => {
        const cv = App.$('#songStaffPreview', form.parentElement);
        setTimeout(() => updateStaffPreview(cv, form.elements.notes.value), 40);
      },
      onInput: (vals, form) => {
        const cv = App.$('#songStaffPreview', form.parentElement);
        updateStaffPreview(cv, vals.notes);
      },
      onSubmit: vals => {
        const parsedNotes = MelodAudio.parseNotes(vals.notes);
        const songBase = {
          title: vals.title,
          composer: vals.composer,
          genreId: Number(vals.genreId),
          levelId: vals.levelId ? Number(vals.levelId) : null,
          key: vals.key,
          bpm: Number(vals.bpm),
          description: vals.description,
          isPublic: !!vals.isPublic,
          status: vals.status
        };

        if (isEdit && item.sheetId && sheets[item.sheetId]) {
          return API.update('sheetNotes', item.sheetId, {
            title: vals.title,
            bpm: Number(vals.bpm),
            notes: parsedNotes
          }).then(() => API.update('songs', item.id, songBase)).then(() => {
            App.toast('Đã cập nhật bài hát và bản nhạc.', 'success');
            load();
          });
        }

        return API.create('sheetNotes', {
          title: vals.title,
          bpm: Number(vals.bpm),
          timeSignature: '4/4',
          ownerId: user.id,
          notes: parsedNotes
        }).then(createdSheet => API.create('songs', Object.assign({}, songBase, {
          sheetId: createdSheet.id,
          plays: isEdit ? (item.plays || 0) : 0
        }))).then(() => {
          App.toast(isEdit ? 'Đã cập nhật bài hát.' : 'Đã thêm bài hát mới.', 'success');
          load();
        });
      }
    });
  }

  function draw() {
    if (!songs.length) {
      info.textContent = '';
      App.state(list, 'empty', {
        icon: '🎵',
        title: 'Chưa có bài hát nào',
        text: 'Thêm bài hát kèm bản nhạc để học sinh luyện tập và nghe thử.',
        actionLabel: 'Thêm bài hát đầu tiên',
        onAction: () => openForm()
      });
      return;
    }

    const q = qEl.value.trim().toLowerCase();
    const g = genreEl.value;
    const l = levelEl.value;
    const st = statusEl.value;
    const pub = pubEl ? pubEl.value : '';

    const rows = songs.filter(s =>
      (!g || String(s.genreId) === g) &&
      (!l || String(s.levelId) === l) &&
      (!st || s.status === st) &&
      (!pub || (pub === 'public' ? !!s.isPublic : !s.isPublic)) &&
      (!q || (s.title + ' ' + s.composer + ' ' + (s.description || '')).toLowerCase().includes(q))
    );

    info.textContent = `Hiển thị ${rows.length}/${songs.length} bài hát`;

    if (!rows.length) {
      App.state(list, 'empty', {
        icon: '🔎',
        title: 'Không có bài hát phù hợp',
        text: 'Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.',
        actionLabel: 'Xóa bộ lọc',
        onAction: () => {
          qEl.value = '';
          genreEl.value = '';
          levelEl.value = '';
          statusEl.value = '';
          if (pubEl) pubEl.value = '';
          draw();
        }
      });
      return;
    }

    list.innerHTML = `<div class="table-wrap"><table class="responsive">
      <caption class="sr-only">Danh sách bài hát trong thư viện</caption>
      <thead><tr>
        <th scope="col">Bài hát</th>
        <th scope="col">Thể loại</th>
        <th scope="col">Độ khó</th>
        <th scope="col">Giọng / BPM</th>
        <th scope="col">Số nốt</th>
        <th scope="col">Lượt nghe</th>
        <th scope="col">Trạng thái</th>
        <th scope="col">Thao tác</th>
      </tr></thead>
      <tbody>${rows.map(s => {
        const gn = genres[s.genreId] || {};
        const lv = levels[s.levelId] || {};
        const sh = sheets[s.sheetId] || { notes: [] };
        const noteCount = (sh.notes || []).length;
        const toggleBtn = s.status === 'active'
          ? `<button class="btn btn-sm" type="button" data-toggle="${s.id}" data-next="disabled">Vô hiệu hóa</button>`
          : s.status === 'disabled'
            ? `<button class="btn btn-sm" type="button" data-toggle="${s.id}" data-next="active">Kích hoạt</button>`
            : '';
        const archiveBtn = s.status === 'archived'
          ? `<button class="btn btn-sm" type="button" data-restore="${s.id}">Khôi phục</button>`
          : `<button class="btn btn-sm" type="button" data-archive="${s.id}">Lưu trữ</button>`;

        return `<tr>
          <td data-label="Bài hát"><div class="t-cell-main"><strong>${App.esc(s.title)}</strong><span class="small">${App.esc(s.composer)} · ${s.isPublic ? 'Công khai' : 'Nội bộ'}</span></div></td>
          <td data-label="Thể loại"><span class="badge badge-primary">${App.esc(gn.name || '—')}</span></td>
          <td data-label="Độ khó">${App.esc(lv.name || '—')}</td>
          <td data-label="Giọng / BPM">${App.esc(s.key || 'C')} · ${s.bpm || 90} BPM</td>
          <td data-label="Số nốt">${noteCount} nốt</td>
          <td data-label="Lượt nghe">${s.plays || 0}</td>
          <td data-label="Trạng thái">${App.badge(s.status)}</td>
          <td class="td-actions">
            <div class="actions">
              <button class="btn btn-sm btn-primary" type="button" data-play="${s.id}">${playingId === s.id ? '⏹ Dừng' : '▶ Nghe'}</button>
              <button class="btn btn-sm" type="button" data-edit="${s.id}">✏️ Sửa</button>
              ${toggleBtn}
              ${archiveBtn}
            </div>
          </td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;

    App.$$('[data-play]', list).forEach(b => b.addEventListener('click', () => {
      const id = +b.dataset.play;
      const was = playingId;
      stopPlay();
      if (was === id) { draw(); return; }
      const s = songs.find(x => x.id === id);
      const sh = s && sheets[s.sheetId];
      if (!sh || !sh.notes || !sh.notes.length) {
        App.toast('Bài hát chưa có dữ liệu nốt nhạc.', 'warn');
        return;
      }
      playingId = id;
      try {
        player = MelodAudio.playSequence(sh.notes, s.bpm, {
          onEnd: () => { playingId = null; draw(); }
        });
      } catch (e) {
        playingId = null;
        App.toast(e.message, 'error');
      }
      draw();
    }));

    App.$$('[data-edit]', list).forEach(b => b.addEventListener('click', () => {
      const s = songs.find(x => x.id === +b.dataset.edit);
      if (s) openForm(s);
    }));

    App.$$('[data-toggle]', list).forEach(b => b.addEventListener('click', () => {
      App.setBusy(b, true, 'Đang lưu…');
      API.update('songs', +b.dataset.toggle, { status: b.dataset.next }).then(() => {
        App.toast('Đã cập nhật trạng thái bài hát.', 'success');
        load();
      }).catch(e => {
        App.setBusy(b, false);
        App.toast(e.message, 'error');
      });
    }));

    App.$$('[data-archive]', list).forEach(b => b.addEventListener('click', () => {
      const s = songs.find(x => x.id === +b.dataset.archive);
      if (!s) return;
      App.confirm({
        title: 'Lưu trữ bài hát',
        message: `Chuyển bài hát "${App.esc(s.title)}" sang trạng thái lưu trữ?`,
        okLabel: 'Lưu trữ'
      }).then(ok => {
        if (!ok) return;
        App.setBusy(b, true, 'Đang lưu…');
        API.update('songs', s.id, { status: 'archived' }).then(() => {
          App.toast('Đã lưu trữ bài hát.', 'success');
          load();
        }).catch(e => {
          App.setBusy(b, false);
          App.toast(e.message, 'error');
        });
      });
    }));

    App.$$('[data-restore]', list).forEach(b => b.addEventListener('click', () => {
      App.setBusy(b, true, 'Đang lưu…');
      API.update('songs', +b.dataset.restore, { status: 'active' }).then(() => {
        App.toast('Đã khôi phục bài hát.', 'success');
        load();
      }).catch(e => {
        App.setBusy(b, false);
        App.toast(e.message, 'error');
      });
    }));
  }

  function load() {
    stopPlay();
    return App.load(
      list,
      () => Promise.all([API.list('songs'), API.list('genres'), API.list('levels'), API.list('sheetNotes')]),
      ([s, g, l, sh]) => {
        songs = s;
        genreList = g;
        levelList = l;
        genres = App.byId(g);
        levels = App.byId(l);
        sheets = App.byId(sh);

        const prevG = genreEl.value;
        genreEl.innerHTML = '<option value="">Mọi thể loại</option>' +
          g.map(x => `<option value="${x.id}">${App.esc(x.name)}</option>`).join('');
        if (g.some(x => String(x.id) === prevG)) genreEl.value = prevG;

        const prevL = levelEl.value;
        levelEl.innerHTML = '<option value="">Mọi độ khó</option>' +
          l.map(x => `<option value="${x.id}">${App.esc(x.name)}</option>`).join('');
        if (l.some(x => String(x.id) === prevL)) levelEl.value = prevL;

        draw();
      },
      {
        allowEmpty: true,
        empty: {
          icon: '🎵',
          title: 'Chưa có bài hát nào',
          text: 'Thêm bài hát đầu tiên cho thư viện.',
          actionLabel: 'Thêm bài hát đầu tiên',
          onAction: () => openForm()
        }
      }
    );
  }

  App.$('#addBtn').addEventListener('click', () => openForm());
  const reDraw = App.debounce(() => { if (songs.length) draw(); }, 200);
  qEl.addEventListener('input', reDraw);
  [genreEl, levelEl, statusEl, pubEl].filter(Boolean).forEach(el => el.addEventListener('change', reDraw));
  window.addEventListener('pagehide', stopPlay);

  load();
});

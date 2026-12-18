/* =====================================================
   admin-catalog-config.html – Cấu hình thư viện
   Thể loại (genres): thêm/sửa/vô hiệu hóa/xóa | Cấp độ (levels): xem/sửa/vô hiệu hóa | Tài liệu (documents): thêm/sửa/vô hiệu hóa/xóa
   Ràng buộc: không xóa/vô hiệu hóa thể loại, cấp độ còn bài hát/bài giảng đang dùng.
   ===================================================== */
App.ready(() => {
  const $ = App.$; let genres = [], levels = [], docs = [], songs = [], lessons = [], exams = [];
  const useG = id => songs.filter(s => s.genreId === id && s.status !== 'archived').length;
  const useL = id => songs.filter(s => s.levelId === id && s.status !== 'archived').length + lessons.filter(l => l.levelId === id && l.status !== 'archived').length + exams.filter(e => e.levelId === id && e.status !== 'archived').length;
  const done = (r, msg) => { if (r) { App.toast(msg, 'success'); loadAll(); } };

  // ---------- Thể loại ----------
  function genreForm(g) {
    const ed = !!g;
    App.formModal({ title: ed ? 'Sửa thể loại' : 'Thêm thể loại', fields: [
      { name: 'name', label: 'Tên thể loại', required: true, minLength: 2, maxLength: 40, full: true, validate: v => genres.some(x => x.name.toLowerCase() === v.toLowerCase() && (!ed || x.id !== g.id)) ? 'Thể loại này đã tồn tại.' : '' },
      { name: 'description', label: 'Mô tả', type: 'textarea', rows: 3, maxLength: 160, full: true }, { name: 'color', label: 'Màu đại diện', type: 'color', required: true },
      { name: 'status', label: 'Trạng thái', type: 'select', required: true, options: [{ value: 'active', label: 'Đang hoạt động' }, { value: 'disabled', label: 'Vô hiệu hóa' }] }],
      values: ed ? g : { color: '#6d4aff', status: 'active' },
      onSubmit: v => { if (ed && v.status === 'disabled' && useG(g.id)) throw new Error(`Còn ${useG(g.id)} bài hát đang dùng thể loại này nên chưa thể vô hiệu hóa.`); return ed ? API.update('genres', g.id, v) : API.create('genres', v); } }).then(r => done(r, ed ? 'Đã cập nhật thể loại' : 'Đã thêm thể loại'));
  }
  function drawGenres() {
    const box = $('#genreList'); if (!genres.length) return App.state(box, 'empty', { icon: '🎨', title: 'Chưa có thể loại', text: 'Thêm thể loại đầu tiên cho thư viện.', actionLabel: '+ Thêm thể loại', onAction: () => genreForm() }); const shown = genres.filter(matches); if (!shown.length) {box.textContent='Không có kết quả phù hợp.';return;}
    box.innerHTML = `<div class="grid grid-cards">${shown.map(g => `<article class="card item-card"><div class="meta">${App.badge(g.status)}</div><h3>${App.esc(g.name)}</h3><p class="small muted">${App.esc(g.description)}</p><p class="small"><strong>${useG(g.id)}</strong> bài hát</p>
      <div class="actions"><button class="btn btn-sm" type="button" data-g="edit" data-id="${g.id}">Sửa</button><button class="btn btn-sm" type="button" data-g="toggle" data-id="${g.id}">${g.status === 'active' ? 'Vô hiệu hóa' : 'Kích hoạt'}</button><button class="btn btn-sm btn-danger" type="button" data-g="delete" data-id="${g.id}" aria-label="Xóa ${App.esc(g.name)}">Xóa</button></div></article>`).join('')}</div>`;
  }
  $('#genreList').addEventListener('click', e => {
    const b = e.target.closest('[data-g]'); if (!b) return; const g = genres.find(x => String(x.id) === b.dataset.id); if (!g) return;
    if (b.dataset.g === 'edit') return genreForm(g);
    if (b.dataset.g === 'toggle') { if (g.status === 'active' && useG(g.id)) return App.toast(`Còn ${useG(g.id)} bài hát đang dùng thể loại này nên chưa thể vô hiệu hóa.`, 'warn'); return API.update('genres', g.id, { status: g.status === 'active' ? 'disabled' : 'active' }).then(() => { App.toast('Đã đổi trạng thái', 'success'); loadAll(); }).catch(er => App.toast(er.message, 'error')); }
    if (useG(g.id)) return App.toast(`Không thể xóa: còn ${useG(g.id)} bài hát thuộc thể loại này.`, 'warn');
    App.confirm({ title: 'Xóa thể loại', message: `Xóa thể loại “${App.esc(g.name)}”?`, danger: true, okLabel: 'Xóa' }).then(ok => ok && API.remove('genres', g.id).then(() => { App.toast('Đã xóa thể loại', 'success'); loadAll(); }).catch(er => App.toast(er.message, 'error')));
  });

  // ---------- Cấp độ ----------
  function levelForm(l) {
    App.formModal({ title: 'Sửa cấp độ', fields: [{ name: 'name', label: 'Tên cấp độ', required: true, minLength: 2, maxLength: 30, full: true, validate: v => levels.some(x => x.name.toLowerCase() === v.toLowerCase() && x.id !== l.id) ? 'Tên cấp độ đã tồn tại.' : '' }, { name: 'description', label: 'Mô tả', type: 'textarea', rows: 3, required: true, maxLength: 160, full: true }, { name: 'status', label: 'Trạng thái', type: 'select', required: true, options: [{ value: 'active', label: 'Đang hoạt động' }, { value: 'disabled', label: 'Vô hiệu hóa' }] }], values: l,
      onSubmit: v => { if (v.status === 'disabled' && useL(l.id)) throw new Error(`Còn ${useL(l.id)} nội dung (bài hát/bài giảng/đề) dùng cấp độ này nên chưa thể vô hiệu hóa.`); return API.update('levels', l.id, v); } }).then(r => done(r, 'Đã cập nhật cấp độ'));
  }
  function drawLevels() {
    const box = $('#levelList'); if (!levels.length) return App.state(box, 'empty', { icon: '📶', title: 'Chưa có cấp độ', text: 'Hệ thống cần ít nhất một cấp độ.' }); const shown = levels.filter(matches); if (!shown.length) {box.textContent='Không có kết quả phù hợp.';return;}
    box.innerHTML = `<div class="grid grid-cards">${shown.map((l, i) => `<article class="card item-card"><div class="meta"><span class="badge badge-primary">Cấp ${levels.indexOf(l) + 1}</span>${App.badge(l.status)}</div><h3>${App.esc(l.name)}</h3><p class="small muted">${App.esc(l.description)}</p><p class="small"><strong>${useL(l.id)}</strong> nội dung đang dùng</p><div class="actions"><button class="btn btn-sm" type="button" data-l="${l.id}">Sửa</button></div></article>`).join('')}</div>`;
    App.$$('[data-l]', box).forEach(b => b.addEventListener('click', () => levelForm(levels.find(x => String(x.id) === b.dataset.l))));
  }

  function matches(item) {
    const query = $('#catalogSearch').value.trim().toLowerCase();
    const state = $('#catalogState').value;
    return (item.name || item.title).toLowerCase().includes(query)
      && (!state || (state === 'active') === (item.status === 'active'));
  }
  function redraw() {
    drawGenres();
    drawLevels();

  }
  const area = document.createElement('div');
  area.setAttribute('role','status');
  $('[role=tablist]').before(area);
  function loadAll() {
    const controls = [$('#catalogSearch'), $('#catalogState'), $('#addGenre')];
    controls.forEach(control=>control.disabled=true);
    for(const panel of App.$$('.tabpanel')) panel.querySelector('div[id]').replaceChildren();
    return App.load(area, () => Promise.all([
      API.list('genres'), API.list('levels'), [],
      API.list('songs'), API.list('lessons'), API.list('listeningExams')
    ]), data => {
      [genres,levels,docs,songs,lessons,exams] = data;
      controls.forEach(control=>control.disabled=false);
      redraw();
    });
  }
  $('#catalogSearch').oninput = redraw;
  $('#catalogState').onchange = redraw;
    App.tabs($('[role=tablist]').parentNode, { initial: ['genres', 'levels', 'docs'].includes(App.qs('tab')) ? App.qs('tab') : 'genres' });
  $('#addGenre').onclick = () => genreForm();

  loadAll();
});

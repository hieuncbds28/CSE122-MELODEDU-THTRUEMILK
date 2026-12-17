/* visitor-song-preview.html – Nghe thử 8 nốt đầu của bài hát công khai; tìm kiếm + lọc thể loại */
App.ready(() => {
  const list = App.$('#list'), staff = App.$('#pvStaff'), playBtn = App.$('#pvPlay'), stopBtn = App.$('#pvStop');
  let songs = [], genres = {}, sheets = {}, current = null, player = null;
  Staff.draw(staff, [], { emptyText: 'Chọn một bài hát bên dưới để xem khuông nhạc.' });

  const stop = () => { if (player) player.stop(); player = null; };
  const select = id => {
    stop(); current = songs.find(s => s.id === id); if (!current) return;
    const seq = sheets[current.sheetId].notes.slice(0, 8);
    App.$('#pvTitle').textContent = current.title; playBtn.disabled = false; Staff.draw(staff, seq, {});
    App.$$('[data-pick]', list).forEach(b => b.setAttribute('aria-pressed', +b.dataset.pick === id));
  };
  playBtn.addEventListener('click', () => {
    if (!current) return; stop(); const seq = sheets[current.sheetId].notes.slice(0, 8);
    try {
      playBtn.disabled = true; stopBtn.disabled = false;
      player = App.playOnStaff(staff, seq, current.bpm, { onEnd: () => { playBtn.disabled = false; stopBtn.disabled = true; player = null; } });
    } catch (e) { App.toast(e.message, 'error'); playBtn.disabled = false; stopBtn.disabled = true; }
  });
  stopBtn.addEventListener('click', stop);

  const draw = () => {
    if (!songs.length) return App.state(list, 'empty', { icon: '🎼', title: 'Chưa có bài hát công khai', text: 'Giáo viên chưa đăng bài nào cho khách nghe thử.' });
    const q = App.$('#q').value.trim().toLowerCase(), g = App.$('#genre').value;
    const rows = songs.filter(s => (!g || String(s.genreId) === g) && (!q || (s.title + ' ' + s.composer).toLowerCase().includes(q)));
    if (!rows.length) return App.state(list, 'empty', { icon: '🔎', title: 'Không tìm thấy bài hát', text: 'Hãy thử từ khóa hoặc thể loại khác.' });
    list.innerHTML = `<div class="grid grid-cards">${rows.map(s => `<article class="card item-card"><div class="meta"><span class="badge badge-primary">${App.esc((genres[s.genreId] || {}).name || '—')}</span></div>
      <h3>${App.esc(s.title)}</h3><p class="muted small m-0">${App.esc(s.composer)} · ${s.bpm} BPM</p><p class="small">${App.esc(s.description)}</p>
      <div class="actions"><button class="btn btn-sm btn-primary" type="button" data-pick="${s.id}" aria-pressed="false">🎧 Chọn để nghe thử</button></div></article>`).join('')}</div>`;
    App.$$('[data-pick]', list).forEach(b => b.addEventListener('click', () => { select(+b.dataset.pick); window.scrollTo({ top: 0, behavior: 'smooth' }); }));
  };

  App.load(list, () => Promise.all([API.list('songs', { status: 'active', isPublic: true }), API.list('genres', { status: 'active' }), API.list('sheetNotes')]),
    ([s, g, sh]) => {
      songs = s; genres = App.byId(g); sheets = App.byId(sh);
      App.$('#genre').innerHTML += g.map(x => `<option value="${x.id}">${App.esc(x.name)}</option>`).join('');
      draw();
    }, { empty: { icon: '🎼', title: 'Chưa có bài hát công khai', text: 'Giáo viên chưa đăng bài nào cho khách nghe thử.' } });
  const re = App.debounce(() => { if (songs.length) draw(); }, 200);
  App.$('#q').addEventListener('input', re); App.$('#genre').addEventListener('change', re);
});

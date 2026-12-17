/* student-song-library.html – Tra cứu thư viện bài hát: tìm kiếm, lọc thể loại/độ khó, sắp xếp, yêu thích, nghe thử (R) */
App.ready(user => {
  const list = App.$('#list'), info = App.$('#resultInfo'), FAV = 'melodedu_fav_' + user.id;
  let songs = [], genres = {}, levels = {}, sheets = {}, player = null, playingId = null;
  const favs = () => { try { return JSON.parse(localStorage.getItem(FAV) || '[]'); } catch (e) { return []; } };
  const setFavs = a => { try { localStorage.setItem(FAV, JSON.stringify(a)); } catch (e) { } };
  const stop = () => { if (player) player.stop(); player = null; playingId = null; };

  const draw = () => {
    if (!songs.length) { info.textContent = ''; return App.state(list, 'empty', { icon: '🎼', title: 'Thư viện đang trống', text: 'Giáo viên chưa thêm bài hát nào. Hãy quay lại sau nhé!' }); }
    const q = App.$('#q').value.trim().toLowerCase(), g = App.$('#genre').value, l = App.$('#level').value, sort = App.$('#sort').value, onlyFav = App.$('#favOnly').checked, f = favs();
    const rows = songs.filter(s => (!g || String(s.genreId) === g) && (!l || String(s.levelId) === l) && (!onlyFav || f.includes(s.id)) && (!q || (s.title + ' ' + s.composer + ' ' + s.description).toLowerCase().includes(q)))
      .sort((a, b) => sort === 'plays' ? b.plays - a.plays : sort === 'levelId' ? a.levelId - b.levelId || a.title.localeCompare(b.title, 'vi') : a.title.localeCompare(b.title, 'vi'));
    info.textContent = `Hiển thị ${rows.length}/${songs.length} bài hát`;
    if (!rows.length) return App.state(list, 'empty', { icon: '🔎', title: 'Không có bài hát phù hợp', text: 'Thử bỏ bớt bộ lọc hoặc đổi từ khóa tìm kiếm.', actionLabel: 'Xóa bộ lọc', onAction: () => { App.$('#q').value = ''; App.$('#genre').value = ''; App.$('#level').value = ''; App.$('#favOnly').checked = false; draw(); } });
    list.innerHTML = `<div class="grid grid-cards">${rows.map(s => {
      const gn = genres[s.genreId] || {}, isFav = f.includes(s.id);
      return `<article class="card item-card" style="border-top:5px solid ${App.esc(gn.color || '#6d4aff')}"><div class="row-between"><div class="meta"><span class="badge badge-primary">${App.esc(gn.name || '—')}</span><span class="badge">${App.esc((levels[s.levelId] || {}).name || '')}</span></div>
        <button class="btn btn-ghost btn-icon btn-sm" type="button" data-fav="${s.id}" aria-pressed="${isFav}" aria-label="${isFav ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'} ${App.esc(s.title)}">${isFav ? '❤️' : '🤍'}</button></div>
        <h3>${App.esc(s.title)}</h3><p class="muted small m-0">${App.esc(s.composer)} · Giọng ${App.esc(s.key)} · ${s.bpm} BPM</p><p class="small">${App.esc(s.description)}</p>
        <div class="actions"><button class="btn btn-sm btn-primary" type="button" data-play="${s.id}">${playingId === s.id ? '⏹ Dừng' : '▶ Nghe thử'}</button><a class="btn btn-sm" href="student-note-piano.html?sheet=${s.sheetId}">🎹 Tập chơi</a></div></article>`;
    }).join('')}</div>`;
    App.$$('[data-fav]', list).forEach(b => b.addEventListener('click', () => { const id = +b.dataset.fav, a = favs(); setFavs(a.includes(id) ? a.filter(x => x !== id) : a.concat(id)); draw(); }));
    App.$$('[data-play]', list).forEach(b => b.addEventListener('click', () => {
      const id = +b.dataset.play, was = playingId; stop(); if (was === id) return draw();
      const s = songs.find(x => x.id === id); playingId = id;
      try { player = MelodAudio.playSequence(sheets[s.sheetId].notes, s.bpm, { onEnd: () => { playingId = null; draw(); } }); API.update('songs', id, { plays: s.plays + 1 }, { noSim: true }).then(u => { s.plays = u.plays; }); App.logPractice('listen'); }
      catch (e) { playingId = null; App.toast(e.message, 'error'); }
      draw();
    }));
  };

  App.load(list, () => Promise.all([API.list('songs', { status: 'active' }), API.list('genres', { status: 'active' }), API.list('levels', { status: 'active' }), API.list('sheetNotes')]),
    ([s, g, l, sh]) => {
      genres = App.byId(g); levels = App.byId(l); sheets = App.byId(sh); songs = s.filter(x => genres[x.genreId] && sheets[x.sheetId]);
      App.$('#genre').innerHTML += g.map(x => `<option value="${x.id}">${App.esc(x.name)}</option>`).join('');
      App.$('#level').innerHTML += l.map(x => `<option value="${x.id}">${App.esc(x.name)}</option>`).join('');
      draw();
    }, { empty: { icon: '🎼', title: 'Thư viện đang trống', text: 'Giáo viên chưa thêm bài hát nào. Hãy quay lại sau nhé!' } });
  const re = App.debounce(() => { if (songs.length) draw(); }, 200);
  ['#q'].forEach(s => App.$(s).addEventListener('input', re));
  ['#genre', '#level', '#sort', '#favOnly'].forEach(s => App.$(s).addEventListener('change', re));
  window.addEventListener('pagehide', stop);
});

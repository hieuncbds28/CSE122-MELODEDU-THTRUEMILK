/* visitor-music-overview.html – Giới thiệu khóa học: số liệu, 3 cấp độ, thể loại (chỉ đọc – R) */
App.ready(() => {
  const stats = App.$('#stats'), levels = App.$('#levels'), genres = App.$('#genres');
  App.load(stats, () => Promise.all([API.list('songs', { status: 'active', isPublic: true }), API.list('lessons', { status: 'published' }), API.list('listeningExams', { status: 'published' })], ),
    ([songs, lessons, exams]) => {
      stats.innerHTML = [['🎼', songs.length, 'bài hát công khai'], ['📘', lessons.length, 'bài giảng nhạc lý'], ['🎧', exams.length, 'đề luyện nghe']]
        .map(([i, n, l]) => `<div class="stat"><div class="stat-label">${i} ${l}</div><div class="stat-value">${n}</div></div>`).join('');
    }, { allowEmpty: true, layout: 'rows', count: 1 });

  App.load(levels, () => Promise.all([API.list('levels', { status: 'active' }), API.list('lessons', { status: 'published' }), API.list('songs', { status: 'active' })]),
    ([lv, lessons, songs]) => {
      levels.innerHTML = `<div class="grid grid-cards">${lv.map((l, i) => `<article class="card item-card"><span class="badge badge-primary">Cấp ${i + 1}</span><h3>${App.esc(l.name)}</h3><p class="muted">${App.esc(l.description)}</p>
        <p class="small"><strong>${lessons.filter(x => x.levelId === l.id).length}</strong> bài giảng · <strong>${songs.filter(x => x.levelId === l.id).length}</strong> bài hát</p></article>`).join('')}</div>`;
    }, { count: 3 });

  App.load(genres, () => API.list('genres', { status: 'active' }), rows => {
    genres.innerHTML = `<div class="grid grid-cards">${rows.map(g => `<article class="card" style="border-top:5px solid ${App.esc(g.color)}"><h3>${App.esc(g.name)}</h3><p class="muted small m-0">${App.esc(g.description)}</p></article>`).join('')}</div>`;
  }, { count: 3, empty: { title: 'Chưa có thể loại', text: 'Quản trị viên chưa cấu hình thể loại nhạc.' } });
});

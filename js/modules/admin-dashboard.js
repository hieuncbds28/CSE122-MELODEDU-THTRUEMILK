App.ready(() => {
  const $ = App.$;
  const stats = $('#stats');
  const fetchAll = () => Promise.all([
    API.list('users'), API.list('songs'), API.list('genres'), API.list('classes')
  ]);

  function render([users, songs, genres, classes]) {
    const active = users.filter(u => u.status === 'active');
    const cards = [
      ['Tài khoản hoạt động', active.length],
      ['Học sinh', active.filter(u => u.role === 'student').length],
      ['Giáo viên', active.filter(u => u.role === 'teacher').length],
      ['Lớp đang mở', classes.filter(c => c.status === 'active').length],
      ['Bài hát đang mở', songs.filter(s => s.status === 'active').length]
    ];
    stats.innerHTML = cards.map(([label, total]) =>
      `<div class="stat"><div class="stat-label">${label}</div><div class="stat-value">${total}</div></div>`
    ).join('');
    const roleCount = ['student', 'teacher', 'admin'].map(r => users.filter(u => u.role === r && u.status !== 'archived').length), P = Charts.palette();
    Charts.doughnut($('#roleChart'), { title: 'Người dùng theo vai trò', labels: ['Học sinh', 'Giáo viên', 'Quản trị'], values: roleCount, colors: [P[0], P[1], P[2]], centerLabel: 'người dùng' }); Charts.legend($('#roleLegend'), ['Học sinh (' + roleCount[0] + ')', 'Giáo viên (' + roleCount[1] + ')', 'Quản trị (' + roleCount[2] + ')'], [P[0], P[1], P[2]]);
    const gCount = genres.filter(g => g.status === 'active').map(g => ({ n: g.name, v: songs.filter(s => s.genreId === g.id && s.status === 'active').length }));
    Charts.bar($('#genreChart'), { title: 'Bài hát theo thể loại', labels: gCount.map(x => x.n), series: [{ name: 'Bài hát', values: gCount.map(x => x.v) }] });
    $('#genreSummary').textContent = gCount.map(x => x.n + ' (' + x.v + ')').join(' · ') || 'Chưa có thể loại.';
    $('#todo').textContent = users.filter(u => u.status === 'pending').length + ' tài khoản chờ duyệt';
  }
  const refresh = () => App.load(stats, fetchAll, render, { layout: 'rows', count: 1 });
  refresh();
});

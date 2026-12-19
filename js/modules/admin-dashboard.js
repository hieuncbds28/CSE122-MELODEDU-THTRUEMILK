App.ready(() => {
  const $ = App.$;
  const stats = $('#stats');
  const fetchAll = () =>
    Promise.all([
      API.list('users'),
      API.list('songs'),
      API.list('genres'),
      API.list('classes'),
      API.list('feedbacks', { _sort: 'createdAt', _order: 'desc' }),
    ]);

  function render([users, songs, genres, classes, fbs]) {
    const active = users.filter((u) => u.status === 'active');
    const cards = [
      ['Tài khoản hoạt động', active.length],
      ['Học sinh', active.filter((u) => u.role === 'student').length],
      ['Giáo viên', active.filter((u) => u.role === 'teacher').length],
      ['Lớp đang mở', classes.filter((c) => c.status === 'active').length],
      ['Bài hát đang mở', songs.filter((s) => s.status === 'active').length],
    ];
    stats.innerHTML = cards
      .map(
        ([label, total]) =>
          `<div class="stat"><div class="stat-label">${label}</div><div class="stat-value">${total}</div></div>`,
      )
      .join('');
    const roleCount = ['student', 'teacher', 'admin'].map(
        (r) => users.filter((u) => u.role === r && u.status !== 'archived').length,
      ),
      P = Charts.palette();
    Charts.doughnut($('#roleChart'), {
      title: 'Người dùng theo vai trò',
      labels: ['Học sinh', 'Giáo viên', 'Quản trị'],
      values: roleCount,
      colors: [P[0], P[1], P[2]],
      centerLabel: 'người dùng',
    });
    Charts.legend(
      $('#roleLegend'),
      [
        'Học sinh (' + roleCount[0] + ')',
        'Giáo viên (' + roleCount[1] + ')',
        'Quản trị (' + roleCount[2] + ')',
      ],
      [P[0], P[1], P[2]],
    );
    const gCount = genres
      .filter((g) => g.status === 'active')
      .map((g) => ({
        n: g.name,
        v: songs.filter((s) => s.genreId === g.id && s.status === 'active').length,
      }));
    Charts.bar($('#genreChart'), {
      title: 'Bài hát theo thể loại',
      labels: gCount.map((x) => x.n),
      series: [{ name: 'Bài hát', values: gCount.map((x) => x.v) }],
    });
    $('#genreSummary').textContent =
      gCount.map((x) => x.n + ' (' + x.v + ')').join(' · ') || 'Chưa có thể loại.';
    const pendingUsers = users.filter((u) => u.role === 'teacher' && u.status === 'pending');
    const newFb = fbs.filter((f) => f.status === 'new');
    const todo = $('#todo'),
      items = [];
    pendingUsers.forEach((u) =>
      items.push(
        `<li><div><strong>${App.esc(u.name)}</strong><div class="small muted">Xin làm giáo viên · ${App.esc(u.email)}</div></div><div class="row"><button class="btn btn-sm btn-primary" type="button" data-approve="${u.id}">Duyệt</button><button class="btn btn-sm btn-danger" type="button" data-deny="${u.id}">Từ chối</button></div></li>`,
      ),
    );
    newFb.forEach((f) =>
      items.push(
        `<li><div><strong>💬 ${App.esc(f.name)}</strong><div class="small muted">${App.esc(f.message.slice(0, 80))}${f.message.length > 80 ? '…' : ''}</div></div><button class="btn btn-sm" type="button" data-seen="${f.id}">Đã xem</button></li>`,
      ),
    );
    todo.innerHTML = items.length
      ? `<ul class="list">${items.join('')}</ul>`
      : '<p class="muted">🎉 Không có việc nào cần xử lý.</p>';
    $('#feedback').innerHTML = fbs.length
      ? `<ul class="list">${fbs.map((f) => `<li><div><strong>${App.esc(f.name)}</strong> <span class="small muted">${App.timeAgo(f.createdAt)}</span><div class="small">${f.songTitle ? '🎵 ' + App.esc(f.songTitle) + ' — ' : ''}${App.esc(f.message)}</div></div><div>${App.badge(f.status)}${f.status !== 'done' ? `<button class="btn btn-sm mt" type="button" data-done="${f.id}">Xử lý xong</button>` : ''}</div></li>`).join('')}</ul>`
      : '<p class="muted">Chưa có góp ý nào từ khách.</p>';
  }
  const refresh = () => App.load(stats, fetchAll, render, { layout: 'rows', count: 1 });
  refresh();

  document.getElementById('main').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-approve],[data-deny],[data-seen],[data-done]');
    if (!button || button.disabled) return;
    const { approve, deny, seen, done } = button.dataset;
    if (
      deny &&
      !(await App.confirm({
        title: 'Từ chối đăng ký',
        message: 'Tài khoản sẽ được lưu trữ và không thể đăng nhập.',
        danger: true,
        okLabel: 'Từ chối',
      }))
    )
      return;
    const controls = document.querySelectorAll('#todo button, #feedback button');
    controls.forEach((b) => (b.disabled = true));
    try {
      if (approve || deny) {
        const account = await API.get('users', approve || deny);
        if (account.role !== 'teacher' || account.status !== 'pending') {
          throw new Error('Yêu cầu đã thay đổi. Hãy tải lại trang.');
        }
        await API.update('users', account.id, { status: approve ? 'active' : 'archived' });
        if (approve)
          await API.notify(
            account.id,
            'user',
            'Tài khoản đã được duyệt',
            'Bạn có thể đăng nhập với vai trò giáo viên.',
            'teacher-dashboard.html',
          );
        App.toast(approve ? 'Đã duyệt giáo viên' : 'Đã từ chối yêu cầu', 'success');
      } else {
        const feedback = await API.get('feedbacks', seen || done);
        await API.update('feedbacks', feedback.id, { status: seen ? 'seen' : 'done' });
        App.toast('Đã cập nhật góp ý', 'success');
      }
      await refresh();
    } catch (err) {
      App.toast(err.message, 'error');
      controls.forEach((b) => (b.disabled = false));
    }
  });
});

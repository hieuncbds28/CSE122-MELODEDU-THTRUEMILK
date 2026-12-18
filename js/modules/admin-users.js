App.ready(me => {
  const $ = App.$, PAGE = 8; let users = [], classes = [], page = 1;
  const ROLE = { student: 'Học sinh', teacher: 'Giáo viên', admin: 'Quản trị' }, COLORS = ['#6d4aff', '#ff8a3d', '#0ea5a4', '#e11d74', '#2563eb', '#16a34a', '#9333ea', '#d97706'];
  const cname = id => (classes.find(c => c.id === id) || {}).name || '—';

  function drawUsers() {
    const q = $('#q').value.trim().toLowerCase(), r = $('#role').value, s = $('#status').value, box = $('#userList');
    const rows = users.filter(u => (!r || u.role === r) && (!s || u.status === s) && (!q || (u.name + ' ' + u.email).toLowerCase().includes(q)));
    if (!rows.length) { $('#pager').innerHTML = ''; return App.state(box, 'empty', { icon: '👥', title: 'Không tìm thấy người dùng', text: 'Thử đổi bộ lọc hoặc từ khóa.' }); }
    page = Math.min(page, Math.ceil(rows.length / PAGE)); const slice = rows.slice((page - 1) * PAGE, page * PAGE);
    box.innerHTML = `<div class="table-wrap"><table class="responsive" aria-label="Danh sách tài khoản"><thead><tr><th>Người dùng</th><th>Vai trò</th><th>Lớp</th><th>Trạng thái</th></tr></thead><tbody>${slice.map(u => `<tr>
      <td data-label="Người dùng"><div class="row"><div><strong>${App.esc(u.name)}</strong>${u.id === me.id ? ' <span class="badge badge-info">Bạn</span>' : ''}<div class="small muted">${App.esc(u.email)}</div></div></div></td>
      <td data-label="Vai trò">${ROLE[u.role]}</td><td data-label="Lớp">${u.role === 'student' ? App.esc(cname(u.classId)) : '—'}</td><td data-label="Trạng thái">${App.badge(u.status)}</td>
      </tr>`).join('')}</tbody></table></div>`;
    App.pager($('#pager'), rows.length, page, PAGE, p => { page = p; drawUsers(); });
  }
  function drawClasses() {
    const box = $('#classList'); if (!classes.length) return App.state(box, 'empty', { icon: '🏫', title: 'Chưa có lớp học', text: 'Thêm lớp để gán học sinh và giáo viên.', actionLabel: '+ Thêm lớp', onAction: () => classForm() });
    box.innerHTML = `<div class="grid grid-cards">${classes.map(c => { const n = users.filter(u => u.classId === c.id && u.status !== 'archived').length, t = users.find(u => u.id === c.teacherId); return `<article class="card item-card"><div class="meta">${App.badge(c.status)}<span class="badge">Khối ${c.grade}</span></div><h3>${App.esc(c.name)}</h3><p class="small muted">GV: ${App.esc(t ? t.name : '—')}</p><p class="small"><strong>${n}</strong> học sinh</p>
      </article>`;}).join('')}</div>`;
  }
  function loadAll() {
    return Promise.all([App.load($('#userList'), () => Promise.all([API.list('users', { _sort: 'createdAt', _order: 'desc' }), API.list('classes')]), ([u, c]) => { users = u; classes = c; drawUsers(); drawClasses(); }, { layout: 'rows', count: 3 }),
      Promise.resolve()]);
  }
  const tabs = App.tabs($('[role=tablist]').parentNode, { initial: 'users' });
  loadAll();
  const re = App.debounce(() => { page = 1; if (users.length) drawUsers(); }, 200); $('#q').addEventListener('input', re); $('#role').addEventListener('change', re); $('#status').addEventListener('change', re);
});

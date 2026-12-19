/* =====================================================
   admin-user-management.html – CRUD tài khoản (users) và lớp học (classes)
   Quy tắc: không tự khóa/xóa chính mình; email không trùng; mật khẩu bắt buộc khi tạo; xóa mềm = Lưu trữ / Vô hiệu hóa.
   ===================================================== */
App.ready((me) => {
  const $ = App.$,
    PAGE = 8;
  let users = [],
    classes = [],
    page = 1;
  const ROLE = { student: 'Học sinh', teacher: 'Giáo viên', admin: 'Quản trị' },
    COLORS = [
      '#6d4aff',
      '#ff8a3d',
      '#0ea5a4',
      '#e11d74',
      '#2563eb',
      '#16a34a',
      '#9333ea',
      '#d97706',
    ];
  const cname = (id) => (classes.find((c) => c.id === id) || {}).name || '—';

  // ================= TÀI KHOẢN =================
  function userForm(u) {
    const editing = !!u;
    App.formModal({
      title: editing ? 'Sửa tài khoản' : 'Tạo tài khoản',
      submitLabel: editing ? 'Lưu thay đổi' : 'Tạo tài khoản',
      fields: [
        {
          name: 'name',
          label: 'Họ và tên',
          required: true,
          minLength: 3,
          maxLength: 60,
          full: true,
        },
        {
          name: 'email',
          label: 'Email',
          type: 'email',
          required: true,
          validate: (v) =>
            users.some(
              (x) => x.email.toLowerCase() === v.toLowerCase() && (!editing || x.id !== u.id),
            )
              ? 'Email này đã được dùng cho tài khoản khác.'
              : '',
        },
        {
          name: 'phone',
          label: 'Số điện thoại',
          pattern: /^[0-9 +]{9,14}$/,
          patternMsg: 'Số điện thoại chỉ gồm 9–14 chữ số.',
        },
        {
          name: 'role',
          label: 'Vai trò',
          type: 'select',
          required: true,
          options: Object.entries(ROLE).map(([value, label]) => ({ value, label })),
        },
        {
          name: 'classId',
          label: 'Lớp (học sinh)',
          type: 'select',
          options: [{ value: '', label: '— Không gán —' }].concat(
            classes
              .filter((c) => c.status === 'active')
              .map((c) => ({ value: c.id, label: c.name })),
          ),
        },
        {
          name: 'status',
          label: 'Trạng thái',
          type: 'select',
          required: true,
          options: [
            { value: 'active', label: 'Đang hoạt động' },
            { value: 'pending', label: 'Đang chờ duyệt' },
            { value: 'disabled', label: 'Vô hiệu hóa' },
            { value: 'archived', label: 'Lưu trữ' },
          ],
        },
        {
          name: 'password',
          label: editing ? 'Mật khẩu mới (bỏ trống nếu giữ nguyên)' : 'Mật khẩu (≥ 6 ký tự)',
          type: 'password',
          required: !editing,
          validate: (v) => (v && v.length < 6 ? 'Mật khẩu cần ít nhất 6 ký tự.' : ''),
          autocomplete: 'new-password',
        },
      ],
      values: editing
        ? Object.assign({}, u, { password: '' })
        : { role: 'student', status: 'active' },
      onSubmit: (v) => {
        if (editing && u.id === me.id && (v.status !== 'active' || v.role !== 'admin'))
          throw new Error('Bạn không thể tự khóa hoặc hạ quyền chính mình.');
        const data = {
          name: v.name,
          email: v.email.toLowerCase(),
          phone: v.phone,
          role: v.role,
          status: v.status,
          classId:
            v.role === 'student' && v.classId
              ? classes.find((c) => String(c.id) === v.classId).id
              : null,
        };
        if (v.password) data.password = v.password;
        return editing
          ? API.update('users', u.id, data)
          : API.create(
              'users',
              Object.assign(
                { bio: '', avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)] },
                data,
                { password: v.password },
              ),
            );
      },
    }).then((r) => {
      if (r) {
        App.toast(editing ? 'Đã cập nhật tài khoản' : 'Đã tạo tài khoản', 'success');
        loadAll();
      }
    });
  }
  const setUser = (u, patch, msg) => {
    if (u.id === me.id && patch.status !== 'active')
      return App.toast('Bạn không thể khóa hoặc lưu trữ chính mình.', 'warn');
    return API.update('users', u.id, patch)
      .then(() => {
        App.toast(msg, 'success');
        loadAll();
      })
      .catch((e) => App.toast(e.message, 'error'));
  };

  function drawUsers() {
    const q = $('#q').value.trim().toLowerCase(),
      r = $('#role').value,
      s = $('#status').value,
      box = $('#userList');
    const rows = users.filter(
      (u) =>
        (!r || u.role === r) &&
        (!s || u.status === s) &&
        (!q || (u.name + ' ' + u.email).toLowerCase().includes(q)),
    );
    if (!rows.length) {
      $('#pager').innerHTML = '';
      return App.state(box, 'empty', {
        icon: '👥',
        title: 'Không tìm thấy người dùng',
        text: 'Thử đổi bộ lọc hoặc từ khóa.',
      });
    }
    page = Math.min(page, Math.ceil(rows.length / PAGE));
    const slice = rows.slice((page - 1) * PAGE, page * PAGE);
    box.innerHTML = `<div class="table-wrap"><table class="responsive" aria-label="Danh sách tài khoản"><thead><tr><th>Người dùng</th><th>Vai trò</th><th>Lớp</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${slice
      .map(
        (u) => `<tr>
      <td data-label="Người dùng"><div class="row"><div><strong>${App.esc(u.name)}</strong>${u.id === me.id ? ' <span class="badge badge-info">Bạn</span>' : ''}<div class="small muted">${App.esc(u.email)}</div></div></div></td>
      <td data-label="Vai trò">${ROLE[u.role]}</td><td data-label="Lớp">${u.role === 'student' ? App.esc(cname(u.classId)) : '—'}</td><td data-label="Trạng thái">${App.badge(u.status)}</td>
      <td class="td-actions"><div class="actions"><button class="btn btn-sm" type="button" data-a="edit" data-id="${u.id}">Sửa</button>
      ${u.status === 'pending' ? `<button class="btn btn-sm btn-primary" type="button" data-a="approve" data-id="${u.id}">Duyệt</button>` : ''}
      ${u.status === 'active' ? `<button class="btn btn-sm" type="button" data-a="disable" data-id="${u.id}">Vô hiệu hóa</button>` : ''}${u.status === 'disabled' || u.status === 'archived' ? `<button class="btn btn-sm btn-primary" type="button" data-a="enable" data-id="${u.id}">Kích hoạt</button>` : ''}
      ${u.status !== 'archived' ? `<button class="btn btn-sm" type="button" data-a="archive" data-id="${u.id}">Lưu trữ</button>` : ''}</div></td></tr>`,
      )
      .join('')}</tbody></table></div>`;
    App.pager($('#pager'), rows.length, page, PAGE, (p) => {
      page = p;
      drawUsers();
    });
  }
  $('#userList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const u = users.find((x) => String(x.id) === b.dataset.id);
    if (!u) return;
    ({
      edit: () => userForm(u),
      approve: () =>
        setUser(u, { status: 'active' }, 'Đã duyệt tài khoản').then(() =>
          API.notify(
            u.id,
            'user',
            'Tài khoản đã được duyệt',
            'Bạn có thể đăng nhập.',
            'login.html',
          ),
        ),
      enable: () => setUser(u, { status: 'active' }, 'Đã kích hoạt tài khoản'),
      disable: () =>
        App.confirm({
          title: 'Vô hiệu hóa tài khoản',
          message: `${App.esc(u.name)} sẽ không thể đăng nhập cho đến khi được kích hoạt lại.`,
          okLabel: 'Vô hiệu hóa',
        }).then((ok) => ok && setUser(u, { status: 'disabled' }, 'Đã vô hiệu hóa')),
      archive: () =>
        App.confirm({
          title: 'Lưu trữ tài khoản',
          message: `Lưu trữ ${App.esc(u.name)}? Dữ liệu học tập vẫn được giữ.`,
          okLabel: 'Lưu trữ',
        }).then((ok) => ok && setUser(u, { status: 'archived' }, 'Đã lưu trữ')),
    })[b.dataset.a]();
  });

  // ================= LỚP HỌC =================
  function classForm(c) {
    const editing = !!c,
      teachers = users.filter((u) => u.role === 'teacher' && u.status === 'active');
    App.formModal({
      title: editing ? 'Sửa lớp học' : 'Thêm lớp học',
      submitLabel: editing ? 'Lưu thay đổi' : 'Thêm lớp',
      fields: [
        {
          name: 'name',
          label: 'Tên lớp',
          required: true,
          minLength: 3,
          maxLength: 40,
          full: true,
          validate: (v) =>
            classes.some(
              (x) => x.name.toLowerCase() === v.toLowerCase() && (!editing || x.id !== c.id),
            )
              ? 'Tên lớp đã tồn tại.'
              : '',
        },
        { name: 'grade', label: 'Khối', type: 'number', min: 1, max: 12, required: true },
        {
          name: 'teacherId',
          label: 'Giáo viên phụ trách',
          type: 'select',
          required: true,
          options: teachers.map((t) => ({ value: t.id, label: t.name })),
        },
        {
          name: 'status',
          label: 'Trạng thái',
          type: 'select',
          required: true,
          options: [
            { value: 'active', label: 'Đang hoạt động' },
            { value: 'archived', label: 'Lưu trữ' },
          ],
        },
      ],
      values: editing
        ? c
        : { status: 'active', grade: 6, teacherId: teachers[0] && teachers[0].id },
      onSubmit: (v) => {
        if (!teachers.length) throw new Error('Chưa có giáo viên đang hoạt động để phụ trách lớp.');
        if (classes.some((x) => x.id !== c?.id && x.name.toLowerCase() === v.name.toLowerCase()))
          throw new Error('Tên lớp đã tồn tại.');
        const data = {
          name: v.name,
          grade: v.grade,
          teacherId: teachers.find((t) => String(t.id) === v.teacherId).id,
          status: v.status,
        };
        return editing ? API.update('classes', c.id, data) : API.create('classes', data);
      },
    }).then((r) => {
      if (r) {
        App.toast(editing ? 'Đã cập nhật lớp' : 'Đã thêm lớp', 'success');
        loadAll();
      }
    });
  }
  function drawClasses() {
    const box = $('#classList');
    if (!classes.length)
      return App.state(box, 'empty', {
        icon: '🏫',
        title: 'Chưa có lớp học',
        text: 'Thêm lớp để gán học sinh và giáo viên.',
        actionLabel: '+ Thêm lớp',
        onAction: () => classForm(),
      });
    box.innerHTML = `<div class="grid grid-cards">${classes
      .map((c) => {
        const n = users.filter((u) => u.classId === c.id && u.status !== 'archived').length,
          t = users.find((u) => u.id === c.teacherId);
        return `<article class="card item-card"><div class="meta">${App.badge(c.status)}<span class="badge">Khối ${c.grade}</span></div><h3>${App.esc(c.name)}</h3><p class="small muted">GV: ${App.esc(t ? t.name : '—')}</p><p class="small"><strong>${n}</strong> học sinh</p>
      <div class="actions"><button class="btn btn-sm" type="button" data-c="edit" data-id="${c.id}">Sửa</button><button class="btn btn-sm btn-danger" type="button" data-c="delete" data-id="${c.id}" aria-label="Xóa ${App.esc(c.name)}">Xóa</button></div></article>`;
      })
      .join('')}</div>`;
  }
  $('#classList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    const c = classes.find((x) => String(x.id) === b.dataset.id);
    if (!c) return;
    if (b.dataset.c === 'edit') return classForm(c);
    const n = users.filter((u) => u.classId === c.id).length;
    if (n)
      return App.toast(
        `Lớp còn ${n} học sinh. Hãy chuyển học sinh sang lớp khác hoặc chọn “Lưu trữ” khi sửa lớp.`,
        'warn',
      );
    App.confirm({
      title: 'Xóa lớp',
      message: `Xóa lớp ${App.esc(c.name)}?`,
      danger: true,
      okLabel: 'Xóa',
    }).then(
      (ok) =>
        ok &&
        API.remove('classes', c.id)
          .then(() => {
            App.toast('Đã xóa lớp', 'success');
            loadAll();
          })
          .catch((er) => App.toast(er.message, 'error')),
    );
  });

  function loadAll() {
    return Promise.all([
      App.load(
        $('#userList'),
        () =>
          Promise.all([
            API.list('users', { _sort: 'createdAt', _order: 'desc' }),
            API.list('classes'),
          ]),
        ([u, c]) => {
          users = u;
          classes = c;
          $('#addUser').disabled = $('#addClass').disabled = false;
          drawUsers();
          drawClasses();
        },
        { layout: 'rows', count: 3 },
      ),
      Promise.resolve(),
    ]);
  }
  const tabs = App.tabs($('[role=tablist]').parentNode, { initial: 'users' });
  loadAll();
  $('#addUser').addEventListener('click', () => userForm());
  $('#addClass').addEventListener('click', () =>
    users.length ? classForm() : App.toast('Đang tải dữ liệu…', 'warn'),
  );
  const re = App.debounce(() => {
    page = 1;
    if (users.length) drawUsers();
  }, 200);
  $('#q').addEventListener('input', re);
  $('#role').addEventListener('change', re);
  $('#status').addEventListener('change', re);
});

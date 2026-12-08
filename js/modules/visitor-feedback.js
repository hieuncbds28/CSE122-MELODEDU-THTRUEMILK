/* visitor-music-feedback.html – Gửi góp ý (C) và xem góp ý gần đây (R) */
App.ready(() => {
  const form = App.$('#fbForm'), recent = App.$('#recent'), TYPE = { song: 'Đề xuất bài hát', feature: 'Đề xuất tính năng', bug: 'Báo lỗi' };
  App.liveClear(form);
  const loadRecent = () => App.load(recent, () => API.list('feedbacks', { _sort: 'createdAt', _order: 'desc' }), rows => {
    recent.innerHTML = `<ul class="list">${rows.slice(0, 6).map(f => `<li class="items-start"><div><strong>${App.esc(f.name)}</strong> <span class="badge badge-info">${TYPE[f.type] || f.type}</span>
      ${f.songTitle ? `<div class="small">🎵 ${App.esc(f.songTitle)}</div>` : ''}<div class="small muted">${App.esc(f.message)}</div><div class="small muted">${App.timeAgo(f.createdAt)}</div></div>${App.badge(f.status)}</li>`).join('')}</ul>`;
  }, { layout: 'rows', count: 2, empty: { icon: '💬', title: 'Chưa có góp ý nào', text: 'Hãy là người đầu tiên gửi góp ý.' } });
  loadRecent();

  const msg = form.elements.message, count = App.$('#count');
  msg.addEventListener('input', () => { count.textContent = msg.value.length; });
  const sync = () => App.$('#songField').classList.toggle('hidden', form.elements.type.value !== 'song');
  form.elements.type.addEventListener('change', sync); sync();

  form.addEventListener('submit', e => {
    e.preventDefault(); App.$('#fbOk').classList.add('hidden');
    const songRequired = form.elements.type.value === 'song';
    const v = App.checkForm(form, {
      name: { label: 'Họ tên', required: true, minLength: 2, maxLength: 50 },
      email: { label: 'Email', required: true, email: true },
      songTitle: { label: 'Tên bài hát', required: songRequired, maxLength: 80 },
      message: { label: 'Nội dung', required: true, minLength: 10, maxLength: 500 }
    }); if (!v) return;
    const btn = App.$('[type=submit]', form); App.setBusy(btn, true, 'Đang gửi…');
    API.create('feedbacks', { name: v.name, email: v.email, type: form.elements.type.value, songTitle: songRequired ? v.songTitle : '', message: v.message, status: 'new' })
      .then(() => {
        API.notify(1, 'feedback', 'Góp ý mới từ khách', `${v.name} vừa gửi góp ý.`, 'admin-dashboard.html');
        form.reset(); count.textContent = '0'; sync(); App.$('#fbOk').classList.remove('hidden'); App.toast('Đã gửi góp ý', 'success'); loadRecent();
      }).catch(err => App.toast(err.message, 'error')).finally(() => App.setBusy(btn, false));
  });
});

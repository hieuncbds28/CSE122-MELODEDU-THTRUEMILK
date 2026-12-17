/* student-dashboard.html – Tiến độ học: thống kê, biểu đồ điểm, thẻ ôn hôm nay, bài giảng mới, đề gợi ý */
App.ready(user => {
  App.$('#hello').textContent = 'Xin chào, ' + user.name.split(' ').slice(-1)[0] + '! 👋';
  const load = () => Promise.all([API.list('submissions', { studentId: user.id }), API.list('listeningExams', { status: 'published' }), API.list('lessons', { status: 'published', _sort: 'createdAt', _order: 'desc' }), API.list('flashcards'), API.list('notifications', { userId: user.id, read: false })]);
  const stats = App.$('#stats');
  App.load(stats, load, ([subs, exams, lessons, cards, notes]) => {
    const exById = App.byId(exams), graded = subs.filter(s => s.status === 'graded'), st = App.practiceStats(user.id);
    const avg = graded.length ? App.round1(App.avg(graded.map(App.scoreOf))) : null;
    stats.innerHTML = [
      ['Điểm nghe trung bình', avg === null ? '—' : avg + '/10', graded.length + ' bài đã chấm'], ['Chuỗi ngày luyện', st.streak + ' 🔥', 'Hôm nay: ' + st.today + ' hoạt động'],
      ['Bài đang chờ chấm', subs.filter(s => s.status === 'pending').length, 'Giáo viên sẽ phản hồi sớm'], ['Thông báo mới', notes.length, '<a href="notifications.html">Xem thông báo</a>']
    ].map(([l, v, n]) => `<div class="stat"><div class="stat-label">${l}</div><div class="stat-value">${v}</div><div class="stat-note">${n}</div></div>`).join('');

    // biểu đồ điểm
    const recent = graded.sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt)).slice(-6);
    const cv = App.$('#hist');
    if (recent.length) Charts.bar(cv, { title: 'Điểm bài nghe', labels: recent.map(s => (exById[s.examId] || {}).title || 'Đề #' + s.examId), series: [{ name: 'Điểm', values: recent.map(App.scoreOf) }], max: 10 });
    else { cv.replaceWith(Object.assign(App.el('div', 'state', '<p class="muted">Chưa có bài nào được chấm. Hãy làm bài nghe đầu tiên!</p>'))); }

    // thẻ ôn hôm nay (3 thẻ cố định theo ngày)
    const day = Math.floor(Date.now() / 864e5), pick = [0, 1, 2].map(i => cards[(day * 3 + i) % cards.length]);
    App.$('#daily').innerHTML = `<ul class="list">${pick.map(c => `<li class="items-start"><div><strong>${App.esc(c.front)}</strong>${c.notes.length ? `<div class="small muted">${c.notes.map(n => MelodAudio.label(n)).join(' – ')}?</div>` : ''}<details class="small"><summary>Xem đáp án</summary>${App.esc(c.back)}</details></div>${c.notes.length ? `<button class="btn btn-sm" type="button" data-hear="${c.notes.join(',')}" aria-label="Nghe nốt">🔊</button>` : ''}</li>`).join('')}</ul>`;
    App.$$('[data-hear]', App.$('#daily')).forEach(b => b.addEventListener('click', () => { try { MelodAudio.playSequence(b.dataset.hear.split(',').map(n => ({ n, d: 1.5 })), 80); } catch (e) { App.toast(e.message, 'error'); } }));

    App.$('#lessons').innerHTML = `<ul class="list">${lessons.slice(0, 4).map(l => `<li class="items-start"><div><strong>${App.esc(l.title)}</strong><div class="small muted">${App.esc(l.summary)}</div></div><span class="badge badge-primary">${App.TOPIC_LABEL[l.topic] || ''}</span></li>`).join('')}</ul>`;
    const done = new Set(subs.filter(s => s.status !== 'canceled').map(s => s.examId)), todo = exams.filter(e => !done.has(e.id));
    App.$('#todo').innerHTML = todo.length ? `<ul class="list">${todo.slice(0, 4).map(e => `<li><div><strong>${App.esc(e.title)}</strong><div class="small muted">${e.questions.length} câu · ~${e.durationMin} phút</div></div><a class="btn btn-sm btn-primary" href="student-listening-test.html?exam=${e.id}">Làm bài</a></li>`).join('')}</ul>` : '<p class="muted">🎉 Bạn đã làm hết các đề hiện có. Có thể làm lại để cải thiện điểm!</p>';
    const rec = subs.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)).slice(0, 5), box = App.$('#recent');
    box.innerHTML = rec.length ? `<div class="table-wrap"><table class="responsive"><thead><tr><th>Đề</th><th>Nộp lúc</th><th>Điểm</th><th>Trạng thái</th></tr></thead><tbody>${rec.map(s => `<tr><td data-label="Đề">${App.esc((exById[s.examId] || {}).title || '#' + s.examId)}</td><td data-label="Nộp lúc">${App.fmtDate(s.submittedAt)}</td><td data-label="Điểm">${s.status === 'graded' ? App.scoreOf(s) + '/10' : '—'}</td><td data-label="Trạng thái">${App.badge(s.status)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Bạn chưa nộp bài nào.</p>';
  }, { layout: 'rows', count: 1, allowEmpty: true });
});

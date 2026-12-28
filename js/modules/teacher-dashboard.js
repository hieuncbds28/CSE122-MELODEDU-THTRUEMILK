/* teacher-dashboard.html – Tổng quan giáo viên: số liệu lớp, biểu đồ điểm, bài chờ chấm, đề của tôi */
App.ready(user => {
  const stats = App.$('#stats');
  const pending = App.$('#pending');
  const myExams = App.$('#myExams');
  const cv = App.$('#classChart');
  const chartState = App.$('#chartState');
  const classFilter = App.$('#classFilter');
  const subHead = App.$('#subHead');

  App.$('#hello').textContent = 'Xin chào, ' + user.name.split(' ').slice(-1)[0] + '! 👋';

  let cache = null;

  function renderPending() {
    if (!cache) return;
    const cid = classFilter.value;
    const stById = App.byId(cache.students);
    const exById = App.byId(cache.exams);
    const rows = cache.subs
      .filter(s => s.status === 'pending')
      .filter(s => {
        if (!cid) return true;
        const st = stById[s.studentId];
        return st && String(st.classId) === cid;
      })
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

    if (!rows.length) {
      App.state(pending, 'empty', {
        icon: '✅',
        title: 'Không có bài chờ chấm',
        text: cid ? 'Lớp này hiện không có bài nộp nào đang chờ.' : 'Tất cả bài nộp đã được xử lý.'
      });
      return;
    }

    pending.innerHTML = `<ul class="list">${rows.slice(0, 6).map(s => {
      const st = stById[s.studentId] || { name: 'Học sinh #' + s.studentId };
      const ex = exById[s.examId] || { title: 'Đề #' + s.examId };
      return `<li class="items-start">
        <div>
          <strong>${App.esc(st.name)}</strong>
          <div class="small muted">${App.esc(ex.title)} · ${App.esc(App.timeAgo(s.submittedAt))}</div>
        </div>
        <div class="row">
          ${App.badge('pending')}
          <a class="btn btn-sm btn-primary" href="teacher-listening-grading.html?id=${s.id}">Chấm</a>
        </div>
      </li>`;
    }).join('')}</ul>`;
  }

  function run() {
    App.state(stats, 'loading', { layout: 'rows', count: 1 });
    App.state(pending, 'loading', { layout: 'rows', count: 2 });
    App.state(myExams, 'loading', { layout: 'rows', count: 2 });
    chartState.innerHTML = '';
    cv.hidden = true;

    App.teacherData(user).then(data => {
      cache = data;
      const { myClasses, students, exams, subs } = data;

      if (!myClasses.length) {
        subHead.textContent = 'Theo dõi lớp phụ trách, bài chờ chấm và đề luyện nghe.';
        App.state(stats, 'empty', {
          icon: '🏫',
          title: 'Chưa có lớp phụ trách',
          text: 'Bạn chưa được phân công lớp học nào hoặc dữ liệu đang trống.'
        });
        App.state(chartState, 'empty', {
          icon: '📊',
          title: 'Chưa có dữ liệu biểu đồ',
          text: 'Cần có lớp và bài đã chấm để thống kê điểm trung bình.'
        });
        App.state(pending, 'empty', {
          icon: '📭',
          title: 'Chưa có bài chờ chấm',
          text: 'Các bài nộp từ học sinh sẽ hiển thị tại đây.'
        });
        App.state(myExams, 'empty', {
          icon: '📝',
          title: 'Chưa có đề luyện nghe',
          text: 'Hãy tạo đề luyện nghe đầu tiên cho lớp của bạn.',
          actionLabel: 'Tạo đề nghe',
          onAction: () => App.go('teacher-exam-manage.html')
        });
        return;
      }

      subHead.textContent = 'Phụ trách: ' + myClasses.map(c => c.name).join(' · ');

      const pendingCount = subs.filter(s => s.status === 'pending').length;
      const graded = subs.filter(s => s.status === 'graded');
      const avg = graded.length ? App.round1(App.avg(graded.map(App.scoreOf))) : null;

      stats.innerHTML = [
        ['Lớp phụ trách', myClasses.length, myClasses.map(c => c.name).join(', ')],
        ['Học sinh', students.length, 'Thuộc các lớp đang dạy'],
        ['Bài chờ chấm', pendingCount, '<a href="teacher-listening-grading.html">Chấm bài ngay</a>'],
        ['Điểm TB lớp', avg === null ? '—' : avg + '/10', graded.length + ' bài đã chấm']
      ].map(([l, v, n]) =>
        `<div class="stat"><div class="stat-label">${l}</div><div class="stat-value">${v}</div><div class="stat-note">${n}</div></div>`
      ).join('');

      // Biểu đồ điểm trung bình theo từng lớp
      const stById = App.byId(students);
      const classAvgs = myClasses.map(c => {
        const clsGraded = graded.filter(s => {
          const st = stById[s.studentId];
          return st && st.classId === c.id;
        });
        return clsGraded.length ? App.round1(App.avg(clsGraded.map(App.scoreOf))) : 0;
      });

      if (graded.length) {
        cv.hidden = false;
        chartState.innerHTML = '';
        Charts.bar(cv, {
          title: 'Điểm trung bình theo lớp',
          labels: myClasses.map(c => c.name),
          series: [{ name: 'Điểm TB', values: classAvgs }],
          max: 10
        });
      } else {
        cv.hidden = true;
        App.state(chartState, 'empty', {
          icon: '📊',
          title: 'Chưa có bài đã chấm',
          text: 'Biểu đồ sẽ hiển thị khi có bài nộp được chấm điểm.'
        });
      }

      // Bộ lọc lớp cho danh sách chờ chấm
      const prevClass = classFilter.value;
      classFilter.innerHTML = '<option value="">Mọi lớp</option>' +
        myClasses.map(c => `<option value="${c.id}">${App.esc(c.name)}</option>`).join('');
      if (myClasses.some(c => String(c.id) === prevClass)) classFilter.value = prevClass;
      renderPending();

      // Đề nghe của tôi
      const mine = exams.filter(e => e.createdBy === user.id);
      if (!mine.length) {
        App.state(myExams, 'empty', {
          icon: '📝',
          title: 'Chưa có đề luyện nghe',
          text: 'Tạo đề luyện nghe mới hoặc sinh câu hỏi tự động từ nốt nhạc.',
          actionLabel: 'Tạo đề nghe',
          onAction: () => App.go('teacher-exam-manage.html')
        });
        return;
      }

      myExams.innerHTML = `<div class="table-wrap"><table class="responsive">
        <caption class="sr-only">Danh sách đề luyện nghe do giáo viên tạo</caption>
        <thead><tr>
          <th scope="col">Đề</th>
          <th scope="col">Số câu</th>
          <th scope="col">Trạng thái</th>
          <th scope="col">Lượt nộp</th>
        </tr></thead>
        <tbody>${mine.map(ex => {
          const count = subs.filter(s => s.examId === ex.id && s.status !== 'canceled').length;
          return `<tr>
            <td data-label="Đề"><div class="t-cell-main"><strong>${App.esc(ex.title)}</strong><span class="small">${ex.durationMin || 5} phút</span></div></td>
            <td data-label="Số câu">${(ex.questions || []).length} câu</td>
            <td data-label="Trạng thái">${App.badge(ex.status)}</td>
            <td data-label="Lượt nộp">${count} lượt</td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>`;
    }).catch(err => {
      console.error(err);
      App.state(stats, 'error', { message: err.message, onRetry: run });
      pending.innerHTML = '';
      myExams.innerHTML = '';
      chartState.innerHTML = '';
      cv.hidden = true;
    });
  }

  classFilter.addEventListener('change', renderPending);
  const refreshBtn = App.$('#refreshBtn');
  if (refreshBtn) refreshBtn.addEventListener('click', run);
  window.addEventListener('pageshow', e => { if (e.persisted) run(); });
  run();
});

/* teacher-class-analysis.html – Phân tích kết quả lớp: biểu đồ phổ điểm, kỹ năng cao độ/nhịp, danh sách học sinh & xuất CSV */
App.ready(user => {
  const anStats = App.$('#anStats');
  const distCv = App.$('#distChart');
  const distState = App.$('#distState');
  const kindCv = App.$('#kindChart');
  const kindLegend = App.$('#kindLegend');
  const kindState = App.$('#kindState');
  const studentList = App.$('#studentList');
  const info = App.$('#resultInfo');
  const exportBtn = App.$('#exportCsvBtn');

  const qEl = App.$('#q');
  const classFilter = App.$('#classFilter');
  const examFilter = App.$('#examFilter');
  const tierFilter = App.$('#tierFilter');

  let cache = null;
  let lastRows = [];

  function draw() {
    if (!cache) return;
    const { myClasses, students, subs } = cache;
    const clsById = App.byId(myClasses);

    if (!myClasses.length || !students.length) {
      exportBtn.disabled = true;
      info.textContent = '';
      distCv.hidden = true;
      kindCv.hidden = true;
      kindLegend.innerHTML = '';
      App.state(anStats, 'empty', { icon: '📊', title: 'Chưa có dữ liệu lớp học', text: 'Chưa có lớp phụ trách hoặc học sinh nào.' });
      App.state(distState, 'empty', { icon: '📈', title: 'Chưa có phổ điểm', text: 'Cần có bài đã chấm để hiển thị phổ điểm.' });
      App.state(kindState, 'empty', { icon: '🎯', title: 'Chưa có dữ liệu kỹ năng', text: 'Cần có bài nộp để thống kê theo kỹ năng.' });
      App.state(studentList, 'empty', { icon: '👥', title: 'Danh sách học sinh trống', text: 'Chưa có dữ liệu học sinh để phân tích.' });
      return;
    }

    const q = qEl.value.trim().toLowerCase();
    const cid = classFilter.value;
    const eid = examFilter.value;
    const tier = tierFilter.value;

    const filteredStudents = students.filter(st =>
      (!cid || String(st.classId) === cid) &&
      (!q || st.name.toLowerCase().includes(q))
    );
    const stIds = new Set(filteredStudents.map(s => s.id));
    const filteredSubs = subs.filter(s =>
      stIds.has(s.studentId) &&
      s.status !== 'canceled' &&
      (!eid || String(s.examId) === eid)
    );
    const graded = filteredSubs.filter(s => s.status === 'graded');

    // Tổng hợp theo từng học sinh
    const stuRows = filteredStudents.map(st => {
      const mySubs = filteredSubs.filter(s => s.studentId === st.id);
      const myGraded = mySubs.filter(s => s.status === 'graded');
      const avgScore = myGraded.length ? App.round1(App.avg(myGraded.map(App.scoreOf))) : null;
      const pitchVals = mySubs.map(s => s.pitchAccuracy).filter(v => v !== null && v !== undefined);
      const rhythmVals = mySubs.map(s => s.rhythmAccuracy).filter(v => v !== null && v !== undefined);
      const avgPitch = pitchVals.length ? Math.round(App.avg(pitchVals)) : null;
      const avgRhythm = rhythmVals.length ? Math.round(App.avg(rhythmVals)) : null;
      const hasRejected = mySubs.some(s => s.status === 'rejected');
      const needSupport = (avgScore !== null && avgScore < 6.5) || hasRejected;
      let note = 'Ổn định';
      if (!mySubs.length) note = 'Chưa nộp bài';
      else if (hasRejected) note = 'Có bài bị từ chối';
      else if (avgRhythm !== null && avgRhythm < 65) note = 'Cần luyện thêm nhịp';
      else if (avgPitch !== null && avgPitch < 65) note = 'Cần luyện thêm cao độ';
      else if (avgScore !== null && avgScore < 6.5) note = 'Điểm TB dưới 6.5';
      return {
        student: st,
        className: (clsById[st.classId] || {}).name || '—',
        subCount: mySubs.length,
        avgScore,
        avgPitch,
        avgRhythm,
        needSupport,
        note
      };
    }).filter(r => {
      if (tier === 'support') return r.needSupport;
      if (tier === 'pass') return r.avgScore !== null && !r.needSupport;
      return true;
    });

    lastRows = stuRows;
    exportBtn.disabled = !stuRows.length;

    const allAvg = graded.length ? App.round1(App.avg(graded.map(App.scoreOf))) : null;
    const allPitch = filteredSubs.map(s => s.pitchAccuracy).filter(v => v !== null && v !== undefined);
    const allRhythm = filteredSubs.map(s => s.rhythmAccuracy).filter(v => v !== null && v !== undefined);
    const supportCount = stuRows.filter(r => r.needSupport).length;

    anStats.innerHTML = [
      ['Điểm TB', allAvg === null ? '—' : allAvg + '/10', graded.length + ' bài đã chấm'],
      ['Chuẩn cao độ TB', allPitch.length ? Math.round(App.avg(allPitch)) + '%' : '—', allPitch.length + ' lượt đo'],
      ['Chuẩn nhịp TB', allRhythm.length ? Math.round(App.avg(allRhythm)) + '%' : '—', allRhythm.length + ' lượt đo'],
      ['HS cần hỗ trợ', supportCount, 'Điểm < 6.5 hoặc bị từ chối']
    ].map(([l, v, n]) =>
      `<div class="stat"><div class="stat-label">${l}</div><div class="stat-value">${v}</div><div class="stat-note">${n}</div></div>`
    ).join('');

    // Phổ điểm 6 cột
    if (graded.length) {
      distCv.hidden = false;
      distState.innerHTML = '';
      const buckets = [0, 0, 0, 0, 0, 0];
      graded.forEach(s => {
        const sc = App.scoreOf(s);
        if (sc < 5) buckets[0]++;
        else if (sc < 6) buckets[1]++;
        else if (sc < 7) buckets[2]++;
        else if (sc < 8) buckets[3]++;
        else if (sc < 9) buckets[4]++;
        else buckets[5]++;
      });
      Charts.bar(distCv, {
        title: 'Phổ điểm bài đã chấm',
        labels: ['<5', '5–6', '6–7', '7–8', '8–9', '9–10'],
        series: [{ name: 'Số bài', values: buckets }],
        max: Math.max(2, ...buckets)
      });
    } else {
      distCv.hidden = true;
      App.state(distState, 'empty', { icon: '📈', title: 'Chưa có bài đã chấm', text: 'Phổ điểm sẽ hiển thị sau khi có bài được chấm.' });
    }

    // Mức đạt chuẩn theo kỹ năng (%)
    const totals = { pitch: [0, 0], interval: [0, 0], melody: [0, 0], rhythm: [0, 0] };
    filteredSubs.forEach(s => {
      const bd = s.breakdown || {};
      if (bd.pitch) { totals.pitch[0] += bd.pitch.correct; totals.pitch[1] += bd.pitch.total; }
      if (bd.interval) { totals.interval[0] += bd.interval.correct; totals.interval[1] += bd.interval.total; }
      if (bd.melody) { totals.melody[0] += bd.melody.correct; totals.melody[1] += bd.melody.total; }
      if (bd.rhythm) { totals.rhythm[0] += bd.rhythm.correct; totals.rhythm[1] += bd.rhythm.total; }
      if (bd.tap) { totals.rhythm[0] += bd.tap.correct; totals.rhythm[1] += bd.tap.total; }
    });
    const skillKeys = ['pitch', 'interval', 'melody', 'rhythm'];
    const hasSkill = skillKeys.some(k => totals[k][1] > 0);
    if (hasSkill) {
      kindCv.hidden = false;
      kindState.innerHTML = '';
      const pcts = skillKeys.map(k => totals[k][1] ? Math.round((totals[k][0] / totals[k][1]) * 100) : 0);
      const skillLabels = ['Cao độ', 'Quãng', 'Giai điệu', 'Nhịp & gõ nhịp'];
      Charts.bar(kindCv, {
        title: 'Mức đạt chuẩn theo kỹ năng (%)',
        labels: skillLabels,
        series: [{ name: 'Tỷ lệ đúng', values: pcts }],
        max: 100,
        unit: '%'
      });
      Charts.legend(kindLegend, ['Tỷ lệ trả lời đúng (%)']);
    } else {
      kindCv.hidden = true;
      kindLegend.innerHTML = '';
      App.state(kindState, 'empty', { icon: '🎯', title: 'Chưa có dữ liệu kỹ năng', text: 'Chưa có bài nộp phù hợp với bộ lọc hiện tại.' });
    }

    // Bảng chi tiết học sinh
    info.textContent = `Hiển thị ${stuRows.length} học sinh`;
    if (!stuRows.length) {
      App.state(studentList, 'empty', {
        icon: '🔎',
        title: 'Không có học sinh phù hợp',
        text: 'Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.',
        actionLabel: 'Xóa bộ lọc',
        onAction: () => {
          qEl.value = '';
          classFilter.value = '';
          examFilter.value = '';
          tierFilter.value = 'all';
          draw();
        }
      });
      return;
    }

    studentList.innerHTML = `<div class="table-wrap"><table class="responsive">
      <caption class="sr-only">Bảng phân tích kết quả từng học sinh</caption>
      <thead><tr>
        <th scope="col">Học sinh</th>
        <th scope="col">Lớp</th>
        <th scope="col">Bài đã nộp</th>
        <th scope="col">Điểm TB</th>
        <th scope="col">Cao độ TB</th>
        <th scope="col">Nhịp TB</th>
        <th scope="col">Mức độ</th>
        <th scope="col">Ghi chú</th>
      </tr></thead>
      <tbody>${stuRows.map(r => {
        const tierBadge = r.avgScore === null && !r.needSupport
          ? '<span class="badge">Chưa có điểm</span>'
          : (r.needSupport ? '<span class="badge badge-danger">Cần hỗ trợ</span>' : '<span class="badge badge-success">Đạt chuẩn</span>');
        return `<tr>
          <td data-label="Học sinh"><div class="t-cell-main"><strong>${App.esc(r.student.name)}</strong><span class="small">${App.esc(r.student.email || '')}</span></div></td>
          <td data-label="Lớp">${App.esc(r.className)}</td>
          <td data-label="Bài đã nộp">${r.subCount}</td>
          <td data-label="Điểm TB">${r.avgScore === null ? '—' : r.avgScore + '/10'}</td>
          <td data-label="Cao độ TB">${r.avgPitch === null ? '—' : r.avgPitch + '%'}</td>
          <td data-label="Nhịp TB">${r.avgRhythm === null ? '—' : r.avgRhythm + '%'}</td>
          <td data-label="Mức độ">${tierBadge}</td>
          <td data-label="Ghi chú">${App.esc(r.note)}</td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;
  }

  function run() {
    exportBtn.disabled = true;
    App.state(anStats, 'loading', { layout: 'rows', count: 1 });
    App.state(studentList, 'loading', { layout: 'rows', count: 3 });
    distState.innerHTML = '';
    kindState.innerHTML = '';
    kindLegend.innerHTML = '';
    distCv.hidden = true;
    kindCv.hidden = true;

    App.teacherData(user).then(res => {
      cache = res;

      const prevC = classFilter.value;
      classFilter.innerHTML = '<option value="">Mọi lớp</option>' +
        (res.myClasses || []).map(c => `<option value="${c.id}">${App.esc(c.name)}</option>`).join('');
      if ((res.myClasses || []).some(c => String(c.id) === prevC)) classFilter.value = prevC;

      const prevE = examFilter.value;
      examFilter.innerHTML = '<option value="">Mọi đề nghe</option>' +
        (res.exams || []).map(e => `<option value="${e.id}">${App.esc(e.title)}</option>`).join('');
      if ((res.exams || []).some(e => String(e.id) === prevE)) examFilter.value = prevE;

      draw();
    }).catch(err => {
      console.error(err);
      exportBtn.disabled = true;
      App.state(anStats, 'error', { message: err.message, onRetry: run });
      studentList.innerHTML = '';
      distState.innerHTML = '';
      kindState.innerHTML = '';
      kindLegend.innerHTML = '';
      distCv.hidden = true;
      kindCv.hidden = true;
    });
  }

  exportBtn.addEventListener('click', () => {
    if (!lastRows.length) return App.toast('Không có dữ liệu để xuất CSV.', 'warn');
    const escCsv = v => `"${String(v === null || v === undefined ? '' : v).replace(/"/g, '""')}"`;
    const header = ['Học sinh', 'Email', 'Lớp', 'Bài đã nộp', 'Điểm TB', 'Cao độ TB (%)', 'Nhịp TB (%)', 'Mức độ', 'Ghi chú'];
    const lines = [header.map(escCsv).join(',')].concat(lastRows.map(r => [
      r.student.name,
      r.student.email || '',
      r.className,
      r.subCount,
      r.avgScore === null ? '' : r.avgScore,
      r.avgPitch === null ? '' : r.avgPitch,
      r.avgRhythm === null ? '' : r.avgRhythm,
      r.avgScore === null && !r.needSupport ? 'Chưa có điểm' : (r.needSupport ? 'Cần hỗ trợ' : 'Đạt chuẩn'),
      r.note
    ].map(escCsv).join(',')));
    App.download('phan-tich-lop-melodedu.csv', '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    App.toast('Đã xuất báo cáo CSV.', 'success');
  });

  const reDraw = App.debounce(draw, 200);
  qEl.addEventListener('input', reDraw);
  [classFilter, examFilter, tierFilter].forEach(el => el.addEventListener('change', reDraw));
  window.addEventListener('pageshow', e => { if (e.persisted) run(); });

  run();
});

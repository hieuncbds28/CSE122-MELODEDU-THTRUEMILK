/* teacher-listening-grading.html – Chấm bài luyện nghe: lọc theo lớp/đề/trạng thái, chỉnh điểm, nhận xét, từ chối */
App.ready(user => {
  const gStats = App.$('#gStats');
  const list = App.$('#list');
  const info = App.$('#resultInfo');
  const qEl = App.$('#q');
  const classFilter = App.$('#classFilter');
  const examFilter = App.$('#examFilter');
  const statusEl = App.$('#status');

  let data = { myClasses: [], students: [], exams: [], subs: [] };
  let clsById = {};
  let stById = {};
  let exById = {};
  let player = null;
  let deepHandled = false;

  const stopPlay = () => {
    if (player) player.stop();
    player = null;
  };

  statusEl.innerHTML = '<option value="">Mọi trạng thái</option>' +
    ['pending', 'graded', 'rejected', 'canceled'].map(k => `<option value="${k}">${App.esc(App.STATUS[k][0])}</option>`).join('');

  function renderStats() {
    const subs = data.subs || [];
    const counts = {
      pending: subs.filter(s => s.status === 'pending').length,
      graded: subs.filter(s => s.status === 'graded').length,
      rejected: subs.filter(s => s.status === 'rejected').length,
      canceled: subs.filter(s => s.status === 'canceled').length
    };
    gStats.innerHTML = [
      ['Chờ chấm', counts.pending, 'Cần duyệt và phản hồi'],
      ['Hoàn thành', counts.graded, 'Đã công bố điểm'],
      ['Bị từ chối', counts.rejected, 'Yêu cầu làm lại'],
      ['Đã hủy', counts.canceled, 'Học sinh tự hủy']
    ].map(([l, v, n]) =>
      `<div class="stat"><div class="stat-label">${l}</div><div class="stat-value">${v}</div><div class="stat-note">${n}</div></div>`
    ).join('');
  }

  function buildDetailHTML(sub) {
    const st = stById[sub.studentId] || { name: 'Học sinh #' + sub.studentId };
    const cls = clsById[st.classId] || {};
    const ex = exById[sub.examId] || { title: 'Đề #' + sub.examId, questions: [] };
    const qById = App.byId(ex.questions || []);

    const ansHtml = (sub.answers || []).map((a, idx) => {
      const q = qById[a.qid] || {};
      const choiceText = a.choice !== undefined && q.options
        ? `Chọn: ${App.esc(q.options[a.choice] || '—')}`
        : (a.accuracy !== undefined ? `Độ chính xác gõ nhịp: ${Math.round(a.accuracy * 100)}%` : '');
      return `<li class="t-ans-item">
        <div>
          <strong>Câu ${idx + 1}: ${App.esc(q.prompt || ('Câu #' + a.qid))}</strong>
          <div class="small muted">${choiceText}</div>
        </div>
        <div class="row">
          ${q.play && q.play.length ? `<button class="btn btn-sm" type="button" data-qplay="${idx}">🔊 Nghe</button>` : ''}
          <span class="badge ${a.correct ? 'badge-success' : 'badge-danger'}">${a.correct ? 'Đúng' : 'Sai'}</span>
        </div>
      </li>`;
    }).join('');

    return `<div class="t-sub-detail">
      <div class="row-between mb">
        <div>
          <strong>${App.esc(st.name)}</strong>${cls.name ? ` · <span class="muted">${App.esc(cls.name)}</span>` : ''}
          <div class="small muted">${App.esc(ex.title)} · Nộp lúc ${App.fmtDate(sub.submittedAt)}</div>
        </div>
        ${App.badge(sub.status)}
      </div>
      <div class="row small mb">
        <span class="chip">Tự chấm: ${sub.autoScore}/${sub.maxScore || 10}</span>
        ${sub.pitchAccuracy !== null && sub.pitchAccuracy !== undefined ? `<span class="chip">Cao độ: ${sub.pitchAccuracy}%</span>` : ''}
        ${sub.rhythmAccuracy !== null && sub.rhythmAccuracy !== undefined ? `<span class="chip">Nhịp: ${sub.rhythmAccuracy}%</span>` : ''}
      </div>
      ${ansHtml ? `<ul class="t-ans-list">${ansHtml}</ul>` : '<p class="small muted">Không có chi tiết từng câu.</p>'}
    </div>`;
  }

  function wireDetailAudio(root, sub) {
    const ex = exById[sub.examId] || { questions: [] };
    const qById = App.byId(ex.questions || []);
    App.$$('[data-qplay]', root).forEach(b => b.addEventListener('click', () => {
      const a = (sub.answers || [])[+b.dataset.qplay];
      const q = a && qById[a.qid];
      if (!q || !q.play) return;
      stopPlay();
      try {
        player = MelodAudio.playSequence(q.play, q.bpm || 80);
      } catch (e) {
        App.toast(e.message, 'error');
      }
    }));
  }

  function openGradeModal(sub) {
    const st = stById[sub.studentId] || { name: 'Học sinh #' + sub.studentId };
    const ex = exById[sub.examId] || { title: 'Đề #' + sub.examId };

    if (sub.status === 'canceled') {
      const m = App.modal({
        title: `Chi tiết bài đã hủy – ${st.name}`,
        size: 'lg',
        body: buildDetailHTML(sub),
        foot: '<button class="btn btn-primary" type="button" data-cancel>Đóng</button>',
        onClose: stopPlay
      });
      wireDetailAudio(m.el, sub);
      return;
    }

    return App.formModal({
      title: `Chấm bài – ${st.name}`,
      size: 'lg',
      submitLabel: 'Lưu kết quả',
      values: {
        status: sub.status === 'rejected' ? 'rejected' : 'graded',
        teacherScore: sub.teacherScore !== null && sub.teacherScore !== undefined ? sub.teacherScore : sub.autoScore,
        feedback: sub.feedback || ''
      },
      fields: [
        {
          name: 'status',
          label: 'Kết quả duyệt',
          type: 'select',
          required: true,
          options: [
            { value: 'graded', label: 'Hoàn thành – Công bố điểm' },
            { value: 'rejected', label: 'Từ chối – Yêu cầu làm lại' }
          ]
        },
        {
          name: 'teacherScore',
          label: 'Điểm giáo viên (0–10)',
          type: 'number',
          min: 0,
          max: 10,
          step: 0.5,
          validate: (v, all) => {
            if (all.status === 'graded' && (v === '' || v === undefined)) return 'Vui lòng nhập điểm khi hoàn thành chấm.';
            return '';
          }
        },
        {
          name: 'feedback',
          label: 'Nhận xét cao độ / nhịp',
          type: 'textarea',
          rows: 3,
          maxLength: 400,
          placeholder: 'Ví dụ: Cao độ ổn, cần chú ý giữ đều nhịp ở câu 4…',
          validate: (v, all) => {
            if (all.status === 'rejected' && String(v || '').trim().length < 5) {
              return 'Khi từ chối bài, cần nhập lý do ít nhất 5 ký tự.';
            }
            return '';
          }
        }
      ],
      extraHTML: buildDetailHTML(sub),
      afterRender: (form, modal) => {
        wireDetailAudio(modal.el, sub);
        const stField = form.elements.status;
        const scField = form.elements.teacherScore;
        const syncScore = () => {
          const isRej = stField.value === 'rejected';
          scField.disabled = isRej;
          if (isRej) {
            const box = scField.closest('.field');
            if (box) {
              box.classList.remove('invalid');
              const er = App.$('.field-error', box);
              if (er) er.textContent = '';
            }
          }
        };
        stField.addEventListener('change', syncScore);
        syncScore();
      },
      onSubmit: vals => {
        stopPlay();
        const isGraded = vals.status === 'graded';
        const scoreVal = isGraded ? Number(vals.teacherScore) : null;
        return API.update('submissions', sub.id, {
          status: vals.status,
          teacherScore: scoreVal,
          feedback: vals.feedback,
          gradedAt: new Date().toISOString()
        }).then(() => {
          const msg = isGraded
            ? `Bài "${ex.title}" của bạn đạt ${scoreVal}/10.`
            : `Bài "${ex.title}" bị từ chối: ${vals.feedback}`;
          return API.notify(sub.studentId, vals.status, isGraded ? 'Bài nghe đã được chấm' : 'Bài nghe bị từ chối', msg, 'student-listening-test.html');
        }).then(() => {
          App.toast(isGraded ? 'Đã lưu điểm và nhận xét.' : 'Đã từ chối bài nộp.', 'success');
          load();
        });
      }
    });
  }

  function draw() {
    renderStats();
    const subs = data.subs || [];

    if (!subs.length) {
      info.textContent = '';
      App.state(list, 'empty', {
        icon: '✅',
        title: 'Chưa có bài nộp nào',
        text: 'Bài nộp luyện nghe của học sinh sẽ hiển thị tại đây để bạn chấm và phản hồi.'
      });
      return;
    }

    const q = qEl.value.trim().toLowerCase();
    const cid = classFilter.value;
    const eid = examFilter.value;
    const st = statusEl.value;

    const rows = subs.filter(s => {
      const stu = stById[s.studentId] || { name: '' };
      const ex = exById[s.examId] || { title: '' };
      return (!cid || String(stu.classId) === cid) &&
        (!eid || String(s.examId) === eid) &&
        (!st || s.status === st) &&
        (!q || (stu.name + ' ' + ex.title).toLowerCase().includes(q));
    }).sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (a.status !== 'pending' && b.status === 'pending') return 1;
      return new Date(b.submittedAt) - new Date(a.submittedAt);
    });

    info.textContent = `Hiển thị ${rows.length}/${subs.length} bài nộp`;

    if (!rows.length) {
      App.state(list, 'empty', {
        icon: '🔎',
        title: 'Không có bài nộp phù hợp',
        text: 'Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.',
        actionLabel: 'Xóa bộ lọc',
        onAction: () => {
          qEl.value = '';
          classFilter.value = '';
          examFilter.value = '';
          statusEl.value = '';
          draw();
        }
      });
      return;
    }

    list.innerHTML = `<div class="table-wrap"><table class="responsive">
      <caption class="sr-only">Danh sách bài nộp luyện nghe cần chấm và đã xử lý</caption>
      <thead><tr>
        <th scope="col">Học sinh</th>
        <th scope="col">Bài thi</th>
        <th scope="col">Nộp lúc</th>
        <th scope="col">Điểm</th>
        <th scope="col">Cao độ / Nhịp</th>
        <th scope="col">Trạng thái</th>
        <th scope="col">Thao tác</th>
      </tr></thead>
      <tbody>${rows.map(s => {
        const stu = stById[s.studentId] || { name: 'Học sinh #' + s.studentId };
        const cls = clsById[stu.classId] || {};
        const ex = exById[s.examId] || { title: 'Đề #' + s.examId };
        const scoreHtml = s.status === 'graded'
          ? `<strong>${App.scoreOf(s)}/10</strong> <span class="small muted">(Tự: ${s.autoScore})</span>`
          : `Tự: ${s.autoScore}/${s.maxScore || 10}`;
        const accParts = [];
        if (s.pitchAccuracy !== null && s.pitchAccuracy !== undefined) accParts.push(`Cao độ ${s.pitchAccuracy}%`);
        if (s.rhythmAccuracy !== null && s.rhythmAccuracy !== undefined) accParts.push(`Nhịp ${s.rhythmAccuracy}%`);
        const btnLabel = s.status === 'pending' ? '✅ Chấm' : (s.status === 'graded' ? '✏️ Sửa điểm' : '👁 Xem chi tiết');
        const btnCls = s.status === 'pending' ? 'btn btn-sm btn-primary' : 'btn btn-sm';

        return `<tr>
          <td data-label="Học sinh"><div class="t-cell-main"><strong>${App.esc(stu.name)}</strong><span class="small">${App.esc(cls.name || '—')}</span></div></td>
          <td data-label="Bài thi">${App.esc(ex.title)}</td>
          <td data-label="Nộp lúc">${App.fmtDate(s.submittedAt)}</td>
          <td data-label="Điểm">${scoreHtml}</td>
          <td data-label="Cao độ / Nhịp">${accParts.length ? accParts.join(' · ') : '—'}</td>
          <td data-label="Trạng thái">${App.badge(s.status)}</td>
          <td class="td-actions"><div class="actions"><button class="${btnCls}" type="button" data-grade="${s.id}">${btnLabel}</button></div></td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;

    App.$$('[data-grade]', list).forEach(b => b.addEventListener('click', () => {
      const sub = subs.find(x => x.id === +b.dataset.grade);
      if (sub) openGradeModal(sub);
    }));
  }

  function load() {
    stopPlay();
    return App.load(
      list,
      () => App.teacherData(user),
      res => {
        data = res;
        clsById = App.byId(res.myClasses || []);
        stById = App.byId(res.students || []);
        exById = App.byId(res.exams || []);

        const prevC = classFilter.value;
        classFilter.innerHTML = '<option value="">Mọi lớp</option>' +
          (res.myClasses || []).map(c => `<option value="${c.id}">${App.esc(c.name)}</option>`).join('');
        if ((res.myClasses || []).some(c => String(c.id) === prevC)) classFilter.value = prevC;

        const prevE = examFilter.value;
        examFilter.innerHTML = '<option value="">Mọi đề nghe</option>' +
          (res.exams || []).map(e => `<option value="${e.id}">${App.esc(e.title)}</option>`).join('');
        if ((res.exams || []).some(e => String(e.id) === prevE)) examFilter.value = prevE;

        draw();

        if (!deepHandled) {
          deepHandled = true;
          const targetId = App.qs('id');
          if (targetId) {
            const sub = (res.subs || []).find(s => String(s.id) === targetId);
            if (sub) openGradeModal(sub);
          }
        }
      },
      {
        allowEmpty: true,
        empty: {
          icon: '✅',
          title: 'Chưa có bài nộp nào',
          text: 'Các bài nộp luyện nghe sẽ xuất hiện tại đây.'
        }
      }
    );
  }

  const reDraw = App.debounce(() => { if ((data.subs || []).length) draw(); }, 200);
  qEl.addEventListener('input', reDraw);
  [classFilter, examFilter, statusEl].forEach(el => el.addEventListener('change', reDraw));
  window.addEventListener('pagehide', stopPlay);

  load();
});

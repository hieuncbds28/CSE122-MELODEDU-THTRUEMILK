/* student-listening-test.html – Luyện nghe & gõ nhịp: Bài nghe (Cách 2 + câu gõ nhịp Cách 5), Luyện nhịp Metronome, Hát thử AI-1 */
App.ready(user => {
  const examArea = App.$('#examArea');
  const mySubsBox = App.$('#mySubs');
  const qExam = App.$('#qExam');
  const examLevel = App.$('#examLevel');
  const examSel = App.$('#examSel');
  const startExamBtn = App.$('#startExamBtn');

  let exams = [];
  let levels = {};
  let subs = [];
  let player = null;
  let activeQuiz = null; // { exam, idx, answers: {}, tapTimes: [] }
  let currentTab = 'exam';
  let deepExamDone = false;

  const stopPlay = () => {
    if (player) player.stop();
    player = null;
  };

  // ================= TAB 1: BÀI NGHE =================
  function renderMySubs() {
    if (!subs.length) {
      mySubsBox.innerHTML = '<p class="muted">Bạn chưa nộp bài nghe nào.</p>';
      return;
    }
    const exById = App.byId(exams);
    const sorted = subs.slice().sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    mySubsBox.innerHTML = `<div class="table-wrap"><table class="responsive">
      <caption class="sr-only">Lịch sử bài nghe đã nộp</caption>
      <thead><tr>
        <th scope="col">Đề</th>
        <th scope="col">Nộp lúc</th>
        <th scope="col">Điểm</th>
        <th scope="col">Trạng thái</th>
        <th scope="col">Nhận xét GV</th>
        <th scope="col">Thao tác</th>
      </tr></thead>
      <tbody>${sorted.map(s => {
        const exTitle = (exById[s.examId] || {}).title || ('Đề #' + s.examId);
        const scText = s.status === 'graded'
          ? `${App.scoreOf(s)}/${s.maxScore || 10}`
          : (s.autoScore !== undefined ? `Tự: ${s.autoScore}/${s.maxScore || 10}` : '—');
        const actBtn = s.status === 'pending'
          ? `<button class="btn btn-sm btn-danger" type="button" data-cancel-sub="${s.id}">Hủy bài</button>`
          : `<button class="btn btn-sm" type="button" data-retry-exam="${s.examId}">Làm lại</button>`;
        return `<tr>
          <td data-label="Đề"><strong>${App.esc(exTitle)}</strong></td>
          <td data-label="Nộp lúc">${App.fmtDate(s.submittedAt)}</td>
          <td data-label="Điểm">${scText}</td>
          <td data-label="Trạng thái">${App.badge(s.status)}</td>
          <td data-label="Nhận xét GV">${App.esc(s.feedback || '—')}</td>
          <td class="td-actions"><div class="actions">${actBtn}</div></td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;

    App.$$('[data-cancel-sub]', mySubsBox).forEach(b => b.addEventListener('click', () => {
      const id = +b.dataset.cancelSub;
      App.confirm({
        title: 'Hủy bài đang chờ chấm',
        message: 'Bạn có chắc muốn hủy bài nộp này? Bạn có thể làm lại sau khi hủy.',
        okLabel: 'Hủy bài',
        danger: true
      }).then(ok => {
        if (!ok) return;
        App.setBusy(b, true, 'Đang hủy…');
        API.update('submissions', id, { status: 'canceled' }).then(() => {
          App.toast('Đã hủy bài nộp.', 'success');
          loadExamData();
        }).catch(e => {
          App.setBusy(b, false);
          App.toast(e.message, 'error');
        });
      });
    }));

    App.$$('[data-retry-exam]', mySubsBox).forEach(b => b.addEventListener('click', () => {
      startQuiz(+b.dataset.retryExam);
    }));
  }

  function renderExamList() {
    if (!exams.length) {
      App.state(examArea, 'empty', {
        icon: '🎧',
        title: 'Chưa có đề luyện nghe',
        text: 'Giáo viên chưa xuất bản đề nghe nào. Bạn có thể chuyển sang tab Luyện nhịp hoặc Hát thử!'
      });
      return;
    }

    const q = qExam.value.trim().toLowerCase();
    const lv = examLevel.value;
    const rows = exams.filter(e =>
      (!lv || String(e.levelId) === lv) &&
      (!q || (e.title + ' ' + (e.description || '')).toLowerCase().includes(q))
    );

    if (!rows.length) {
      App.state(examArea, 'empty', {
        icon: '🔎',
        title: 'Không tìm thấy đề phù hợp',
        text: 'Thử đổi từ khóa hoặc xóa bộ lọc cấp độ.',
        actionLabel: 'Xóa bộ lọc',
        onAction: () => {
          qExam.value = '';
          examLevel.value = '';
          renderExamList();
        }
      });
      return;
    }

    examArea.innerHTML = `<div class="grid grid-cards">${rows.map(ex => {
      const lvName = (levels[ex.levelId] || {}).name || 'Chung';
      const kinds = Array.from(new Set((ex.questions || []).map(x => App.KIND_LABEL[x.kind] || x.kind)));
      return `<article class="card item-card">
        <div class="meta">
          <span class="badge badge-primary">${App.esc(lvName)}</span>
          <span class="badge">${(ex.questions || []).length} câu · ${ex.durationMin || 8} phút</span>
        </div>
        <h3>${App.esc(ex.title)}</h3>
        <p class="small m-0">${App.esc(ex.description || '')}</p>
        <p class="small muted m-0">Dạng câu: ${App.esc(kinds.join(', ') || 'Nghe')}</p>
        <div class="actions">
          <button class="btn btn-sm btn-primary" type="button" data-start="${ex.id}">▶ Làm bài</button>
        </div>
      </article>`;
    }).join('')}</div>`;

    App.$$('[data-start]', examArea).forEach(b => b.addEventListener('click', () => startQuiz(+b.dataset.start)));
  }

  function evalTapQuestion(q, times) {
    const pat = q.pattern || [1, 1, 1, 1];
    if (times.length < 2) return { accuracy: 0, correct: false };
    const spb = 60 / (q.bpm || 80);
    const expected = pat.slice(0, -1).map(d => d * spb * 1000);
    const actual = [];
    for (let i = 1; i < times.length; i++) actual.push(times[i] - times[i - 1]);
    const n = Math.min(expected.length, actual.length);
    if (!n) return { accuracy: 0, correct: false };
    let errSum = 0;
    for (let i = 0; i < n; i++) {
      errSum += Math.min(1, Math.abs(actual[i] - expected[i]) / expected[i]);
    }
    const countPenalty = Math.abs(times.length - pat.length) * 0.15;
    const accuracy = Math.max(0, Math.round((1 - errSum / n - countPenalty) * 100) / 100);
    return { accuracy, correct: accuracy >= 0.65 && times.length === pat.length };
  }

  function renderQuiz() {
    if (!activeQuiz) return renderExamList();
    const { exam, idx, answers, tapTimes } = activeQuiz;
    const qs = exam.questions || [];
    if (!qs.length) {
      App.state(examArea, 'empty', {
        icon: '📝',
        title: 'Đề chưa có câu hỏi',
        text: 'Vui lòng chọn đề khác.',
        actionLabel: 'Quay lại danh sách',
        onAction: () => { activeQuiz = null; renderExamList(); }
      });
      return;
    }

    const q = qs[idx];
    const saved = answers[q.id];
    const pct = Math.round(((idx + 1) / qs.length) * 100);
    const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

    let bodyHtml = '';
    if (q.kind === 'tap') {
      const patLen = (q.pattern || []).length;
      const doneTap = !!saved;
      bodyHtml = `
        <p class="small muted">Mẫu cần gõ: <strong>${patLen} nhịp</strong> (${(q.pattern || []).join(' – ')} phách). Hãy bấm nút dưới hoặc phím <kbd>Space</kbd>.</p>
        <div class="row mb">
          <button class="btn" type="button" id="qPlayBtn">🔊 Nghe nhịp mẫu</button>
          <button class="btn" type="button" id="qTapReset">↺ Gõ lại</button>
          <span class="chip">Đã gõ: ${tapTimes.length}/${patLen}</span>
        </div>
        <button class="tap-pad" type="button" id="qTapPad">🥁 GÕ NHỊP (${tapTimes.length}/${patLen})</button>
        <div class="tap-timeline mt" id="qTapLine" aria-hidden="true"></div>
        ${doneTap ? `<div class="explain">Độ chính xác nhịp: <strong>${Math.round(saved.accuracy * 100)}%</strong> (${saved.correct ? 'Đạt chuẩn ✓' : 'Cần đều tay hơn'}). ${App.esc(q.explanation || '')}</div>` : ''}
      `;
    } else {
      bodyHtml = `
        <div class="row mb">
          <button class="btn btn-primary" type="button" id="qPlayBtn">🔊 Nghe câu hỏi</button>
        </div>
        <div class="t-quiz-opts">${(q.options || []).map((opt, oi) => {
          let cls = 'option-btn';
          if (saved) {
            if (oi === q.answer) cls += ' correct';
            else if (oi === saved.choice && !saved.correct) cls += ' wrong';
          }
          return `<button class="${cls}" type="button" data-opt="${oi}" aria-pressed="${saved && saved.choice === oi ? 'true' : 'false'}">
            <span class="key">${letters[oi] || (oi + 1)}</span>
            <span>${App.esc(opt)}</span>
          </button>`;
        }).join('')}</div>
        ${saved ? `<div class="explain">${saved.correct ? '✔ Chính xác! ' : '✖ Chưa đúng. '}${App.esc(q.explanation || '')}</div>` : ''}
      `;
    }

    examArea.innerHTML = `<div class="q-card">
      <div class="t-quiz-head">
        <div>
          <span class="badge badge-primary">${App.esc(App.KIND_LABEL[q.kind] || q.kind)}</span>
          <strong>${App.esc(exam.title)} · Câu ${idx + 1}/${qs.length}</strong>
        </div>
        <button class="btn btn-sm" type="button" id="qExitBtn">✕ Thoát đề</button>
      </div>
      <div class="progress mb" aria-hidden="true"><span id="qProgressBar"></span></div>
      <h3>${App.esc(q.prompt)}</h3>
      ${bodyHtml}
      <div class="t-quiz-foot">
        <button class="btn" type="button" id="qPrevBtn" ${idx <= 0 ? 'disabled' : ''}>← Câu trước</button>
        <div class="row">
          ${idx < qs.length - 1
            ? '<button class="btn btn-primary" type="button" id="qNextBtn">Câu tiếp →</button>'
            : '<button class="btn btn-accent" type="button" id="qSubmitBtn">✔ Nộp bài</button>'}
        </div>
      </div>
    </div>`;

    const bar = App.$('#qProgressBar', examArea);
    if (bar) bar.style.width = pct + '%';

    const playBtn = App.$('#qPlayBtn', examArea);
    if (playBtn) {
      playBtn.addEventListener('click', () => {
        stopPlay();
        try {
          player = MelodAudio.playSequence(q.play || [], q.bpm || 80);
        } catch (e) {
          App.toast(e.message, 'error');
        }
      });
    }

    if (q.kind === 'tap') {
      const line = App.$('#qTapLine', examArea);
      if (line && tapTimes.length > 1) {
        const span = Math.max(1000, tapTimes[tapTimes.length - 1] - tapTimes[0]);
        tapTimes.forEach(t => {
          const hit = App.el('span', 'hit ' + (saved && saved.correct ? 'hit-ok' : 'hit-near'));
          hit.style.left = Math.min(96, Math.max(4, ((t - tapTimes[0]) / span) * 90 + 5)) + '%';
          line.appendChild(hit);
        });
      }
      const doTap = () => {
        const patLen = (q.pattern || []).length;
        if (activeQuiz.tapTimes.length >= patLen) activeQuiz.tapTimes = [];
        activeQuiz.tapTimes.push(performance.now());
        if (activeQuiz.tapTimes.length >= patLen) {
          const ev = evalTapQuestion(q, activeQuiz.tapTimes);
          answers[q.id] = Object.assign({ qid: q.id, taps: activeQuiz.tapTimes.slice() }, ev);
        }
        renderQuiz();
      };
      App.$('#qTapPad', examArea).addEventListener('click', doTap);
      App.$('#qTapReset', examArea).addEventListener('click', () => {
        activeQuiz.tapTimes = [];
        delete answers[q.id];
        renderQuiz();
      });
    } else {
      App.$$('[data-opt]', examArea).forEach(b => b.addEventListener('click', () => {
        const choice = +b.dataset.opt;
        answers[q.id] = { qid: q.id, choice, correct: choice === q.answer };
        renderQuiz();
      }));
    }

    App.$('#qExitBtn', examArea).addEventListener('click', () => {
      stopPlay();
      activeQuiz = null;
      renderExamList();
    });
    const prevBtn = App.$('#qPrevBtn', examArea);
    if (prevBtn) prevBtn.addEventListener('click', () => { stopPlay(); activeQuiz.idx--; activeQuiz.tapTimes = []; renderQuiz(); });
    const nextBtn = App.$('#qNextBtn', examArea);
    if (nextBtn) nextBtn.addEventListener('click', () => { stopPlay(); activeQuiz.idx++; activeQuiz.tapTimes = []; renderQuiz(); });
    const subBtn = App.$('#qSubmitBtn', examArea);
    if (subBtn) subBtn.addEventListener('click', () => submitQuiz(subBtn));
  }

  function submitQuiz(btn) {
    if (!activeQuiz) return;
    stopPlay();
    const { exam, answers } = activeQuiz;
    const qs = exam.questions || [];
    const breakdown = {};
    const ansList = qs.map(q => {
      const a = answers[q.id] || { qid: q.id, choice: null, correct: false };
      breakdown[q.kind] = breakdown[q.kind] || { correct: 0, total: 0 };
      breakdown[q.kind].total++;
      if (a.correct) breakdown[q.kind].correct++;
      return a;
    });

    const totalCorrect = ansList.filter(a => a.correct).length;
    const autoScore = qs.length ? App.round1((totalCorrect / qs.length) * 10) : 0;

    const pitchKinds = ['pitch', 'interval', 'melody'];
    let pC = 0, pT = 0, rC = 0, rT = 0;
    Object.keys(breakdown).forEach(k => {
      if (pitchKinds.includes(k)) { pC += breakdown[k].correct; pT += breakdown[k].total; }
      if (k === 'rhythm' || k === 'tap') { rC += breakdown[k].correct; rT += breakdown[k].total; }
    });

    App.setBusy(btn, true, 'Đang nộp…');
    API.create('submissions', {
      examId: exam.id,
      studentId: user.id,
      answers: ansList,
      breakdown,
      mode: 'exam',
      autoScore,
      maxScore: 10,
      pitchAccuracy: pT ? Math.round((pC / pT) * 100) : null,
      rhythmAccuracy: rT ? Math.round((rC / rT) * 100) : null,
      teacherScore: null,
      status: 'pending',
      feedback: '',
      submittedAt: new Date().toISOString()
    }).then(created => {
      App.logPractice('listen');
      App.toast(`Đã nộp bài! Điểm tự chấm tạm tính: ${autoScore}/10 (chờ giáo viên duyệt).`, 'success');
      activeQuiz = null;
      loadExamData().then(() => {
        const sec = App.$('#mySubsSection');
        if (sec && created) sec.scrollIntoView({ behavior: 'smooth' });
      });
    }).catch(e => {
      App.setBusy(btn, false);
      App.toast(e.message, 'error');
    });
  }

  function startQuiz(examId) {
    const ex = exams.find(e => e.id === examId);
    if (!ex) return App.toast('Không tìm thấy đề luyện nghe.', 'warn');
    examSel.value = String(ex.id);
    activeQuiz = { exam: ex, idx: 0, answers: {}, tapTimes: [] };
    renderQuiz();
  }

  function loadExamData() {
    stopPlay();
    return App.load(
      examArea,
      () => Promise.all([API.list('listeningExams', { status: 'published' }), API.list('levels'), API.list('submissions', { studentId: user.id })]),
      ([ex, lv, sb]) => {
        exams = ex;
        levels = App.byId(lv);
        subs = sb;

        const prevLv = examLevel.value;
        examLevel.innerHTML = '<option value="">Mọi cấp độ</option>' +
          lv.map(x => `<option value="${x.id}">${App.esc(x.name)}</option>`).join('');
        if (lv.some(x => String(x.id) === prevLv)) examLevel.value = prevLv;

        const prevEx = examSel.value;
        examSel.innerHTML = '<option value="">Chọn đề…</option>' +
          ex.map(x => `<option value="${x.id}">${App.esc(x.title)} (${(x.questions || []).length} câu)</option>`).join('');
        if (ex.some(x => String(x.id) === prevEx)) examSel.value = prevEx;

        renderMySubs();

        if (!deepExamDone) {
          deepExamDone = true;
          const qEx = App.qs('exam');
          if (qEx && ex.some(x => String(x.id) === qEx)) {
            startQuiz(+qEx);
            return;
          }
          if (App.qs('tab') === 'mine') {
            const sec = App.$('#mySubsSection');
            if (sec) setTimeout(() => sec.scrollIntoView({ behavior: 'smooth' }), 60);
          }
        }
        renderExamList();
      },
      {
        allowEmpty: true,
        empty: {
          icon: '🎧',
          title: 'Chưa có đề luyện nghe',
          text: 'Hiện chưa có đề nào được xuất bản.'
        }
      }
    );
  }

  startExamBtn.addEventListener('click', () => {
    const id = +examSel.value || (exams[0] && exams[0].id);
    if (!id) return App.toast('Chưa có đề luyện nghe nào để bắt đầu.', 'warn');
    startQuiz(id);
  });
  const reFilter = App.debounce(() => { if (!activeQuiz) renderExamList(); }, 200);
  qExam.addEventListener('input', reFilter);
  examLevel.addEventListener('change', reFilter);

  // ================= TAB 2: LUYỆN NHỊP (METRONOME) =================
  const bpmInput = App.$('#bpm');
  const bpmVal = App.$('#bpmVal');
  const meterSel = App.$('#meterSel');
  const metroStart = App.$('#metroStart');
  const metroStop = App.$('#metroStop');
  const tapReset = App.$('#tapReset');
  const beatDots = App.$('#beatDots');
  const tapPad = App.$('#tapPad');
  const tapTimeline = App.$('#tapTimeline');
  const tapFeedback = App.$('#tapFeedback');

  let metro = null;
  let tapHistory = [];

  function drawDots(activeIdx) {
    const n = +meterSel.value || 4;
    beatDots.innerHTML = Array.from({ length: n }, (_, i) => {
      const on = i === activeIdx;
      return `<span class="dot${on ? ' on' : ''}${on && i === 0 ? ' accent' : ''}">${i + 1}</span>`;
    }).join('');
  }

  function stopMetro() {
    if (metro) metro.stop();
    metro = null;
    metroStart.disabled = false;
    metroStop.disabled = true;
    drawDots(-1);
  }

  function startMetro() {
    stopMetro();
    const bpm = +bpmInput.value || 80;
    const beats = +meterSel.value || 4;
    try {
      metro = new MelodAudio.Metronome({
        bpm,
        beats,
        onBeat: i => drawDots(i)
      });
      metro.start();
      metroStart.disabled = true;
      metroStop.disabled = false;
      tapFeedback.className = 'alert alert-info';
      tapFeedback.textContent = `Đang chạy ${bpm} BPM (nhịp ${beats}/4). Hãy gõ đều theo tiếng click!`;
    } catch (e) {
      App.toast(e.message, 'error');
    }
  }

  function recordRhythmTap() {
    const now = performance.now();
    tapHistory.push(now);
    if (tapHistory.length > 16) tapHistory = tapHistory.slice(-16);

    tapPad.classList.add('hit');
    setTimeout(() => tapPad.classList.remove('hit'), 100);

    const targetMs = (60 / (+bpmInput.value || 80)) * 1000;
    tapTimeline.innerHTML = '';

    if (tapHistory.length < 2) {
      tapFeedback.className = 'alert alert-info';
      tapFeedback.textContent = 'Đã ghi nhận nhịp đầu tiên. Hãy tiếp tục gõ đều theo phách!';
      return;
    }

    const diffs = [];
    for (let i = 1; i < tapHistory.length; i++) {
      diffs.push(Math.abs((tapHistory[i] - tapHistory[i - 1]) - targetMs));
    }
    const avgErr = Math.round(App.avg(diffs));
    const acc = Math.max(0, Math.round((1 - Math.min(1, avgErr / targetMs)) * 100));

    const span = Math.max(targetMs * 4, tapHistory[tapHistory.length - 1] - tapHistory[0]);
    tapHistory.forEach((t, idx) => {
      const err = idx === 0 ? 0 : Math.abs((t - tapHistory[idx - 1]) - targetMs);
      const cls = err <= targetMs * 0.15 ? 'hit-ok' : (err <= targetMs * 0.3 ? 'hit-near' : 'hit-off');
      const dot = App.el('span', 'hit ' + cls);
      dot.style.left = Math.min(96, Math.max(4, ((t - tapHistory[0]) / span) * 90 + 5)) + '%';
      tapTimeline.appendChild(dot);
    });

    App.logPractice('rhythm');
    if (acc >= 80) {
      tapFeedback.className = 'alert alert-success';
      tapFeedback.textContent = `✔ Rất đều nhịp! Độ chính xác ${acc}% (lệch TB ${avgErr} ms, ${tapHistory.length} lần gõ).`;
    } else {
      tapFeedback.className = 'alert alert-warn';
      tapFeedback.textContent = `Độ chính xác ${acc}% (lệch TB ${avgErr} ms). Cố gắng nghe tiếng click đầu ô nhịp!`;
    }
  }

  bpmInput.addEventListener('input', () => {
    bpmVal.textContent = bpmInput.value;
    if (metro && metro.running) startMetro();
  });
  meterSel.addEventListener('change', () => {
    drawDots(-1);
    if (metro && metro.running) startMetro();
  });
  metroStart.addEventListener('click', startMetro);
  metroStop.addEventListener('click', stopMetro);
  tapReset.addEventListener('click', () => {
    tapHistory = [];
    tapTimeline.innerHTML = '';
    tapFeedback.className = 'alert alert-info';
    tapFeedback.textContent = 'Đã xóa lịch sử gõ. Bấm GÕ NHỊP hoặc Space để bắt đầu lại.';
  });
  tapPad.addEventListener('click', recordRhythmTap);

  document.addEventListener('keydown', e => {
    if (e.code !== 'Space') return;
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'A'].includes(tag)) return;
    if (currentTab === 'rhythm') {
      e.preventDefault();
      recordRhythmTap();
    } else if (currentTab === 'exam' && activeQuiz) {
      const q = (activeQuiz.exam.questions || [])[activeQuiz.idx];
      if (q && q.kind === 'tap') {
        e.preventDefault();
        const pad = App.$('#qTapPad', examArea);
        if (pad) pad.click();
      }
    }
  });
  drawDots(-1);

  // ================= TAB 3: LUYỆN PHÍM =================
  function loadKeyPractice() {
    const box = App.$('#keyPracticeList');
    App.load(box, () => API.list('sheetNotes'), rows => {
      const available = rows.filter(s => Array.isArray(s.notes) && s.notes.length >= 2 && (!s.ownerId || String(s.ownerId) === String(user.id)));
      box.innerHTML = available.length ? `<div class="grid grid-cards">${available.map(s => `<article class="card item-card">
        <div class="meta"><span class="badge badge-primary">${s.ownerId ? 'Giai điệu của tôi' : 'Giai điệu mẫu'}</span><span class="badge">${s.notes.length} nốt · ${s.bpm} BPM</span></div>
        <h3>${App.esc(s.title)}</h3><p class="small muted m-0">${s.notes.slice(0, 12).map(x => x.n).join(' – ')}${s.notes.length > 12 ? '…' : ''}</p>
        <div class="actions"><a class="btn btn-sm btn-primary" href="student-note-piano.html?tab=sample&amp;sheet=${s.id}&amp;practice=1">🎹 Luyện phím</a></div>
      </article>`).join('')}</div>` : '<p class="muted">Chưa có giai điệu phù hợp. Bạn có thể thêm giai điệu riêng trong Bàn phím nốt nhạc.</p>';
    }, { layout: 'cards', count: 3, empty: { icon: '🎹', title: 'Chưa có giai điệu', text: 'Hãy thêm giai điệu trong Bàn phím nốt nhạc.' } });
  }

  // ================= TAB 4: AI-1 HÁT THỬ =================
  const targetSel = App.$('#targetSel');
  const pitchCanvas = App.$('#pitchChart');
  const pitchChart = new PitchChart(pitchCanvas);
  pitchCanvas._pitchChart = pitchChart;
  let listener = null;
  for (let m = 48; m <= 72; m++) {
    const n = MelodAudio.fromMidi(m);
    if (!n.includes('#')) {
      targetSel.innerHTML += `<option value="${n}" ${n === 'C4' ? 'selected' : ''}>${MelodAudio.label(n)} (${n})</option>`;
    }
  }
  const pMsg = (html, type) => {
    const m = App.$('#pMsg');
    m.className = 'alert alert-' + (type || 'info');
    m.innerHTML = html;
  };
  function showPitchSummary(summary, final) {
    App.$('#pNote').textContent = summary.count ? summary.accuracy + '/100' : '—';
    App.$('#pInfo').textContent = summary.count ? `Sai số trung bình ${summary.avgAbs} cent · ${summary.count} mẫu giọng` : 'Chưa nghe thấy gì';
    App.$('#pResult').textContent = summary.count ? `Cao hơn nốt chuẩn: ${summary.high} mẫu · Thấp hơn: ${summary.low} mẫu · Nốt gần nhất: ${MelodAudio.label(summary.nearest)}` : '';
    if (final) pMsg(App.esc(summary.advice), summary.accuracy >= 80 ? 'success' : 'warn');
  }
  App.$('#tPlay').addEventListener('click', () => {
    try { MelodAudio.playNote(targetSel.value, 1.6); } catch (e) { pMsg(App.esc(e.message), 'error'); }
  });
  targetSel.addEventListener('change', () => {
    if (listener) { pitchChart.start(MelodAudio.freq(targetSel.value)); showPitchSummary({ count: 0 }, false); pMsg('Đã đổi nốt mục tiêu. Hãy hát lại từ đầu.'); }
  });

  function stopSing(showResult) {
    if (listener) listener.stop();
    listener = null;
    App.$('#tStart').disabled = false;
    App.$('#tStop').disabled = true;
    if (showResult) showPitchSummary(pitchChart.summary(), true);
  }

  function startSing() {
    stopSing(false);
    pitchChart.start(MelodAudio.freq(targetSel.value));
    App.$('#pNote').textContent = '—';
    App.$('#pInfo').textContent = 'Chưa nghe thấy gì';
    App.$('#pResult').textContent = '';
    App.$('#tStart').disabled = true;
    App.$('#tStop').disabled = false;
    pMsg('🎤 Đang chờ micro… hãy cho phép trình duyệt dùng micro.');
    let last = 0;
    const targetF = () => MelodAudio.freq(targetSel.value);
    listener = MelodAudio.listenPitch(f => {
      const now = performance.now();
      if (now - last < 80) return;
      last = now;
      pitchChart.add(f, targetF());
      if (f < 0) {
        App.$('#pNote').textContent = '—';
        App.$('#pInfo').textContent = 'Chưa nghe thấy giọng hát (hãy hát to và rõ hơn)';
        return;
      }
      const summary = pitchChart.summary();
      App.$('#pNote').textContent = summary.accuracy + '/100';
      App.$('#pInfo').textContent = `Sai số trung bình ${summary.avgAbs} cent · ${summary.count} mẫu giọng`;
      if (Math.abs(summary.avgCents) <= 25) pMsg('✔ Cao độ đang chuẩn. Giữ giọng ổn định thêm vài giây.', 'success');
      else pMsg(`${summary.avgCents > 0 ? '⬆ Giọng đang cao hơn' : '⬇ Giọng đang thấp hơn'} nốt chuẩn. ${summary.avgCents > 0 ? 'Hãy hạ giọng nhẹ.' : 'Hãy nâng giọng nhẹ.'}`, 'warn');
    }, err => {
      stopSing(false);
      pMsg(`Không dùng được micro: ${App.esc(err.message)}<div class="row mt"><button class="btn btn-sm" type="button" id="sRetry">↻ Thử lại</button><button class="btn btn-sm" type="button" id="sManual">Dùng thủ công</button></div>`, 'error');
      const retryBtn = App.$('#sRetry');
      const manualBtn = App.$('#sManual');
      if (retryBtn) retryBtn.addEventListener('click', startSing);
      if (manualBtn) {
        manualBtn.addEventListener('click', () => {
          App.$('#tPlay').click();
          pMsg('Chế độ thủ công: nghe nốt chuẩn, hát theo và tự cảm nhận độ cao.', 'info');
        });
      }
    });
  }

  App.$('#tStart').addEventListener('click', startSing);
  App.$('#tStop').addEventListener('click', () => { stopSing(true); });

  // ================= TABS =================
  const initialTab = ['exam', 'rhythm', 'keys', 'sing'].includes(App.qs('tab')) ? App.qs('tab') : 'exam';
  App.tabs(App.$('[role="tablist"]').parentNode, {
    initial: initialTab,
    onChange: name => {
      currentTab = name;
      stopPlay();
      if (name === 'keys') loadKeyPractice();
      if (name !== 'rhythm') stopMetro();
      if (name !== 'sing') stopSing();
    }
  });

  loadExamData();
  window.addEventListener('pageshow', e => { if (e.persisted && !activeQuiz) loadExamData(); });
  window.addEventListener('pagehide', () => {
    stopPlay();
    stopMetro();
    stopSing();
  });
});

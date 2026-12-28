/* teacher-exam-manage.html – Quản lý đề luyện nghe & bộ sinh câu hỏi AI-2 theo quy tắc */
App.ready(user => {
  const list = App.$('#list');
  const info = App.$('#resultInfo');
  const qEl = App.$('#q');
  const kindFilter = App.$('#kindFilter');
  const levelEl = App.$('#level');
  const statusEl = App.$('#status');

  const aiForm = App.$('#aiForm');
  const aiResult = App.$('#aiResult');
  const aiSaveBtn = App.$('#aiSaveExamBtn');
  const aiAppendBtn = App.$('#aiAppendExamBtn');

  let exams = [];
  let levels = {};
  let levelList = [];
  let subs = [];
  let generated = [];
  let player = null;

  const stopPlay = () => {
    if (player) player.stop();
    player = null;
  };

  const PITCH_OPTS = ['Đô', 'Rê', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
  const LETTER_IDX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  const INTERVAL_OPTS = ['Quãng 2', 'Quãng 3', 'Quãng 4', 'Quãng 5', 'Quãng 6', 'Quãng 7', 'Quãng 8'];
  const MELODY_OPTS = ['Đi lên', 'Đi xuống', 'Lên rồi xuống', 'Giữ nguyên'];
  const RHYTHM_PRESETS = [
    { durs: [1, 1, 2], idx: 0, label: 'Đen – Đen – Trắng', sum: '1 + 1 + 2 = 4 phách' },
    { durs: [2, 1, 1], idx: 2, label: 'Trắng – Đen – Đen', sum: '2 + 1 + 1 = 4 phách' },
    { durs: [0.5, 0.5, 1, 2], idx: 3, label: 'Móc đơn – Móc đơn – Đen – Trắng', sum: '0.5 + 0.5 + 1 + 2 = 4 phách' },
    { durs: [1, 1, 1, 1], idx: 1, label: 'Đen – Đen – Đen – Đen', sum: '1 + 1 + 1 + 1 = 4 phách' }
  ];
  const RHYTHM_OPTS = ['Đen – Đen – Trắng', 'Đen – Đen – Đen – Đen', 'Trắng – Đen – Đen', 'Móc đơn – Móc đơn – Đen – Trắng'];

  kindFilter.innerHTML = '<option value="">Mọi dạng câu</option>' +
    Object.keys(App.KIND_LABEL).map(k => `<option value="${k}">${App.esc(App.KIND_LABEL[k])}</option>`).join('');

  statusEl.innerHTML = '<option value="">Mọi trạng thái</option>' +
    ['draft', 'published', 'archived'].map(k => `<option value="${k}">${App.esc(App.STATUS[k][0])}</option>`).join('');

  function parseAiTokens(raw) {
    const parts = String(raw || '').split(/[\s,;]+/).map(s => s.trim()).filter(Boolean);
    const notes = [];
    const pairs = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.includes('-')) {
        const sub = p.split('-').map(x => x.trim()).filter(Boolean);
        if (sub.length !== 2 || !MelodAudio.isValid(sub[0]) || !MelodAudio.isValid(sub[1])) {
          return { error: `Cặp nốt "${p}" không hợp lệ (ví dụ đúng: C4-G4).` };
        }
        pairs.push([sub[0], sub[1]]);
        notes.push(sub[0], sub[1]);
      } else {
        if (!MelodAudio.isValid(p)) {
          return { error: `Nốt "${p}" không hợp lệ (ví dụ đúng: C4, F#4, Bb3).` };
        }
        notes.push(p);
      }
    }
    if (notes.length < 2) return { error: 'Vui lòng nhập ít nhất 2 nốt nhạc.' };
    if (notes.length > 8 && !pairs.length) return { error: 'Tối đa 8 nốt cho mỗi lần sinh câu hỏi.' };
    return { notes, pairs };
  }

  function generateQuestions(rawNotes, kind, bpm) {
    const parsed = parseAiTokens(rawNotes);
    if (parsed.error) return { error: parsed.error };
    const { notes, pairs } = parsed;
    const questions = [];

    if (kind === 'pitch') {
      notes.forEach((n, idx) => {
        const infoNote = MelodAudio.parse(n);
        const ans = LETTER_IDX[infoNote.letter];
        questions.push({
          id: idx + 1,
          kind: 'pitch',
          prompt: 'Bạn nghe thấy nốt nào?',
          play: [{ n, d: 2 }],
          bpm,
          options: PITCH_OPTS.slice(),
          answer: ans,
          explanation: `Đây là ${MelodAudio.fullLabel(n)}, tần số ≈ ${MelodAudio.freq(n).toFixed(1)} Hz.`
        });
      });
    } else if (kind === 'interval') {
      const listPairs = pairs.length ? pairs : notes.slice(0, -1).map((n, i) => [n, notes[i + 1]]);
      listPairs.forEach(([n1, n2], idx) => {
        const s1 = Staff.parse(n1).step;
        const s2 = Staff.parse(n2).step;
        const diff = Math.abs(s2 - s1);
        const deg = diff === 0 ? 8 : (diff >= 7 && diff % 7 === 0 ? 8 : (diff % 7) + 1);
        const semi = Math.abs(MelodAudio.toMidi(n2) - MelodAudio.toMidi(n1));
        const ans = Math.max(0, Math.min(INTERVAL_OPTS.length - 1, deg - 2));
        questions.push({
          id: idx + 1,
          kind: 'interval',
          prompt: 'Hai nốt vừa nghe tạo thành quãng mấy?',
          play: [{ n: n1, d: 1.5 }, { n: n2, d: 1.5 }],
          bpm,
          options: INTERVAL_OPTS.slice(),
          answer: ans,
          explanation: `Từ ${MelodAudio.fullLabel(n1)} đến ${MelodAudio.fullLabel(n2)} là quãng ${deg} (${semi} nửa cung).`
        });
      });
    } else if (kind === 'melody') {
      const winSize = notes.length >= 4 ? 4 : notes.length;
      const slices = [];
      for (let i = 0; i <= notes.length - winSize; i += Math.max(1, winSize - 1)) {
        slices.push(notes.slice(i, i + winSize));
      }
      if (!slices.length) slices.push(notes);
      slices.forEach((sl, idx) => {
        const mids = sl.map(n => MelodAudio.toMidi(n));
        const first = mids[0];
        const last = mids[mids.length - 1];
        const peak = Math.max(...mids);
        let ans = 3;
        if (mids.every(m => m === first)) ans = 3;
        else if (peak > first && peak > last && mids.indexOf(peak) > 0 && mids.indexOf(peak) < mids.length - 1) ans = 2;
        else if (last > first) ans = 0;
        else if (last < first) ans = 1;
        questions.push({
          id: idx + 1,
          kind: 'melody',
          prompt: 'Chiều cao độ của chuỗi nốt vừa nghe thay đổi thế nào?',
          play: sl.map(n => ({ n, d: 1 })),
          bpm,
          options: MELODY_OPTS.slice(),
          answer: ans,
          explanation: `Chuỗi nốt phát là ${sl.map(n => MelodAudio.fullLabel(n)).join(' → ')} (${MELODY_OPTS[ans].toLowerCase()}).`
        });
      });
    } else {
      const count = Math.min(RHYTHM_PRESETS.length, Math.max(2, notes.length));
      for (let i = 0; i < count; i++) {
        const preset = RHYTHM_PRESETS[i];
        const baseNote = notes[i % notes.length];
        questions.push({
          id: i + 1,
          kind: 'rhythm',
          prompt: 'Nghe mẫu nhịp và chọn cách đọc trường độ đúng.',
          play: preset.durs.map(d => ({ n: baseNote, d })),
          bpm,
          options: RHYTHM_OPTS.slice(),
          answer: preset.idx,
          explanation: `Mẫu nhịp gồm ${preset.label.toLowerCase()} trên nốt ${MelodAudio.fullLabel(baseNote)} (${preset.sum}).`
        });
      }
    }
    return { questions };
  }

  function getAcceptedGenerated() {
    return generated
      .filter(q => q._decision !== 'rejected')
      .map((q, idx) => ({
        id: idx + 1,
        kind: q.kind,
        prompt: q.prompt,
        play: q.play,
        bpm: q.bpm,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation
      }));
  }

  function editGeneratedQuestion(idx) {
    const q = generated[idx];
    if (!q) return;
    const optChoices = (q.options || []).map((o, oi) => ({ value: String(oi), label: o }));
    App.formModal({
      title: `Chỉnh sửa câu hỏi #${idx + 1}`,
      values: {
        prompt: q.prompt,
        answer: String(q.answer),
        explanation: q.explanation || ''
      },
      fields: [
        { name: 'prompt', label: 'Nội dung câu hỏi', required: true, minLength: 5, maxLength: 200, full: true },
        { name: 'answer', label: 'Đáp án đúng', type: 'select', required: true, options: optChoices },
        { name: 'explanation', label: 'Lời giải thích nhạc lý', type: 'textarea', rows: 3, required: true, maxLength: 400 }
      ],
      onSubmit: vals => {
        q.prompt = vals.prompt;
        q.answer = Number(vals.answer);
        q.explanation = vals.explanation;
        q._decision = 'accepted';
        renderGenerated();
        App.toast(`Đã cập nhật câu hỏi #${idx + 1}.`, 'success');
      }
    });
  }

  function openAppendModal() {
    const accepted = getAcceptedGenerated();
    if (!accepted.length) return App.toast('Cần chấp nhận ít nhất 1 câu hỏi trước khi thêm vào đề.', 'warn');
    const available = exams.filter(e => e.status !== 'archived');
    if (!available.length) return App.toast('Chưa có đề nào khả dụng để thêm câu hỏi.', 'warn');
    App.formModal({
      title: `Thêm ${accepted.length} câu vào đề có sẵn`,
      submitLabel: 'Thêm vào đề',
      values: { examId: String(available[0].id) },
      fields: [
        {
          name: 'examId',
          label: 'Chọn đề luyện nghe',
          type: 'select',
          required: true,
          full: true,
          options: available.map(e => ({ value: String(e.id), label: `${e.title} (${(e.questions || []).length} câu)` }))
        }
      ],
      onSubmit: vals => {
        const target = exams.find(e => String(e.id) === String(vals.examId));
        if (!target) throw new Error('Không tìm thấy đề đã chọn.');
        const baseQs = (target.questions || []).slice();
        const maxId = baseQs.reduce((m, x) => Math.max(m, +x.id || 0), 0);
        const merged = baseQs.concat(accepted.map((q, i) => Object.assign({}, q, { id: maxId + i + 1 })));
        return API.update('listeningExams', target.id, { questions: merged }).then(() => {
          App.toast(`Đã thêm ${accepted.length} câu hỏi vào đề "${target.title}".`, 'success');
          generated = [];
          renderGenerated();
          load();
        });
      }
    });
  }

  function renderGenerated() {
    const accepted = getAcceptedGenerated();
    aiSaveBtn.disabled = !accepted.length;
    if (aiAppendBtn) aiAppendBtn.disabled = !accepted.length || !exams.some(e => e.status !== 'archived');
    if (!generated.length) {
      aiResult.innerHTML = '';
      return;
    }
    aiResult.innerHTML = `<div class="row-between mb">
        <strong>Đã sinh ${generated.length} câu hỏi (${App.esc(App.KIND_LABEL[generated[0].kind] || '')}) · Đã chọn ${accepted.length}/${generated.length} câu</strong>
        <span class="small muted">Duyệt từng câu (Chấp nhận / Sửa / Loại bỏ) rồi lưu vào ngân hàng đề.</span>
      </div>
      <div class="t-ai-list">${generated.map((q, idx) => {
        const rejected = q._decision === 'rejected';
        return `<article class="q-card${rejected ? ' t-q-rejected' : ''}">
          <div class="row-between mb">
            <div>
              <strong>Câu ${idx + 1}: ${App.esc(q.prompt)}</strong>
              <span class="badge ${rejected ? 'badge-danger' : 'badge-success'}">${rejected ? 'Đã loại bỏ' : 'Chấp nhận'}</span>
            </div>
            <div class="row">
              <button class="btn btn-sm" type="button" data-ai-play="${idx}">🔊 Nghe câu hỏi</button>
              <button class="btn btn-sm" type="button" data-ai-edit="${idx}">✏️ Sửa</button>
              ${rejected
                ? `<button class="btn btn-sm btn-primary" type="button" data-ai-accept="${idx}">↺ Chấp nhận lại</button>`
                : `<button class="btn btn-sm btn-danger" type="button" data-ai-reject="${idx}">✖ Loại bỏ</button>`}
            </div>
          </div>
          <div class="t-ai-options">${(q.options || []).map((opt, oi) => `
            <span class="t-ai-opt${oi === q.answer ? ' is-correct' : ''}">${App.esc(opt)}${oi === q.answer ? ' <span class="badge badge-success">Đáp án đúng</span>' : ''}</span>
          `).join('')}</div>
          <div class="explain">${App.esc(q.explanation)}</div>
        </article>`;
      }).join('')}
      </div>`;

    App.$$('[data-ai-play]', aiResult).forEach(b => b.addEventListener('click', () => {
      const q = generated[+b.dataset.aiPlay];
      if (!q) return;
      stopPlay();
      try {
        player = MelodAudio.playSequence(q.play, q.bpm || 80);
      } catch (e) {
        App.toast(e.message, 'error');
      }
    }));

    App.$$('[data-ai-edit]', aiResult).forEach(b => b.addEventListener('click', () => {
      editGeneratedQuestion(+b.dataset.aiEdit);
    }));

    App.$$('[data-ai-reject]', aiResult).forEach(b => b.addEventListener('click', () => {
      const q = generated[+b.dataset.aiReject];
      if (!q) return;
      q._decision = 'rejected';
      renderGenerated();
    }));

    App.$$('[data-ai-accept]', aiResult).forEach(b => b.addEventListener('click', () => {
      const q = generated[+b.dataset.aiAccept];
      if (!q) return;
      q._decision = 'accepted';
      renderGenerated();
    }));
  }

  const aiRules = {
    notes: {
      label: 'Chuỗi nốt đầu vào',
      required: true,
      validate: v => {
        const res = parseAiTokens(v);
        return res.error || '';
      }
    },
    kind: { label: 'Dạng câu hỏi', required: true },
    bpm: { label: 'Nhịp độ (BPM)', required: true, min: 40, max: 200 }
  };

  App.liveClear(aiForm);
  aiForm.addEventListener('submit', e => {
    e.preventDefault();
    const vals = App.checkForm(aiForm, aiRules);
    if (!vals) return;
    const res = generateQuestions(vals.notes, vals.kind, Number(vals.bpm));
    if (res.error) {
      App.toast(res.error, 'error');
      return;
    }
    generated = res.questions;
    renderGenerated();
    App.toast(`Đã sinh ${generated.length} câu hỏi theo quy tắc.`, 'success');
  });

  App.$('#aiPlayBtn').addEventListener('click', () => {
    const vals = App.checkForm(aiForm, aiRules);
    if (!vals) return;
    const parsed = parseAiTokens(vals.notes);
    if (parsed.error) return App.toast(parsed.error, 'error');
    stopPlay();
    try {
      player = MelodAudio.playSequence(parsed.notes.map(n => ({ n, d: 1 })), Number(vals.bpm));
    } catch (e) {
      App.toast(e.message, 'error');
    }
  });

  aiSaveBtn.addEventListener('click', () => {
    const accepted = getAcceptedGenerated();
    if (!accepted.length) return;
    openExamForm(null, accepted);
  });

  if (aiAppendBtn) {
    aiAppendBtn.addEventListener('click', openAppendModal);
  }

  function openExamForm(item, presetQuestions) {
    const isEdit = !!item;
    const lvOpts = levelList.map(lv => ({ value: String(lv.id), label: lv.name }));
    const stOpts = [
      { value: 'draft', label: App.STATUS.draft[0] },
      { value: 'published', label: App.STATUS.published[0] }
    ];
    if (isEdit && item.status === 'archived') {
      stOpts.push({ value: 'archived', label: App.STATUS.archived[0] });
    }

    const fields = [
      { name: 'title', label: 'Tên đề luyện nghe', required: true, minLength: 4, maxLength: 100, full: true, placeholder: 'Ví dụ: Nhận biết quãng 2 – 5' },
      { name: 'levelId', label: 'Cấp độ', type: 'select', options: lvOpts },
      { name: 'durationMin', label: 'Thời lượng (phút)', type: 'number', required: true, min: 3, max: 60 },
      { name: 'status', label: 'Trạng thái', type: 'select', options: stOpts },
      { name: 'description', label: 'Mô tả đề', type: 'textarea', rows: 2, required: true, maxLength: 300, placeholder: 'Mục tiêu kiểm tra kỹ năng nghe…' }
    ];

    if (!isEdit && !presetQuestions) {
      fields.push({
        name: 'seedNotes',
        label: 'Nốt khởi tạo nhanh (tùy chọn)',
        full: true,
        help: 'Nếu nhập (ví dụ: C4 D4 E4 G4), hệ thống tự sinh câu hỏi nốt đơn ban đầu.',
        validate: v => {
          if (!v) return '';
          const r = parseAiTokens(v);
          return r.error || '';
        }
      });
    }

    const values = isEdit ? {
      title: item.title,
      levelId: String(item.levelId || ''),
      durationMin: item.durationMin || 8,
      status: item.status,
      description: item.description || ''
    } : {
      title: presetQuestions ? `Đề ${App.KIND_LABEL[presetQuestions[0].kind] || 'nghe'} (AI-2)` : '',
      levelId: lvOpts[0] ? lvOpts[0].value : '',
      durationMin: 8,
      status: 'draft',
      description: presetQuestions ? `Bộ ${presetQuestions.length} câu hỏi sinh tự động từ nốt nhạc.` : '',
      seedNotes: 'C4 D4 E4 G4'
    };

    return App.formModal({
      title: isEdit ? 'Chỉnh sửa đề luyện nghe' : (presetQuestions ? `Lưu đề mới (${presetQuestions.length} câu)` : 'Tạo đề luyện nghe mới'),
      size: 'lg',
      values,
      fields,
      onSubmit: vals => {
        let qs = isEdit ? (item.questions || []) : (presetQuestions ? presetQuestions.slice() : []);
        if (!isEdit && !presetQuestions && vals.seedNotes) {
          const gen = generateQuestions(vals.seedNotes, 'pitch', 80);
          if (!gen.error) qs = gen.questions;
        }
        const payload = {
          title: vals.title,
          levelId: vals.levelId ? Number(vals.levelId) : null,
          durationMin: Number(vals.durationMin),
          status: vals.status,
          description: vals.description,
          questions: qs,
          createdBy: isEdit ? item.createdBy : user.id
        };
        const req = isEdit ? API.update('listeningExams', item.id, payload) : API.create('listeningExams', payload);
        return req.then(() => {
          App.toast(isEdit ? 'Đã cập nhật đề luyện nghe.' : 'Đã tạo đề luyện nghe mới.', 'success');
          if (presetQuestions) {
            generated = [];
            renderGenerated();
          }
          load();
        });
      }
    });
  }

  function viewExam(ex) {
    const qs = ex.questions || [];
    const body = qs.length ? `<div class="t-ai-list">${qs.map((q, idx) => `
      <article class="q-card">
        <div class="row-between mb">
          <strong>Câu ${idx + 1} (${App.esc(App.KIND_LABEL[q.kind] || q.kind)}): ${App.esc(q.prompt)}</strong>
          ${q.play && q.play.length ? `<button class="btn btn-sm" type="button" data-view-play="${idx}">🔊 Nghe</button>` : ''}
        </div>
        ${q.options ? `<div class="t-ai-options">${q.options.map((o, oi) => `<span class="t-ai-opt${oi === q.answer ? ' is-correct' : ''}">${App.esc(o)}</span>`).join('')}</div>` : ''}
        ${q.pattern ? `<p class="small muted m-0">Mẫu gõ phách: ${q.pattern.join(' – ')}</p>` : ''}
        ${q.explanation ? `<div class="explain">${App.esc(q.explanation)}</div>` : ''}
      </article>`).join('')}</div>` : '<p class="muted">Đề này chưa có câu hỏi nào.</p>';

    const m = App.modal({
      title: `${ex.title} (${qs.length} câu · ${ex.durationMin || 8} phút)`,
      size: 'lg',
      body,
      foot: '<button class="btn btn-primary" type="button" data-cancel>Đóng</button>',
      onClose: stopPlay
    });
    App.$$('[data-view-play]', m.el).forEach(b => b.addEventListener('click', () => {
      const q = qs[+b.dataset.viewPlay];
      if (!q || !q.play) return;
      stopPlay();
      try {
        player = MelodAudio.playSequence(q.play, q.bpm || 80);
      } catch (e) {
        App.toast(e.message, 'error');
      }
    }));
  }

  function draw() {
    if (!exams.length) {
      info.textContent = '';
      App.state(list, 'empty', {
        icon: '📝',
        title: 'Chưa có đề luyện nghe',
        text: 'Tạo đề luyện nghe mới hoặc dùng công cụ AI-2 ở trên để sinh câu hỏi từ nốt nhạc.',
        actionLabel: 'Tạo đề đầu tiên',
        onAction: () => openExamForm()
      });
      return;
    }

    const q = qEl.value.trim().toLowerCase();
    const kf = kindFilter.value;
    const lv = levelEl.value;
    const st = statusEl.value;

    const rows = exams.filter(ex => {
      const kinds = new Set((ex.questions || []).map(x => x.kind));
      return (!kf || kinds.has(kf)) &&
        (!lv || String(ex.levelId) === lv) &&
        (!st || ex.status === st) &&
        (!q || (ex.title + ' ' + (ex.description || '')).toLowerCase().includes(q));
    });

    info.textContent = `Hiển thị ${rows.length}/${exams.length} đề luyện nghe`;

    if (!rows.length) {
      App.state(list, 'empty', {
        icon: '🔎',
        title: 'Không có đề phù hợp',
        text: 'Thử bỏ bớt bộ lọc hoặc đổi từ khóa tìm kiếm.',
        actionLabel: 'Xóa bộ lọc',
        onAction: () => {
          qEl.value = '';
          kindFilter.value = '';
          levelEl.value = '';
          statusEl.value = '';
          draw();
        }
      });
      return;
    }

    list.innerHTML = `<div class="table-wrap"><table class="responsive">
      <caption class="sr-only">Danh sách đề luyện nghe</caption>
      <thead><tr>
        <th scope="col">Tên đề</th>
        <th scope="col">Dạng câu</th>
        <th scope="col">Cấp độ</th>
        <th scope="col">Số câu / Thời lượng</th>
        <th scope="col">Lượt nộp</th>
        <th scope="col">Trạng thái</th>
        <th scope="col">Thao tác</th>
      </tr></thead>
      <tbody>${rows.map(ex => {
        const kinds = Array.from(new Set((ex.questions || []).map(x => App.KIND_LABEL[x.kind] || x.kind)));
        const lvName = (levels[ex.levelId] || {}).name || '—';
        const subCount = subs.filter(s => s.examId === ex.id && s.status !== 'canceled').length;
        const stBtn = ex.status === 'draft'
          ? `<button class="btn btn-sm btn-primary" type="button" data-status="${ex.id}" data-next="published">Xuất bản</button>`
          : ex.status === 'published'
            ? `<button class="btn btn-sm" type="button" data-status="${ex.id}" data-next="archived">Lưu trữ</button>`
            : `<button class="btn btn-sm" type="button" data-status="${ex.id}" data-next="draft">Khôi phục</button>`;

        return `<tr>
          <td data-label="Tên đề"><div class="t-cell-main"><strong>${App.esc(ex.title)}</strong><span class="small">${App.esc(ex.description || '')}</span></div></td>
          <td data-label="Dạng câu">${kinds.length ? kinds.map(k => `<span class="badge badge-primary">${App.esc(k)}</span>`).join(' ') : '—'}</td>
          <td data-label="Cấp độ">${App.esc(lvName)}</td>
          <td data-label="Số câu / Thời lượng">${(ex.questions || []).length} câu · ${ex.durationMin || 8} phút</td>
          <td data-label="Lượt nộp">${subCount} lượt</td>
          <td data-label="Trạng thái">${App.badge(ex.status)}</td>
          <td class="td-actions">
            <div class="actions">
              <button class="btn btn-sm" type="button" data-view="${ex.id}">👁 Xem</button>
              <button class="btn btn-sm" type="button" data-edit="${ex.id}">✏️ Sửa</button>
              ${stBtn}
              ${ex.status === 'draft' ? `<button class="btn btn-sm btn-danger" type="button" data-del="${ex.id}">🗑 Xóa</button>` : ''}
            </div>
          </td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;

    App.$$('[data-view]', list).forEach(b => b.addEventListener('click', () => {
      const ex = exams.find(x => x.id === +b.dataset.view);
      if (ex) viewExam(ex);
    }));

    App.$$('[data-edit]', list).forEach(b => b.addEventListener('click', () => {
      const ex = exams.find(x => x.id === +b.dataset.edit);
      if (ex) openExamForm(ex);
    }));

    App.$$('[data-status]', list).forEach(b => b.addEventListener('click', () => {
      App.setBusy(b, true, 'Đang lưu…');
      API.update('listeningExams', +b.dataset.status, { status: b.dataset.next }).then(() => {
        App.toast('Đã cập nhật trạng thái đề.', 'success');
        load();
      }).catch(e => {
        App.setBusy(b, false);
        App.toast(e.message, 'error');
      });
    }));

    App.$$('[data-del]', list).forEach(b => b.addEventListener('click', () => {
      const ex = exams.find(x => x.id === +b.dataset.del);
      if (!ex) return;
      App.confirm({
        title: 'Xóa đề bản nháp',
        message: `Bạn có chắc muốn xóa đề "${App.esc(ex.title)}"?`,
        okLabel: 'Xóa',
        danger: true
      }).then(ok => {
        if (!ok) return;
        API.remove('listeningExams', ex.id).then(() => {
          App.toast('Đã xóa đề luyện nghe.', 'success');
          load();
        }).catch(e => App.toast(e.message, 'error'));
      });
    }));
  }

  function load() {
    stopPlay();
    return App.load(
      list,
      () => Promise.all([API.list('listeningExams'), API.list('levels'), API.list('submissions')]),
      ([ex, lv, sb]) => {
        exams = ex;
        levelList = lv;
        levels = App.byId(lv);
        subs = sb;

        const prevLv = levelEl.value;
        levelEl.innerHTML = '<option value="">Mọi cấp độ</option>' +
          lv.map(x => `<option value="${x.id}">${App.esc(x.name)}</option>`).join('');
        if (lv.some(x => String(x.id) === prevLv)) levelEl.value = prevLv;

        draw();
      },
      {
        allowEmpty: true,
        empty: {
          icon: '📝',
          title: 'Chưa có đề luyện nghe',
          text: 'Hãy tạo đề luyện nghe đầu tiên.',
          actionLabel: 'Tạo đề đầu tiên',
          onAction: () => openExamForm()
        }
      }
    );
  }

  App.$('#addBtn').addEventListener('click', () => openExamForm());
  const reDraw = App.debounce(() => { if (exams.length) draw(); }, 200);
  qEl.addEventListener('input', reDraw);
  [kindFilter, levelEl, statusEl].forEach(el => el.addEventListener('change', reDraw));
  window.addEventListener('pagehide', stopPlay);

  load();
});

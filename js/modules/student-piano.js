/* =====================================================
   student-note-piano.html
   Cách 1: bàn phím canvas + khuông hiện nốt  |  Cách 3: bài mẫu từng bước (phát / bước / tập theo)
   Cách 4: flashcard nhạc lý                  |  Tùy chọn AI-1: nhận diện cao độ khi hát (theo quy tắc)
   ===================================================== */
App.ready(user => {
  const $ = App.$, staff = $('#staff');
  let mode = 'free', history = [], sheets = [], sheet = null, seq = [], stepIdx = -1, player = null;
  let practicing = false, pIdx = 0, pMiss = 0, pTotal = 0;

  // ================= CÁCH 1: BÀN PHÍM + KHUÔNG =================
  const timbre = $('#timbre'); timbre.value = Settings.get().timbre;
  timbre.addEventListener('change', () => Settings.set({ timbre: timbre.value }));

  function readout(note) {
    $('#noteBig').textContent = MelodAudio.label(note);
    $('#noteSub').textContent = `${note} · ${MelodAudio.freq(note).toFixed(1)} Hz · MIDI ${MelodAudio.toMidi(note)}`;
  }
  function drawFree() { Staff.draw(staff, history, { highlight: history.length - 1, emptyText: 'Nhấn phím đàn để xem nốt.' }); }

  const kb = new PianoKeyboard($('#piano'), {
    start: 'C4', whites: 15,
    onDown(note) {
      try { MelodAudio.playNote(note, 0.9); } catch (e) { App.toast(e.message, 'error'); return; }
      readout(note);
      if (mode === 'sample' && practicing) return practiceHit(note);
      if (mode === 'free') { history.push(note); if (history.length > 16) history.shift(); drawFree(); App.logPractice('note'); }
    }
  });
  kb.bindComputerKeys(() => mode !== 'sing');
  $('#optLabels').addEventListener('change', e => { kb.o.labels = e.target.checked; kb.draw(); });
  $('#optKeys').addEventListener('change', e => { kb.o.showKeys = e.target.checked; kb.draw(); });
  $('#clearBtn').addEventListener('click', () => { history = []; drawFree(); $('#noteBig').textContent = '—'; $('#noteSub').textContent = 'Hãy nhấn một phím đàn'; });

  $('#saveBtn').addEventListener('click', () => {
    if (history.length < 2) return App.toast('Hãy chơi ít nhất 2 nốt rồi mới lưu.', 'warn');
    App.formModal({
      title: 'Lưu giai điệu của bạn', intro: `Giai điệu gồm ${history.length} nốt: ${history.map(n => MelodAudio.label(n)).join(' – ')}`,
      fields: [{ name: 'title', label: 'Tên giai điệu', required: true, maxLength: 60, placeholder: 'Ví dụ: Giai điệu buổi sáng', full: true },
      { name: 'bpm', label: 'Tốc độ (BPM)', type: 'number', min: 40, max: 200, default: 90, required: true }],
      onSubmit: v => API.create('sheetNotes', { title: v.title, bpm: v.bpm, timeSignature: '4/4', ownerId: user.id, notes: history.map(n => ({ n, d: 1 })) })
    }).then(r => { if (r) { App.toast('Đã lưu giai điệu', 'success'); loadMine(); loadSheets(); } });
  });

  // ---- Giai điệu của tôi (C/R/D) ----
  function loadMine() {
    const box = $('#mySheets');
    App.load(box, () => API.list('sheetNotes', { ownerId: user.id, _sort: 'createdAt', _order: 'desc' }), rows => {
      box.innerHTML = `<ul class="list">${rows.map(s => `<li><div><strong>${App.esc(s.title)}</strong><div class="small muted">${s.notes.length} nốt · ${s.bpm} BPM · ${App.fmtDate(s.createdAt, false)}</div></div>
        <div class="row"><button class="btn btn-sm" type="button" data-play="${s.id}">▶ Nghe</button><button class="btn btn-sm" type="button" data-open="${s.id}">Tập theo</button><button class="btn btn-sm btn-danger" type="button" data-del="${s.id}" aria-label="Xóa ${App.esc(s.title)}">Xóa</button></div></li>`).join('')}</ul>`;
      App.$$('[data-play]', box).forEach(b => b.addEventListener('click', () => { const s = rows.find(x => x.id === +b.dataset.play); stopPlayer(); try { player = App.playOnStaff(staff, s.notes, s.bpm, { onEnd: () => { player = null; } }); } catch (e) { App.toast(e.message, 'error'); } }));
      App.$$('[data-open]', box).forEach(b => b.addEventListener('click', () => { tabs.select('sample'); pickSheet(+b.dataset.open); }));
      App.$$('[data-del]', box).forEach(b => b.addEventListener('click', () => App.confirm({ title: 'Xóa giai điệu', message: 'Bạn chắc chắn muốn xóa giai điệu này?', danger: true, okLabel: 'Xóa' }).then(ok => ok && API.remove('sheetNotes', +b.dataset.del).then(() => { App.toast('Đã xóa', 'success'); loadMine(); loadSheets(); }).catch(e => App.toast(e.message, 'error')))));
    }, { layout: 'rows', count: 1, empty: { icon: '🎼', title: 'Bạn chưa lưu giai điệu nào', text: 'Chơi vài nốt trên bàn phím rồi bấm “Lưu giai điệu”.' } });
  }

  // ================= CÁCH 3: BÀI MẪU TỪNG BƯỚC =================
  const msg = $('#sMsg'), sel = $('#sheetSel');
  const origAudioWrap = $('#origAudioWrap'), origAudio = $('#origAudio'), origAudioTitle = $('#origAudioTitle');
  const uploadedAudioUrls = {};
  const setMsg = (html, type) => { msg.className = 'alert alert-' + (type || 'info'); msg.innerHTML = html; };
  function syncOrigAudio(s) {
    if (!origAudioWrap || !origAudio) return;
    const url = s && uploadedAudioUrls[s.id];
    if (url) {
      origAudioWrap.classList.remove('hidden');
      if (origAudioTitle) origAudioTitle.textContent = '🎵 Nhạc gốc: ' + s.title;
      if (origAudio.src !== url) origAudio.src = url;
    } else {
      origAudio.pause();
      origAudio.removeAttribute('src');
      origAudioWrap.classList.add('hidden');
    }
  }
  function stopPlayer() { if (player) player.stop(); player = null; }
  function drawSheet(extra) { Staff.draw(staff, seq, Object.assign({ beats: 4 }, extra || {})); }
  function setProgress(n) { $('#sBar').style.width = (seq.length ? Math.round(n / seq.length * 100) : 0) + '%'; }

  function loadSheets() {
    setMsg('⏳ Đang tải bản nhạc…');
    return API.list('sheetNotes').then(rows => {
      sheets = rows.filter(s => s.ownerId === null || s.ownerId === user.id);
      if (!sheets.length) { sel.innerHTML = ''; return setMsg('Chưa có bản nhạc nào trong hệ thống.', 'warn'); }
      const keep = sheet && sheets.find(s => s.id === sheet.id);
      sel.innerHTML = sheets.map(s => `<option value="${s.id}">${s.ownerId ? '⭐ ' : ''}${App.esc(s.title)}</option>`).join('');
      pickSheet(keep ? keep.id : (+App.qs('sheet') || sheets[0].id), true);
    }).catch(err => {
      setMsg(`Không tải được bản nhạc: ${App.esc(err.message)} <button class="btn btn-sm" type="button" id="retrySheets">↻ Thử lại</button>`, 'error');
      const r = $('#retrySheets'); if (r) r.addEventListener('click', loadSheets);
    });
  }
  function pickSheet(id, quiet) {
    const s = sheets.find(x => x.id === id) || sheets[0]; if (!s) return;
    stopPlayer(); practicing = false; kb.set('hints', []); sheet = s; seq = s.notes; stepIdx = -1; sel.value = s.id;
    $('#tempo').value = s.bpm; $('#tempoVal').textContent = s.bpm; setProgress(0);
    syncOrigAudio(s);
    if (mode === 'sample') drawSheet();
    if (!quiet) setMsg(`Đã chọn “${App.esc(s.title)}” – ${seq.length} nốt. Bấm “Phát cả bài”, “Bước tiếp” hoặc “Tập chơi theo”.`);
    else setMsg('Chọn bài và bấm “Phát cả bài”, “Bước tiếp” hoặc “Tập chơi theo”.');
  }
  sel.addEventListener('change', () => pickSheet(+sel.value));
  $('#tempo').addEventListener('input', e => { $('#tempoVal').textContent = e.target.value; });

  $('#sPlay').addEventListener('click', () => {
    if (!seq.length) return; stopPlayer(); practicing = false; kb.set('hints', []);
    try {
      setMsg('▶ Đang phát… hãy nhìn nốt được tô sáng trên khuông.');
      player = App.playOnStaff(staff, seq, +$('#tempo').value, { beats: 4, onStep: i => { setProgress(i + 1); readout(seq[i].n); kb.flash([seq[i].n], 'active', 250); }, onEnd: stopped => { player = null; if (!stopped) { setMsg('✔ Phát xong! Thử “Tập chơi theo” để tự bấm phím.', 'success'); App.logPractice('sample'); } } });
    } catch (e) { setMsg(App.esc(e.message), 'error'); }
  });
  $('#sStop').addEventListener('click', () => { stopPlayer(); practicing = false; kb.set('hints', []); if (seq.length) drawSheet(); setMsg('Đã dừng.'); });
  function step(delta) {
    if (!seq.length) return; stopPlayer(); practicing = false; kb.set('hints', []);
    stepIdx = Math.max(0, Math.min(seq.length - 1, stepIdx + delta));
    const it = seq[stepIdx]; drawSheet({ highlight: stepIdx, played: seq.map((_, i) => i).filter(i => i < stepIdx) });
    try { MelodAudio.playNote(it.n, Math.max(.4, it.d * 60 / +$('#tempo').value)); } catch (e) { App.toast(e.message, 'error'); }
    readout(it.n); setProgress(stepIdx + 1); kb.flash([it.n], 'active', 400);
    setMsg(`Nốt ${stepIdx + 1}/${seq.length}: <strong>${MelodAudio.label(it.n)}</strong> (${it.n}), ngân ${it.d} phách.`);
  }
  $('#sNext').addEventListener('click', () => step(1)); $('#sPrev').addEventListener('click', () => step(-1));

  // ---- Tải bài hát yêu thích (.mp3/.wav/.ogg/.txt/.json) & tập chơi theo ----
  function openUploadModal() {
    stopPlayer();
    let previewPlayer = null;
    let decodedAudio = null;
    let uploadedFileUrl = null;
    const stopPreview = () => { if (previewPlayer) previewPlayer.stop(); previewPlayer = null; };
    const body = `<form id="upSongForm" novalidate>
      <p class="small muted">Chọn tệp âm thanh (<code>.mp3</code>, <code>.wav</code>, <code>.ogg</code>) để lọc dải giai điệu cục bộ và phát kèm nhạc gốc toàn bài, hoặc tải tệp bản nhạc (<code>.txt</code>, <code>.json</code>) / nhập trực tiếp chuỗi nốt.</p>
      <div class="form-grid">
        <div class="field">
          <label for="upTitle">Tên bài hát <span class="req" aria-hidden="true">*</span></label>
          <input id="upTitle" name="title" type="text" required aria-required="true" maxlength="80" placeholder="Ví dụ: Nơi này có anh">
          <span class="field-error" id="e_upTitle" role="alert"></span>
        </div>
        <div class="field">
          <label for="upBpm">Tốc độ (BPM) <span class="req" aria-hidden="true">*</span></label>
          <input id="upBpm" name="bpm" type="number" min="40" max="200" value="96" required aria-required="true">
          <span class="field-error" id="e_upBpm" role="alert"></span>
        </div>
        <div class="field">
          <label for="upStart">Bắt đầu trích từ giây</label>
          <input id="upStart" name="startSec" type="number" min="0" max="600" value="0">
          <span class="field-help">Nhập giây điệp khúc (vd: 45) để bỏ qua nhạc dạo đầu.</span>
        </div>
        <div class="field">
          <label for="upMaxNotes">Số nốt trích tối đa</label>
          <input id="upMaxNotes" name="maxNotes" type="number" min="8" max="200" value="96">
          <span class="field-help">Tăng lên tới 200 nốt để lấy đoạn dài hơn.</span>
        </div>
      </div>
      <div class="field">
        <label for="upFile">Tải tệp bài hát từ máy (.mp3, .wav, .ogg, .txt, .json)</label>
        <div class="input-group">
          <input id="upFile" type="file" accept=".mp3,.wav,.ogg,.m4a,.txt,.json,audio/*,text/plain,application/json">
          <button class="btn hidden" type="button" id="upReanalyzeBtn">🔄 Trích lại</button>
        </div>
        <span class="field-help">Hệ thống lọc dải tần giọng hát (250–1400 Hz) bằng Goertzel để bắt nốt chủ đạo và giữ bản nhạc gốc để phát hết bài.</span>
      </div>
      <div id="upStatus" class="alert alert-info hidden" role="status" aria-live="polite"></div>
      <div class="field">
        <label for="upNotes">Chuỗi nốt nhạc (nốt:phách) <span class="req" aria-hidden="true">*</span></label>
        <textarea id="upNotes" name="notes" rows="3" required aria-required="true" placeholder="Ví dụ: C4:1 D4:1 E4:1 G4:1 E4:2"></textarea>
        <span class="field-help">Với nhạc Pop có nhiều trống/hòa âm, bạn có thể đổi giây bắt đầu hoặc tinh chỉnh nốt ở ô này (tối thiểu 2 nốt).</span>
        <span class="field-error" id="e_upNotes" role="alert"></span>
      </div>
      <div class="t-staff-preview">
        <div class="row-between">
          <span class="small muted">Xem trước khuông nhạc</span>
          <button class="btn btn-sm" type="button" id="upPlayBtn">🔊 Nghe thử nốt</button>
        </div>
        <canvas class="staff-canvas" id="upStaffPreview" role="img" aria-label="Xem trước khuông nhạc bài hát tải lên"></canvas>
      </div>
    </form>`;

    const m = App.modal({
      title: 'Tải bài hát yêu thích để tập chơi theo',
      size: 'lg',
      body,
      foot: '<button class="btn" type="button" data-cancel>Hủy</button><button class="btn btn-primary" type="submit" form="upSongForm" id="upSaveBtn">🎯 Lưu &amp; Tập chơi theo ngay</button>',
      onClose: stopPreview
    });

    const form = $('#upSongForm', m.el);
    const titleEl = $('#upTitle', m.el);
    const bpmEl = $('#upBpm', m.el);
    const startEl = $('#upStart', m.el);
    const maxNotesEl = $('#upMaxNotes', m.el);
    const fileEl = $('#upFile', m.el);
    const reanalyzeBtn = $('#upReanalyzeBtn', m.el);
    const notesEl = $('#upNotes', m.el);
    const statusEl = $('#upStatus', m.el);
    const staffCv = $('#upStaffPreview', m.el);
    const playBtn = $('#upPlayBtn', m.el);
    const saveBtn = $('#upSaveBtn', m.el);

    App.liveClear(form);

    const setStatus = (text, type) => {
      statusEl.textContent = text;
      statusEl.className = 'alert alert-' + (type || 'info');
    };
    const redrawPreview = () => {
      try {
        const parsed = MelodAudio.parseNotes(notesEl.value);
        Staff.draw(staffCv, parsed.slice(0, 48), { beats: 4 });
      } catch (e) {
        Staff.draw(staffCv, [], { emptyText: 'Nhập chuỗi nốt hoặc chọn tệp để xem trước.' });
      }
    };
    setTimeout(redrawPreview, 40);
    notesEl.addEventListener('input', App.debounce(redrawPreview, 180));

    function runExtraction(fileName) {
      if (!decodedAudio) return;
      const bpm = Math.max(40, Math.min(200, Number(bpmEl.value) || 96));
      const startSec = Math.max(0, Number(startEl.value) || 0);
      const maxNotes = Math.max(8, Math.min(200, Number(maxNotesEl.value) || 96));
      setStatus('⏳ Đang lọc dải giai điệu và trích xuất nốt (xử lý cục bộ)…', 'info');
      MelodAudio.extractNotesFromBuffer(decodedAudio, { bpm, startSec, maxNotes }).then(res => {
        if (!res.notes.length) {
          setStatus('Không nhận diện rõ giai điệu ở đoạn này. Hãy thử đổi "Bắt đầu trích từ giây" (vd: 30 hoặc 45) rồi bấm Trích lại.', 'warn');
          return;
        }
        notesEl.value = res.notes.map(x => `${x.n}:${x.d}`).join(' ');
        redrawPreview();
        setStatus(`✔ Đã trích xuất ${res.notes.length} nốt từ giây ${res.startSec}s (tổng bài ${res.totalDurationSec}s – "${fileName}"). Bản nhạc gốc đã được gắn kèm để phát toàn bài!`, 'success');
      }).catch(err => {
        setStatus('Lỗi khi trích xuất giai điệu: ' + (err && err.message || err), 'error');
      });
    }

    reanalyzeBtn.addEventListener('click', () => {
      const f = fileEl.files && fileEl.files[0];
      runExtraction(f ? f.name : 'tệp âm thanh');
    });

    fileEl.addEventListener('change', () => {
      const file = fileEl.files && fileEl.files[0];
      if (!file) return;
      stopPreview();
      decodedAudio = null;
      uploadedFileUrl = null;
      reanalyzeBtn.classList.add('hidden');
      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      if (!titleEl.value.trim() && baseName) titleEl.value = baseName.slice(0, 80);
      const ext = (file.name.split('.').pop() || '').toLowerCase();

      if (ext === 'json') {
        setStatus('⏳ Đang đọc tệp bản nhạc JSON…', 'info');
        file.text().then(txt => {
          const obj = JSON.parse(txt);
          const arr = Array.isArray(obj) ? obj : (Array.isArray(obj && obj.notes) ? obj.notes : null);
          if (!arr || !arr.length) throw new Error('Tệp JSON cần chứa mảng notes hợp lệ (ví dụ [{"n":"C4","d":1}]).');
          if (obj.title && !titleEl.value.trim()) titleEl.value = String(obj.title).slice(0, 80);
          if (obj.bpm) bpmEl.value = Number(obj.bpm) || 96;
          const formatted = arr.map(x => typeof x === 'string' ? x : `${x.n}:${x.d || 1}`).join(' ');
          MelodAudio.parseNotes(formatted);
          notesEl.value = formatted;
          redrawPreview();
          setStatus(`✔ Đã nhập ${arr.length} nốt từ "${file.name}".`, 'success');
        }).catch(err => setStatus('Không đọc được tệp JSON: ' + err.message, 'error'));
        return;
      }

      if (ext === 'txt') {
        setStatus('⏳ Đang đọc tệp văn bản…', 'info');
        file.text().then(txt => {
          const cleaned = txt.trim();
          const parsed = MelodAudio.parseNotes(cleaned);
          notesEl.value = parsed.map(x => `${x.n}:${x.d}`).join(' ');
          redrawPreview();
          setStatus(`✔ Đã nhập ${parsed.length} nốt từ "${file.name}".`, 'success');
        }).catch(err => setStatus('Tệp .txt không đúng định dạng nốt: ' + err.message, 'error'));
        return;
      }

      // Tệp âm thanh (.mp3, .wav, .ogg, .m4a...)
      uploadedFileUrl = URL.createObjectURL(file);
      setStatus('⏳ Đang giải mã tệp âm thanh…', 'info');
      MelodAudio.decodeAudioFile(file).then(audioBuf => {
        decodedAudio = audioBuf;
        reanalyzeBtn.classList.remove('hidden');
        runExtraction(file.name);
      }).catch(err => {
        setStatus('Không giải mã được tệp âm thanh: ' + (err && err.message || 'định dạng không hỗ trợ.'), 'error');
      });
    });

    playBtn.addEventListener('click', () => {
      stopPreview();
      try {
        const parsed = MelodAudio.parseNotes(notesEl.value);
        const bpm = Math.max(40, Math.min(200, Number(bpmEl.value) || 96));
        previewPlayer = App.playOnStaff(staffCv, parsed.slice(0, 48), bpm, { beats: 4, onEnd: () => { previewPlayer = null; } });
      } catch (e) {
        App.toast(e.message, 'error');
      }
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      const vals = App.checkForm(form, {
        title: { label: 'Tên bài hát', required: true, minLength: 2, maxLength: 80 },
        bpm: { label: 'Tốc độ (BPM)', required: true, min: 40, max: 200 },
        notes: {
          label: 'Chuỗi nốt nhạc',
          required: true,
          validate: v => {
            try {
              const arr = MelodAudio.parseNotes(v);
              if (arr.length < 2) return 'Cần ít nhất 2 nốt nhạc để tập chơi theo.';
              return '';
            } catch (err) {
              return err.message;
            }
          }
        }
      });
      if (!vals) return;
      stopPreview();
      const parsed = MelodAudio.parseNotes(vals.notes);
      App.setBusy(saveBtn, true, 'Đang lưu…');
      API.create('sheetNotes', {
        title: vals.title,
        bpm: Number(vals.bpm),
        timeSignature: '4/4',
        ownerId: user.id,
        notes: parsed
      }).then(created => {
        if (uploadedFileUrl) uploadedAudioUrls[created.id] = uploadedFileUrl;
        m.close();
        App.toast(`Đã lưu "${created.title}" (${parsed.length} nốt). Bắt đầu tập chơi theo!`, 'success');
        loadMine();
        return loadSheets().then(() => {
          tabs.select('sample');
          pickSheet(created.id);
          $('#sPractice').click();
        });
      }).catch(err => {
        App.setBusy(saveBtn, false);
        setStatus(err.message || 'Không lưu được bài hát.', 'error');
      });
    });
  }
  const sUploadBtn = $('#sUploadBtn');
  if (sUploadBtn) sUploadBtn.addEventListener('click', openUploadModal);

  // ---- Tập chơi theo (kiểm tra cao độ bấm đúng/sai) ----
  $('#sPractice').addEventListener('click', () => {
    if (!seq.length) return; stopPlayer(); practicing = true; pIdx = 0; pMiss = 0; pTotal = 0; setProgress(0);
    drawSheet({ highlight: 0 }); kb.set('hints', [seq[0].n]);
    setMsg(`🎯 Bấm phím <strong>${MelodAudio.label(seq[0].n)}</strong> (đang tô vàng trên bàn phím).`);
  });
  function practiceHit(note) {
    const want = seq[pIdx].n; pTotal++;
    if (note === want) {
      kb.flash([note], 'good', 300); pIdx++; setProgress(pIdx);
      if (pIdx >= seq.length) {
        practicing = false; kb.set('hints', []); drawSheet({ played: seq.map((_, i) => i) });
        const acc = Math.round((seq.length / pTotal) * 100); App.logPractice('practice', seq.length);
        return setMsg(`🎉 Hoàn thành! Bạn bấm đúng ${seq.length}/${pTotal} lần (${acc}% chính xác, sai ${pMiss} lần).`, 'success');
      }
      kb.set('hints', [seq[pIdx].n]); drawSheet({ highlight: pIdx, played: seq.map((_, i) => i).filter(i => i < pIdx) });
      setMsg(`✔ Đúng rồi! Nốt tiếp theo: <strong>${MelodAudio.label(seq[pIdx].n)}</strong> (${pIdx + 1}/${seq.length}).`, 'success');
    } else {
      pMiss++; kb.flash([note], 'bad', 350);
      setMsg(`✖ Bạn bấm <strong>${MelodAudio.label(note)}</strong>, nhưng cần <strong>${MelodAudio.label(want)}</strong>. ${MelodAudio.toMidi(note) > MelodAudio.toMidi(want) ? 'Hãy sang trái (thấp hơn).' : 'Hãy sang phải (cao hơn).'}`, 'error');
    }
  }

  // ================= CÁCH 4: FLASHCARD =================
  const FCK = 'melodedu_fc_' + user.id; let deck = [], fcIdx = 0, flipped = false, allCards = [];
  const known = () => { try { return JSON.parse(localStorage.getItem(FCK) || '[]'); } catch (e) { return []; } };
  const setKnown = a => { try { localStorage.setItem(FCK, JSON.stringify(a)); } catch (e) { } };
  function buildDeck(shuffle) {
    const d = $('#deckSel').value; deck = allCards.filter(c => d === 'all' || c.deck === d);
    if (shuffle) deck = deck.slice().sort(() => Math.random() - .5);
    fcIdx = 0; flipped = false; drawCard();
  }
  function drawCard() {
    const root = $('#fcRoot');
    if (!deck.length) return App.state(root, 'empty', { icon: '🃏', title: 'Chưa có thẻ nào', text: 'Bộ thẻ này đang trống.' });
    const c = deck[fcIdx], k = known();
    $('#fcCount').textContent = `Thẻ ${fcIdx + 1}/${deck.length} · Đã nhớ ${deck.filter(x => k.includes(x.id)).length}/${deck.length}`;
    root.innerHTML = `<button class="flashcard ${flipped ? 'back' : ''}" type="button" id="card" aria-label="${flipped ? 'Mặt sau: ' + App.esc(c.back) : 'Mặt trước: ' + App.esc(c.front)}. Nhấn để lật thẻ">
      <span class="muted small">${flipped ? 'ĐÁP ÁN' : 'CÂU HỎI'} · nhấn để lật</span>
      ${c.notes.length ? '<canvas id="fcStaff"></canvas>' : ''}
      <span class="fc-text">${flipped ? App.esc(c.back) : App.esc(c.front)}</span>
      ${!flipped && c.hint ? `<span class="muted small">Gợi ý: ${App.esc(c.hint)}</span>` : ''}${flipped && c.hint ? `<span class="muted small">${App.esc(c.hint)}</span>` : ''}</button>
      <div class="row mt justify-center"><button class="btn" type="button" id="fcPrev">‹ Trước</button>${c.notes.length ? '<button class="btn" type="button" id="fcHear">🔊 Nghe</button>' : ''}
      <button class="btn" type="button" id="fcNo">✖ Chưa nhớ</button><button class="btn btn-primary" type="button" id="fcYes">✔ Đã nhớ</button><button class="btn" type="button" id="fcNext">Sau ›</button></div>
      ${k.includes(c.id) ? '<p class="center small text-success">Bạn đã đánh dấu thẻ này là đã nhớ.</p>' : ''}`;
    const cv = $('#fcStaff'); if (cv) Staff.draw(cv, c.notes.map(n => ({ n, d: 1 })), { labels: flipped, spacing: 9 });
    $('#card').addEventListener('click', () => { flipped = !flipped; drawCard(); $('#card').classList.add('flip'); $('#card').focus(); });
    $('#fcPrev').addEventListener('click', () => go(-1)); $('#fcNext').addEventListener('click', () => go(1));
    const hear = $('#fcHear'); if (hear) hear.addEventListener('click', () => { try { MelodAudio.playSequence(c.notes.length > 1 ? [{ n: c.notes[0], d: 1.2 }, { n: c.notes[1], d: 1.2 }] : [{ n: c.notes[0], d: 1.5 }], 80); } catch (e) { App.toast(e.message, 'error'); } });
    $('#fcYes').addEventListener('click', () => { const a = known(); if (!a.includes(c.id)) a.push(c.id); setKnown(a); App.logPractice('card'); go(1); });
    $('#fcNo').addEventListener('click', () => { setKnown(known().filter(x => x !== c.id)); go(1); });
  }
  function go(d) { fcIdx = (fcIdx + d + deck.length) % deck.length; flipped = false; drawCard(); }
  $('#deckSel').addEventListener('change', () => buildDeck(false)); $('#fcShuffle').addEventListener('click', () => buildDeck(true));
  $('#fcReset').addEventListener('click', () => App.confirm({ message: 'Đặt lại toàn bộ trạng thái “đã nhớ” của bạn?', okLabel: 'Đặt lại' }).then(ok => { if (ok) { setKnown([]); drawCard(); } }));
  function loadCards() {
    App.load($('#fcRoot'), () => API.list('flashcards'), rows => { allCards = rows; buildDeck(false); }, { layout: 'rows', count: 1, empty: { icon: '🃏', title: 'Chưa có thẻ ôn tập', text: 'Giáo viên chưa thêm flashcard.' } });
  }

  // ================= TÙY CHỌN AI-1: HÁT THỬ =================
  const targetSel = $('#targetSel'); let listener = null;
  for (let m = 48; m <= 72; m++) { const n = MelodAudio.fromMidi(m); if (!n.includes('#')) targetSel.innerHTML += `<option value="${n}" ${n === 'C4' ? 'selected' : ''}>${MelodAudio.label(n)} (${n})</option>`; }
  const pMsg = (h, t) => { const m = $('#pMsg'); m.className = 'alert alert-' + (t || 'info'); m.innerHTML = h; };
  $('#tPlay').addEventListener('click', () => { try { MelodAudio.playNote(targetSel.value, 1.6); } catch (e) { pMsg(App.esc(e.message), 'error'); } });
  function stopSing() { if (listener) listener.stop(); listener = null; $('#tStart').disabled = false; $('#tStop').disabled = true; $('#needle').style.left = '50%'; }
  $('#tStop').addEventListener('click', () => { stopSing(); pMsg('Đã dừng nghe micro.'); });
  $('#tStart').addEventListener('click', startSing);
  function startSing() {
    stopSing(); $('#tStart').disabled = true; $('#tStop').disabled = false; pMsg('🎤 Đang chờ micro… hãy cho phép trình duyệt dùng micro.');
    let last = 0; const targetF = () => MelodAudio.freq(targetSel.value);
    listener = MelodAudio.listenPitch(f => {
      const now = performance.now(); if (now - last < 80) return; last = now;
      if (f < 0) { $('#pNote').textContent = '—'; $('#pInfo').textContent = 'Chưa nghe thấy giọng hát (hãy hát to và rõ hơn)'; return; }
      const r = MelodAudio.freqToNote(f), diff = 1200 * Math.log2(f / targetF()), clamp = Math.max(-100, Math.min(100, diff));
      $('#pNote').textContent = MelodAudio.label(r.note); $('#pInfo').textContent = `${f.toFixed(1)} Hz · ${r.note} (${r.cents >= 0 ? '+' : ''}${r.cents} cent so với nốt gần nhất)`;
      $('#needle').style.left = (50 + clamp / 2) + '%';
      if (Math.abs(diff) <= 25) pMsg(`✔ Rất chuẩn! Bạn đang hát đúng nốt ${MelodAudio.label(targetSel.value)} (lệch ${Math.round(diff)} cent).`, 'success');
      else if (Math.abs(diff) > 600) pMsg(`Bạn đang hát khác nốt mục tiêu khá xa (nốt gần nhất: ${MelodAudio.label(r.note)}). Hãy nghe lại nốt chuẩn.`, 'warn');
      else pMsg(`${diff > 0 ? '⬆ Cao hơn' : '⬇ Thấp hơn'} nốt chuẩn ${Math.abs(Math.round(diff))} cent – ${diff > 0 ? 'hãy hạ giọng xuống một chút.' : 'hãy nâng giọng lên một chút.'}`, 'warn');
    }, err => {
      stopSing();
      pMsg(`Không dùng được micro: ${App.esc(err.message)}<br><div class="row mt"><button class="btn btn-sm" type="button" id="sRetry">↻ Thử lại</button><button class="btn btn-sm" type="button" id="sManual">Dùng thủ công: nghe nốt chuẩn và tự hát theo</button></div>`, 'error');
      $('#sRetry').addEventListener('click', startSing); $('#sManual').addEventListener('click', () => { $('#tPlay').click(); pMsg('Chế độ thủ công: nghe nốt chuẩn, hát theo và tự cảm nhận độ cao.'); });
    });
  }

  // ================= TABS =================
  const tabs = App.tabs($('[role=tablist]').parentNode, {
    initial: ['free', 'sample', 'cards', 'sing'].includes(App.qs('tab')) ? App.qs('tab') : (App.qs('sheet') ? 'sample' : 'free'),
    onChange: name => {
      mode = name; stopPlayer(); if (name !== 'sample') { practicing = false; kb.set('hints', []); } if (name !== 'sing') stopSing();
      if (name === 'sample') { if (seq.length) drawSheet(); else Staff.draw(staff, [], { emptyText: 'Đang chờ bản nhạc…' }); }
      else if (name === 'free') drawFree();
      else if (name === 'cards') { if (deck.length) drawCard(); }
    }
  });
  drawFree(); loadMine(); loadSheets(); loadCards();
  window.addEventListener('pagehide', () => { stopPlayer(); stopSing(); });
});

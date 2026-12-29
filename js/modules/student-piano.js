/* =====================================================
   student-note-piano.html
   Cách 1: bàn phím canvas + khuông hiện nốt  |  Cách 3: bài mẫu từng bước (phát / bước / tập theo)
   Cách 4: flashcard nhạc lý                  |  Tùy chọn AI-1: nhận diện cao độ khi hát (theo quy tắc)
   ===================================================== */
App.ready(user => {
  const $ = App.$, staff = $('#staff');
  let mode = 'free', history = [], sheets = [], sheet = null, seq = [], stepIdx = -1, player = null;
  let practicing = false, pIdx = 0, pMiss = 0, pTotal = 0;
  const scoreKey = () => 'melodedu_key_scores_' + user.id;
  const getScores = () => { try { return JSON.parse(localStorage.getItem(scoreKey()) || '{}'); } catch (e) { return {}; } };
  function showScore() {
    const scores = getScores(), s = scores[sheet && sheet.id] || {};
    $('#sScore').innerHTML = `<span>Tiến độ: <strong>${pIdx}/${seq.length}</strong> nốt</span><span>Sai: <strong>${pMiss}</strong></span><span>Chính xác: <strong>${pTotal ? Math.round((pIdx / pTotal) * 100) : 0}%</strong></span>${s.best !== undefined ? `<span>Kỷ lục: <strong>${s.best}%</strong></span>` : ''}`;
  }
  function saveScore(score) {
    const scores = getScores(), old = scores[sheet.id] || {};
    scores[sheet.id] = { best: Math.max(old.best || 0, score), last: score, at: new Date().toISOString() };
    try { localStorage.setItem(scoreKey(), JSON.stringify(scores)); } catch (e) { }
  }

  // ================= CÁCH 1: BÀN PHÍM + KHUÔNG =================
  const timbre = $('#timbre'); timbre.value = Settings.get().timbre === 'organ' ? 'organ' : 'piano';
  timbre.addEventListener('change', () => Settings.set({ timbre: timbre.value }));

  function readout(note) {
    $('#noteBig').textContent = MelodAudio.label(note);
    $('#noteSub').textContent = `${note} · ${MelodAudio.freq(note).toFixed(1)} Hz · MIDI ${MelodAudio.toMidi(note)}`;
  }
  function drawFree() { Staff.draw(staff, history, { highlight: history.length - 1, emptyText: 'Nhấn phím đàn để xem nốt.' }); }

  const kb = new PianoKeyboard($('#piano'), {
    start: 'C3', whites: 36,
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

  $('#addMelodyBtn').addEventListener('click', () => {
    App.formModal({
      title: 'Thêm giai điệu yêu thích',
      intro: 'Nhập các nốt cách nhau bằng dấu cách. Có thể thêm trường độ, ví dụ: <code>C4:1 D4:1 E4:2 F4:1</code>. Giai điệu được lưu ngay và không cần duyệt.',
      fields: [
        { name: 'title', label: 'Tên giai điệu', required: true, maxLength: 60, placeholder: 'Ví dụ: Giai điệu của tôi', full: true },
        { name: 'notes', label: 'Các nốt', required: true, minLength: 3, maxLength: 1000, placeholder: 'C4 D4 E4 G4 E4 C4', full: true, help: 'Nốt hợp lệ: C4, D#4, Bb3… Dùng :2 cho nốt dài 2 phách.' },
        { name: 'bpm', label: 'Tốc độ (BPM)', type: 'number', min: 40, max: 200, default: 90, required: true }
      ],
      onSubmit: v => API.create('sheetNotes', {
        title: v.title, bpm: v.bpm, timeSignature: '4/4', ownerId: user.id,
        notes: MelodAudio.parseNotes(v.notes)
      })
    }).then(r => {
      if (r) { App.toast('Đã thêm giai điệu. Bạn có thể chơi ngay trong tab Bài nhạc mẫu.', 'success'); loadMine(); loadSheets().then(() => pickSheet(r.id)); tabs.select('sample'); }
    });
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
  const setMsg = (html, type) => { msg.className = 'alert alert-' + (type || 'info'); msg.innerHTML = html; };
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
    $('#tempo').value = s.bpm; $('#tempoVal').textContent = s.bpm; setProgress(0); showScore();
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

  // ---- Tập chơi theo (kiểm tra cao độ bấm đúng/sai) ----
  $('#sPractice').addEventListener('click', startPractice);
  function startPractice() {
    if (!seq.length) return; stopPlayer(); practicing = true; pIdx = 0; pMiss = 0; pTotal = 0; setProgress(0); showScore();
    drawSheet({ highlight: 0 }); kb.set('hints', [seq[0].n]);
    setMsg(`🎯 Bấm phím <strong>${MelodAudio.label(seq[0].n)}</strong> (đang tô vàng trên bàn phím).`);
  }
  function practiceHit(note) {
    const want = seq[pIdx].n; pTotal++;
    if (note === want) {
      kb.flash([note], 'good', 300); pIdx++; setProgress(pIdx);
      if (pIdx >= seq.length) {
        practicing = false; kb.set('hints', []); drawSheet({ played: seq.map((_, i) => i) });
        const acc = Math.round((seq.length / pTotal) * 100); saveScore(acc); showScore(); App.logPractice('practice', seq.length);
        return setMsg(`🎉 Hoàn thành! Điểm luyện phím: <strong>${acc}/100</strong>. Bạn bấm đúng ${seq.length}/${pTotal} lần (sai ${pMiss} lần).`, 'success');
      }
      showScore();
      kb.set('hints', [seq[pIdx].n]); drawSheet({ highlight: pIdx, played: seq.map((_, i) => i).filter(i => i < pIdx) });
      setMsg(`✔ Đúng rồi! Nốt tiếp theo: <strong>${MelodAudio.label(seq[pIdx].n)}</strong> (${pIdx + 1}/${seq.length}).`, 'success');
    } else {
      pMiss++; showScore(); kb.flash([note], 'bad', 350);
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
  const targetSel = $('#targetSel'), pitchCanvas = $('#pitchChart');
  const pitchChart = new PitchChart(pitchCanvas);
  pitchCanvas._pitchChart = pitchChart;
  let listener = null;
  for (let m = 48; m <= 72; m++) { const n = MelodAudio.fromMidi(m); if (!n.includes('#')) targetSel.innerHTML += `<option value="${n}" ${n === 'C4' ? 'selected' : ''}>${MelodAudio.label(n)} (${n})</option>`; }
  const pMsg = (h, t) => { const m = $('#pMsg'); m.className = 'alert alert-' + (t || 'info'); m.innerHTML = h; };
  function showPitchSummary(summary, final) {
    $('#pNote').textContent = summary.count ? summary.accuracy + '/100' : '—';
    $('#pInfo').textContent = summary.count ? `Sai số trung bình ${summary.avgAbs} cent · ${summary.count} mẫu giọng` : 'Chưa nghe thấy gì';
    $('#pResult').textContent = summary.count ? `Cao hơn nốt chuẩn: ${summary.high} mẫu · Thấp hơn: ${summary.low} mẫu · Nốt gần nhất: ${MelodAudio.label(summary.nearest)}` : '';
    if (final) pMsg(App.esc(summary.advice), summary.accuracy >= 80 ? 'success' : 'warn');
  }
  $('#tPlay').addEventListener('click', () => { try { MelodAudio.playNote(targetSel.value, 1.6); } catch (e) { pMsg(App.esc(e.message), 'error'); } });
  targetSel.addEventListener('change', () => {
    if (listener) { pitchChart.start(MelodAudio.freq(targetSel.value)); showPitchSummary({ count: 0 }, false); pMsg('Đã đổi nốt mục tiêu. Hãy hát lại từ đầu.'); }
  });
  function stopSing(showResult) {
    if (listener) listener.stop();
    listener = null; $('#tStart').disabled = false; $('#tStop').disabled = true;
    if (showResult) showPitchSummary(pitchChart.summary(), true);
  }
  $('#tStop').addEventListener('click', () => stopSing(true));
  $('#tStart').addEventListener('click', startSing);
  function startSing() {
    stopSing(false); pitchChart.start(MelodAudio.freq(targetSel.value));
    $('#pNote').textContent = '—'; $('#pInfo').textContent = 'Chưa nghe thấy gì'; $('#pResult').textContent = '';
    $('#tStart').disabled = true; $('#tStop').disabled = false; pMsg('🎤 Đang chờ micro… hãy cho phép trình duyệt dùng micro.');
    let last = 0; const targetF = () => MelodAudio.freq(targetSel.value);
    listener = MelodAudio.listenPitch(f => {
      const now = performance.now(); if (now - last < 80) return; last = now;
      pitchChart.add(f, targetF());
      if (f < 0) { $('#pNote').textContent = '—'; $('#pInfo').textContent = 'Chưa nghe thấy giọng hát (hãy hát to và rõ hơn)'; return; }
      const summary = pitchChart.summary();
      $('#pNote').textContent = summary.accuracy + '/100';
      $('#pInfo').textContent = `Sai số trung bình ${summary.avgAbs} cent · ${summary.count} mẫu giọng`;
      if (Math.abs(summary.avgCents) <= 25) pMsg('✔ Cao độ đang chuẩn. Giữ giọng ổn định thêm vài giây.', 'success');
      else pMsg(`${summary.avgCents > 0 ? '⬆ Giọng đang cao hơn' : '⬇ Giọng đang thấp hơn'} nốt chuẩn. ${summary.avgCents > 0 ? 'Hãy hạ giọng nhẹ.' : 'Hãy nâng giọng nhẹ.'}`, 'warn');
    }, err => {
      stopSing(false);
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
  drawFree(); loadMine(); loadSheets().then(() => { if (App.qs('practice') === '1' && seq.length) startPractice(); }); loadCards();
  window.addEventListener('pagehide', () => { stopPlayer(); stopSing(); });
});

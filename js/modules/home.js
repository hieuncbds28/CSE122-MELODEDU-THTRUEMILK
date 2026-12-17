/* index.html – Bàn phím thử nhanh + khuông nhạc hiện nốt vừa bấm */
App.ready(() => {
  const staff = App.$('#homeStaff'), history = [];
  const showStaff = () => Staff.draw(staff, history, { highlight: history.length - 1, emptyText: 'Bấm một phím đàn để thấy nốt hiện ở đây.' });

  const kb = new PianoKeyboard(App.$('#homePiano'), {
    start: 'C4', whites: 8,
    onDown(note) {
      try { MelodAudio.playNote(note, 0.9); } catch (e) { App.toast(e.message, 'error'); }
      history.push(note); if (history.length > 8) history.shift();
      App.$('#homeNote').textContent = MelodAudio.label(note);
      App.$('#homeFreq').textContent = `${note} · ${MelodAudio.freq(note).toFixed(1)} Hz`;
      showStaff();
    }
  });
  kb.bindComputerKeys();
  showStaff();
});

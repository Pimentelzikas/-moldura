import { Stage } from './stage.js';
const s = new Stage(document.getElementById('stage'));
wall.on('wall', (v) => s.set(v));
wall.on('pause', (p) => s.pause(p));
wall.on('stats', (d) => s.stats(d));

// Visualizador de som: ouve o que o PC está tocando. O app chama isto quando há o widget na tela.
let audio = null, starting = false;
window.molduraAudio = async (on) => {
  if (!on) {
    if (audio) { audio.stream.getTracks().forEach((t) => t.stop()); audio.ctx.close(); audio = null; s.analyser = null; s.buf = null; }
    return;
  }
  if (audio || starting) return;
  starting = true;
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    stream.getVideoTracks().forEach((t) => { t.stop(); stream.removeTrack(t); }); // só interessa o som
    if (!stream.getAudioTracks().length) return;
    const ctx = new AudioContext(), analyser = ctx.createAnalyser();
    analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.75;
    ctx.createMediaStreamSource(stream).connect(analyser);
    audio = { stream, ctx }; s.analyser = analyser;
  } catch (e) { console.error('som: ' + e.message); }
  finally { starting = false; }
};

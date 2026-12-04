/* V0.32 揭曉音效：全部為瀏覽器即時合成的原創聲音（無外部音檔、無授權問題）。
 * 整段配樂依動畫時間軸以 OfflineAudioContext 一次算好；預覽播放與日後 MP4 輸出共用同一份音軌，保證聲畫同步。 */
(function () {
  const SR = 48000;
  // 五聲音階，六格依序升高：E5 G5 A5 C6 D6 E6
  const REVEAL_NOTES = [659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  function prng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function noiseBuffer(ac, seconds, seed) {
    const b = ac.createBuffer(1, Math.ceil(seconds * ac.sampleRate), ac.sampleRate), d = b.getChannelData(0), r = prng(seed);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return b;
  }
  function impulse(ac, seconds, seed) { // 柔和空間殘響（以合成的衰減雜訊作為脈衝響應）
    const len = Math.ceil(seconds * ac.sampleRate), b = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), r = prng(seed + ch * 97);
      for (let i = 0; i < len; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    return b;
  }
  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  // —— 音色 ——
  function chime(ac, out, t, f, level, bright) { // 音樂盒／鐘琴
    const partials = [[1, 1, 2.4], [2, .3 * bright, 1.5], [3, .1 * bright, 1.0], [4.16, .05 * bright, .7]];
    for (const [p, a, d] of partials) for (const det of [1, 1.0035]) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * p * det;
      env(g, t, level * a * (det === 1 ? 1 : .35), .006, d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .1);
    }
  }
  function whoosh(ac, out, t, level, noise) { // 卡片浮起的輕柔氣流
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise;
    bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.setValueAtTime(420, t); bp.frequency.exponentialRampToValueAtTime(2100, t + .5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + .28); g.gain.exponentialRampToValueAtTime(0.0001, t + .62);
    s.connect(bp).connect(g).connect(out); s.start(t, 0, .7);
  }
  function chord(ac, out, t, level) { // 問答揭曉：溫暖分解和弦 C E G D
    [523.25, 659.25, 783.99, 1174.66].forEach((f, i) => chime(ac, out, t + i * .07, f, level * (1 - i * .12), .6));
  }
  function pad(ac, out, t, level) { // 片尾：緩慢浮現的和聲
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600; lp.connect(out);
    for (const f of [261.63, 392.0, 523.25, 659.25]) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 1.4);
      g.gain.setValueAtTime(level, t + 3.0); g.gain.exponentialRampToValueAtTime(0.0001, t + 5.2);
      o.connect(g).connect(lp); o.start(t); o.stop(t + 5.3);
    }
  }
  function thud(ac, out, t, level, noise) { // 蓋郵戳：輕「咚」
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(58, t + .12);
    env(g, t, level, .004, .26); o.connect(g).connect(out); o.start(t); o.stop(t + .35);
    const s = ac.createBufferSource(), lp = ac.createBiquadFilter(), gn = ac.createGain(); s.buffer = noise;
    lp.type = 'lowpass'; lp.frequency.value = 900; env(gn, t, level * .45, .002, .07); s.connect(lp).connect(gn).connect(out); s.start(t, .3, .12);
  }

  // —— 揭曉音色選項（V0.33 試聽用；使用者選定後只保留一種為預設） ——
  const REVEAL_STYLES = {
    chime(ac, out, t, i, bright) { chime(ac, out, t, REVEAL_NOTES[i], .16, bright); },
    epiano(ac, out, t, i) { // B 柔和電鋼琴：低八度、柔和起音、偶次泛音少
      const f = REVEAL_NOTES[i] / 2, lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.connect(out);
      for (const [p, a, d] of [[1, 1, 1.9], [2, .18, 1.1], [3, .05, .6]]) for (const det of [.998, 1.002]) {
        const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * p * det;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.12 * a, t + .02); g.gain.exponentialRampToValueAtTime(0.0001, t + .02 + d);
        o.connect(g).connect(lp); o.start(t); o.stop(t + d + .1); }
    },
    pop(ac, out, t, i) { // C 輕啵：短促音高下滑
      const f = 520 + i * 70, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + .06);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.58, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + .22);
      o.connect(g).connect(out); o.start(t); o.stop(t + .3);
    },
    paper(ac, out, t, i, bright, noise) { // D 紙張翻動：三段帶通雜訊，無音高
      [[0, .09, 2600], [.07, .12, 3400], [.17, .2, 2200]].forEach(([dt, len, fc], k) => {
        const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise;
        bp.type = 'bandpass'; bp.Q.value = .8; bp.frequency.value = fc;
        g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(1.3 - k * .2, t + dt + .015); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + len);
        s.connect(bp).connect(g).connect(out); s.start(t + dt, .1 + k * .2 + i * .05, len + .05); });
    },
    shimmer(ac, out, t, i) { // E 星光閃爍：柔和起音的高音群，輕微上滑
      const base = revealNote(i);
      [1, 1.5, 2, 2.5198, 3].forEach((m, k) => { const o = ac.createOscillator(), g = ac.createGain(), st = t + k * .045; o.type = 'sine';
        o.frequency.setValueAtTime(base * m * .985, st); o.frequency.linearRampToValueAtTime(base * m, st + .25);
        g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(.145, st + .18); g.gain.exponentialRampToValueAtTime(0.0001, st + 1.1);
        o.connect(g).connect(out); o.start(st); o.stop(st + 1.2); });
    },
    shimmerSwell(ac, out, t, i, bright, noise) { // E＋F 疊加：和聲墊底、星光在上（各自略降避免太滿）
      const g = ac.createGain(); g.gain.value = .75; g.connect(out);
      REVEAL_STYLES.swell(ac, g, t, i); REVEAL_STYLES.shimmer(ac, g, t + .03, i);
    },
    // —— V0.35 相簿：真實翻書頁錄音（Freesound #554836「Book - Turning Pages」by The_Runner_01，CC0） ——
    pageTurn(ac, out, t) {
      const smp = SAMPLES[pageTurnClip]; if (!smp) return;
      const b = ac.createBuffer(1, smp.data.length, smp.rate); b.copyToChannel(smp.data, 0);
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .85;
      // V0.38：翻動段開始（0.03 秒）對準翻卡開始，結束時間自然與翻卡結束重合
      s.connect(g).connect(out); s.start(Math.max(0, t - PAGE_TURN_MOTION_START));
    },
    // —— V0.34 相簿輕柔候選（固定音高） ——
    harp(ac, out, t, i) { // 豎琴撥弦：Karplus-Strong 合成的撥弦聲
      const f = revealNote(i) / 2, sr = ac.sampleRate, N = Math.round(sr / f), len = Math.ceil(sr * 2.2), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0), r = prng(31); // 固定種子：每格音色完全相同
      const line = new Float32Array(N); for (let k = 0; k < N; k++) line[k] = (r() * 2 - 1) * .5;
      for (let k = 0, p = 0; k < len; k++) { const nx = (p + 1) % N, v = (line[p] + line[nx]) * .5 * .9965; d[k] = line[p]; line[p] = v; p = nx; }
      const s = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; lp.type = 'lowpass'; lp.frequency.value = 2400;
      g.gain.value = 1.9; s.connect(lp).connect(g).connect(out); s.start(t);
    },
    kalimba(ac, out, t, i) { // 拇指琴：圓潤短音，帶一點木質輕觸
      const f = revealNote(i) / 2;
      for (const [m, a, dcy] of [[1, 1, 1.3], [5.4, .08, .25], [2, .06, .5]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * m;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.39 * a, t + .006); g.gain.exponentialRampToValueAtTime(0.0001, t + dcy);
        o.connect(g).connect(out); o.start(t); o.stop(t + dcy + .05); }
    },
    marimba(ac, out, t, i) { // 木琴：溫暖木質、短殘響
      const f = revealNote(i) / 4, lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000; lp.connect(out);
      for (const [m, a, dcy] of [[1, 1, .9], [3.93, .25, .18], [9.2, .04, .06]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * m;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.42 * a, t + .004); g.gain.exponentialRampToValueAtTime(0.0001, t + dcy);
        o.connect(g).connect(lp); o.start(t); o.stop(t + dcy + .05); }
    },
    flute(ac, out, t, i, bright, noise) { // 柔和吹管：緩起、帶氣音
      const f = revealNote(i) / 2, o = ac.createOscillator(), g = ac.createGain(), vib = ac.createOscillator(), vg = ac.createGain();
      o.type = 'sine'; o.frequency.value = f; vib.frequency.value = 5; vg.gain.value = f * .004; vib.connect(vg).connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .16); g.gain.setValueAtTime(.2, t + .45); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o.connect(g).connect(out); o.start(t); vib.start(t); o.stop(t + 1.25); vib.stop(t + 1.25);
      const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), gn = ac.createGain(); s.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 2;
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(.06, t + .12); gn.gain.exponentialRampToValueAtTime(0.0001, t + .7);
      s.connect(bp).connect(gn).connect(out); s.start(t, .2, .8);
    },
    softSwell(ac, out, t, i) { // 溫柔和聲・輕版：低一個八度、更慢、更暗
      const root = revealNote(i) / 4, lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.connect(out);
      [1, 1.4983, 2, 2.5198].forEach((m, k) => { const o = ac.createOscillator(), g = ac.createGain(), st = t + k * .017; o.type = 'sine'; o.frequency.value = root * m; // 錯開起音，避免同相疊加的尖峰
        g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(.2, st + .45); g.gain.exponentialRampToValueAtTime(0.0001, st + 2.0);
        o.connect(g).connect(lp); o.start(st); o.stop(st + 2.1); });
    },
    swell(ac, out, t, i) { // F 溫柔和聲：三和弦緩起緩收
      const root = revealNote(i) / 2, lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.connect(out);
      for (const m of [1, 1.2599, 1.4983]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = root * m;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.26, t + .3); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
        o.connect(g).connect(lp); o.start(t); o.stop(t + 1.7); }
    },
  };
  // V0.34: 頒獎典禮確定 E＋F；相簿候選試聽中（setRevealStyle 只影響相簿）
  const REVEAL_BY_THEME = { awards: 'shimmerSwell', album: 'pageTurn' };
  // 錄音樣本：先 fetch 解碼後保存原始資料，每次離線渲染再建立 AudioBuffer
  // 使用者選定原錄音 0:47 的翻頁（47.15–48.05 秒）：翻動段在檔案內 0.02–0.68 秒，長 0.66 秒，與翻卡 0.65 秒一致
  const SAMPLES = {}, PAGE_TURN_HIT = { D: .03 }, PAGE_TURN_MOTION_START = .03;
  let pageTurnClip = 'D';
  async function loadSample(key, url) {
    if (SAMPLES[key]) return SAMPLES[key];
    const res = await fetch(url); if (!res.ok) throw new Error('sample ' + url);
    const tmp = new OfflineAudioContext(1, 1, SR), buf = await tmp.decodeAudioData(await res.arrayBuffer());
    return (SAMPLES[key] = { data: buf.getChannelData(0).slice(), rate: buf.sampleRate });
  }
  let revealStyle = null;
  // V0.33: 使用者要求六格從頭到尾同一個音高；統一用 C（與問答和弦、片尾和聲同調）
  const REVEAL_FIXED_NOTE = 1046.5; let revealFixedPitch = true;
  function revealNote(i) { return revealFixedPitch ? REVEAL_FIXED_NOTE : REVEAL_NOTES[i]; }

  // —— V0.39 音效調音：各主題、各音效的增益（dB），可在預覽視窗調整並保存在瀏覽器 ——
  const MIX_KINDS = {
    awards: [['lift', '卡片浮起（氣流）'], ['reveal', '揭曉（星光＋和聲）'], ['empty', '空白格'], ['question', '問答揭曉（和弦）'], ['ending', '片尾和聲']],
    album: [['lift', '卡片浮起（氣流）'], ['reveal', '揭曉（翻頁聲）'], ['empty', '空白格'], ['question', '問答揭曉（和弦）'], ['ending', '片尾和聲'], ['stamp', '蓋郵戳']],
  };
  // 使用者 2026-12-04 定案的基準（V0.41）：頒獎典禮 氣流 −3、揭曉 −9、問答 −9；相簿 氣流 −8、翻頁 −12、片尾 −5。滑桿 0 dB＝這組基準。
  const MIX_BASE = { awards: { lift: -3, reveal: -9, question: -9 }, album: { lift: -8, reveal: -12, ending: -5 } };
  const MIX_KEY = 'recap-sound-mix-v2'; // v2：基準改變，舊的個人調整不沿用
  let MIX = { awards: {}, album: {} }, lastNormalize = 1;
  try { const saved = JSON.parse(localStorage.getItem(MIX_KEY) || 'null'); if (saved && saved.awards && saved.album) MIX = saved; } catch (e) {}
  function mixDb(theme, kind) { const v = (MIX[theme] || {})[kind]; return typeof v === 'number' ? v : 0; }
  function mixGainDb(theme, kind) { return mixDb(theme, kind) + ((MIX_BASE[theme] || {})[kind] || 0); }
  function setMix(theme, kind, db) { (MIX[theme] = MIX[theme] || {})[kind] = Math.max(-40, Math.min(12, +db)); try { localStorage.setItem(MIX_KEY, JSON.stringify(MIX)); } catch (e) {} }
  function resetMix(theme) { MIX[theme] = {}; try { localStorage.setItem(MIX_KEY, JSON.stringify(MIX)); } catch (e) {} }
  function exportMix() { const o = {}; for (const t of Object.keys(MIX_KINDS)) { o[t] = {}; for (const [k] of MIX_KINDS[t]) o[t][k] = mixDb(t, k); } return o; }

  // 依動畫物件產生音效提示點（秒）
  function cues(a, T, theme, stamp) {
    const list = [];
    for (const c of a.cards) {
      if (c.empty) { list.push({ t: c.start, kind: 'empty', i: c.i }); continue; }
      list.push({ t: c.start, kind: 'lift', i: c.i });
      list.push({ t: c.start + T.zoom + T.pause, kind: 'reveal', i: c.i });
    }
    list.push({ t: a.questionStart, kind: 'question' });
    list.push({ t: a.endingStart, kind: 'ending' });
    if (theme === 'album' && stamp) list.push({ t: a.endingStart + T.endingFade + stamp.delay + stamp.press * .8, kind: 'stamp' });
    return list;
  }

  async function renderSoundtrack(a, T, theme, stamp) {
    const list = cues(a, T, theme, stamp);
    const buf = await renderList(list, a.duration + .2, theme, null);
    return { buffer: buf, cues: list };
  }
  // v1.4：只渲染一個音效，給調音滑桿即時試聽。音量鏈與整段音軌相同，並沿用整段最近一次的防破音倍率，聽到的大小跟成品一致。
  const SAMPLE_LEN = { lift: 1.4, reveal: 2.6, empty: 1.6, question: 3.2, ending: 4.2, stamp: 1.4 };
  async function renderSample(theme, kind) {
    return renderList([{ t: .04, kind, i: 0 }], SAMPLE_LEN[kind] || 2.5, theme, lastNormalize);
  }
  // list: 提示點；fixedK: 指定的防破音倍率（null＝依本次峰值計算並記錄）
  async function renderList(list, seconds, theme, fixedK) {
    const ac = new OfflineAudioContext(2, Math.ceil(seconds * SR), SR);
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .2;
    const master = ac.createGain(); master.gain.value = 1.35;
    comp.connect(master).connect(ac.destination);
    const dry = ac.createGain(), wet = ac.createGain(), verb = ac.createConvolver(); dry.gain.value = 1; wet.gain.value = theme === 'album' ? .26 : .22;
    verb.buffer = impulse(ac, 2.4, 7); dry.connect(comp); wet.connect(verb).connect(comp);
    const bus = ac.createGain(); bus.connect(dry); bus.connect(wet);
    // 相簿較柔：高頻收一點；頒獎典禮保留亮度
    const tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = theme === 'album' ? 4200 : 9000; tone.connect(bus);
    const noise = noiseBuffer(ac, 1.2, 11), bright = theme === 'album' ? .7 : 1;
    const style = (theme === 'album' && revealStyle) || REVEAL_BY_THEME[theme];
    if (style === 'pageTurn') { try { await loadSample(pageTurnClip, 'assets/sfx/page-turn.wav'); } catch (e) { console.error(e); } }
    const kindOut = {}; // 每種音效一個增益節點，套用調音值
    const via = (kind, target) => { const key = kind + (target === dry ? ':dry' : target === bus ? ':bus' : ':tone');
      if (!kindOut[key]) { const g = ac.createGain(); g.gain.value = Math.pow(10, mixGainDb(theme, kind) / 20); g.connect(target); kindOut[key] = g; } return kindOut[key]; };
    for (const c of list) {
      if (c.kind === 'lift') whoosh(ac, via('lift', tone), c.t, .6, noise);
      else if (c.kind === 'reveal') REVEAL_STYLES[style](ac, via('reveal', style === 'pageTurn' ? dry : tone), c.t, c.i, bright, noise); // 翻頁：只要原聲，不加殘響
      else if (c.kind === 'empty') chime(ac, via('empty', tone), c.t, 440, .07, .4);
      else if (c.kind === 'question') chord(ac, via('question', tone), c.t, .13);
      else if (c.kind === 'ending') pad(ac, via('ending', tone), c.t, .05);
      else if (c.kind === 'stamp') thud(ac, via('stamp', bus), c.t, .5, noise);
    }
    const buf = await ac.startRendering();
    // 防破音：整段峰值超過 0.89（約 −1 dBFS）時等比例降低（瀏覽器壓縮器帶自動補償增益，不能當限制器用）
    let peak = 0; for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; } }
    const k = fixedK != null ? fixedK : (peak > .89 ? .89 / peak : 1);
    if (fixedK == null) lastNormalize = k;
    if (k < 1) { for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= k; } }
    return buf;
  }

  // —— 即時播放（預覽） ——
  let live = null; // AudioContext（需在使用者點擊時建立／喚醒）
  function context() { if (!live) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; live = new C(); } return live; }
  function unlock() { const ac = context(); if (ac && ac.state === 'suspended') ac.resume(); return ac; }
  let src = null, masterGain = null, masterVol = .8;
  try { const v = parseFloat(localStorage.getItem('recap-sound-volume')); if (v >= 0 && v <= 1) masterVol = v; } catch (e) {}
  function setVolume(v) { masterVol = Math.max(0, Math.min(1, v)); if (masterGain) masterGain.gain.setTargetAtTime(masterVol, masterGain.context.currentTime, .02); try { localStorage.setItem('recap-sound-volume', String(masterVol)); } catch (e) {} }
  function play(buffer, offset) {
    stop(); const ac = context(); if (!ac || !buffer) return null;
    if (!masterGain) { masterGain = ac.createGain(); masterGain.connect(ac.destination); } masterGain.gain.value = masterVol;
    src = ac.createBufferSource(); src.buffer = buffer; src.connect(masterGain);
    const at = ac.currentTime + .02; src.start(at, Math.max(0, offset)); return { ac, at, offset };
  }
  function stop() { if (src) { try { src.stop(); } catch (e) {} src.disconnect(); src = null; } }
  let sampleSrc = null;
  function playSample(buffer) {
    const ac = context(); if (!ac || !buffer) return;
    if (!masterGain) { masterGain = ac.createGain(); masterGain.gain.value = masterVol; masterGain.connect(ac.destination); }
    if (sampleSrc) { try { sampleSrc.stop(); } catch (e) {} sampleSrc.disconnect(); }
    sampleSrc = ac.createBufferSource(); sampleSrc.buffer = buffer; sampleSrc.connect(masterGain); sampleSrc.start(ac.currentTime + .01);
  }

  function setRevealStyle(k, fixedPitch = true, clip) { if (REVEAL_STYLES[k]) revealStyle = k; revealFixedPitch = fixedPitch; if (clip && PAGE_TURN_HIT[clip]) pageTurnClip = clip; return revealStyle; }
  window.RecapSound = { renderSoundtrack, cues, unlock, play, stop, context, setRevealStyle, styles: Object.keys(REVEAL_STYLES),
    MIX_KINDS, mixDb, setMix, resetMix, exportMix, setVolume, renderSample, playSample, volume: () => masterVol, lastNormalize: () => lastNormalize };
})();

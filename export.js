/* V0.43 MP4 下載：在瀏覽器內逐格編碼（WebCodecs H.264＋AAC），以 mp4-muxer（MIT）封裝成真正的 MP4。
 * 畫面來自與預覽相同的 renderAnimation()，聲音來自與預覽相同的音軌，逐格對時，不受裝置速度影響。 */
(function () {
  const FPS = 30;
  const VIDEO_CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.640032', 'avc1.42e032'];
  async function pickVideo(w, h, bitrate) {
    if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
    for (const codec of VIDEO_CODECS) for (const accel of ['prefer-hardware', 'prefer-software']) {
      const cfg = { codec, width: w, height: h, bitrate, framerate: FPS, hardwareAcceleration: accel, avc: { format: 'avc' } };
      try { const r = await VideoEncoder.isConfigSupported(cfg); if (r && r.supported) return cfg; } catch (e) {}
    }
    return null;
  }
  async function pickAudio(sampleRate, codec = 'mp4a.40.2') {
    if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null;
    const cfg = { codec, sampleRate, numberOfChannels: 2, bitrate: 160000 };
    try { const r = await AudioEncoder.isConfigSupported(cfg); return r && r.supported ? cfg : null; } catch (e) { return null; }
  }
  // 回報目前瀏覽器能做什麼：{video:boolean, audio:boolean}
  async function support(w, h) { return { video: !!(window.Mp4Muxer && await pickVideo(w, h, 6e6)), audio: !!(await pickAudio(48000)) }; }

  /* opts: {canvas, duration, renderFrame(t), soundtrack(AudioBuffer|null), onProgress(0..1), isCancelled()}
   * 回傳 {blob, hasAudio, frames, videoCodec} ；不支援時丟出 code='unsupported' 的錯誤 */
  async function encode(opts) {
    const { canvas, duration, renderFrame } = opts, w = canvas.width, h = canvas.height;
    const vcfg = window.Mp4Muxer && await pickVideo(w, h, h > 1500 ? 8e6 : 6e6);
    if (!vcfg) { const e = new Error('此瀏覽器不支援 MP4 編碼'); e.code = 'unsupported'; throw e; }
    const buf = opts.soundtrack || null, acfg = buf ? await pickAudio(buf.sampleRate, opts.audioCodec) : null; // audioCodec 僅供自動測試（正式一律 AAC）
    const target = new Mp4Muxer.ArrayBufferTarget();
    const muxer = new Mp4Muxer.Muxer({ target, fastStart: 'in-memory', firstTimestampBehavior: 'offset',
      video: { codec: 'avc', width: w, height: h, frameRate: FPS },
      ...(acfg ? { audio: { codec: acfg.codec === 'opus' ? 'opus' : 'aac', numberOfChannels: 2, sampleRate: acfg.sampleRate } } : {}) });
    let failure = null;
    const venc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => { failure = e; } });
    venc.configure(vcfg);
    let aenc = null;
    if (acfg) {
      aenc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: e => { failure = e; } });
      aenc.configure(acfg);
      const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, sr = buf.sampleRate;
      const total = Math.min(L.length, Math.ceil(duration * sr)), step = 4800;
      for (let i = 0; i < total; i += step) {
        const n = Math.min(step, total - i), data = new Float32Array(n * 2);
        data.set(L.subarray(i, i + n), 0); data.set(R.subarray(i, i + n), n);
        const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / sr * 1e6), data });
        aenc.encode(ad); ad.close();
      }
    }
    const frames = Math.round(duration * FPS);
    for (let i = 0; i < frames; i++) {
      if (failure) throw failure;
      if (opts.isCancelled && opts.isCancelled()) { try { venc.close(); aenc && aenc.close(); } catch (e) {} const e = new Error('cancelled'); e.code = 'cancelled'; throw e; }
      renderFrame(i / FPS);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      venc.encode(frame, { keyFrame: i % (FPS * 2) === 0 }); frame.close();
      while (venc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 4)); // 等編碼器消化，控制記憶體
      if (i % 5 === 0) { opts.onProgress && opts.onProgress(i / frames); await new Promise(r => setTimeout(r, 0)); }
    }
    await venc.flush(); if (aenc) await aenc.flush();
    if (failure) throw failure;
    venc.close(); aenc && aenc.close(); muxer.finalize();
    opts.onProgress && opts.onProgress(1);
    return { blob: new Blob([target.buffer], { type: 'video/mp4' }), hasAudio: !!acfg, frames, videoCodec: vcfg.codec };
  }
  window.RecapExport = { encode, support, FPS };
})();

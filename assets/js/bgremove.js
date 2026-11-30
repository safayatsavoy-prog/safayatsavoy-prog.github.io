/* Removes the background of a photo inside the browser (free, nothing is sent to any company).
   Model: "silueta" (U²-Net, Apache-2.0), kept in this website at assets/models/silueta.onnx.
   Engine: onnxruntime-web, loaded free from jsDelivr. */
(function () {
  'use strict';
  const ORT_VER = '1.20.1';
  const ORT_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@' + ORT_VER + '/dist/';
  const MODEL_URL = 'assets/models/silueta.onnx';
  const SIZE = 320;
  let sessionP = null;

  function loadScript(src) {
    return new Promise((res, rej) => {
      if (window.ort) return res();
      const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('ইঞ্জিন লোড হয়নি (ইন্টারনেট দেখুন)'));
      document.head.appendChild(s);
    });
  }
  async function fetchModel(onProgress) {
    // keep the model on this device after the first download
    let store = null; try { store = await caches.open('sh-model-v1'); const hit = await store.match(MODEL_URL); if (hit) { onProgress && onProgress(1); return new Uint8Array(await hit.arrayBuffer()); } } catch (e) {}
    const r = await fetch(MODEL_URL);
    if (r.ok && store) { try { store.put(MODEL_URL, r.clone()); } catch (e) {} }
    if (!r.ok) throw new Error('মডেল ফাইল পাওয়া যায়নি');
    const total = +r.headers.get('content-length') || 44e6;
    if (!r.body || !r.body.getReader) return new Uint8Array(await r.arrayBuffer());
    const reader = r.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; onProgress && onProgress(Math.min(1, got / total)); }
    const out = new Uint8Array(got); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; });
    return out;
  }
  function getSession(onProgress) {
    if (!sessionP) sessionP = (async () => {
      await loadScript(ORT_BASE + 'ort.min.js');
      const ort = window.ort;
      ort.env.wasm.wasmPaths = ORT_BASE;
      ort.env.wasm.numThreads = 1;
      const model = await fetchModel(onProgress);
      return ort.InferenceSession.create(model, { executionProviders: ['wasm'] });
    })().catch(e => { sessionP = null; throw e; });
    return sessionP;
  }
  function loadImage(src) {
    return new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => rej(new Error('ছবি পড়া যায়নি')); im.src = src; });
  }

  /* source: Blob/File or an image URL that allows reading (CORS). Returns { blob, dataUrl, width, height } of a trimmed PNG. */
  async function removeBackground(source, onProgress) {
    const url = source instanceof Blob ? URL.createObjectURL(source) : source;
    const img = await loadImage(url);
    const W = img.naturalWidth, H = img.naturalHeight;
    const sess = await getSession(p => onProgress && onProgress('model', p));
    onProgress && onProgress('work', 0);

    // 1) model input: 320x320, normalised like U²-Net
    const c = document.createElement('canvas'); c.width = SIZE; c.height = SIZE;
    const cx = c.getContext('2d'); cx.drawImage(img, 0, 0, SIZE, SIZE);
    const px = cx.getImageData(0, 0, SIZE, SIZE).data;
    let mx = 1; for (let i = 0; i < px.length; i += 4) mx = Math.max(mx, px[i], px[i + 1], px[i + 2]);
    const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225], n = SIZE * SIZE;
    const input = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) for (let ch = 0; ch < 3; ch++) input[ch * n + i] = (px[i * 4 + ch] / mx - mean[ch]) / std[ch];
    const ort = window.ort;
    const out = await sess.run({ [sess.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, SIZE, SIZE]) });
    const pred = out[sess.outputNames[0]].data;

    // 2) mask -> 0..255, then scale it to the photo size
    let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { lo = Math.min(lo, pred[i]); hi = Math.max(hi, pred[i]); }
    const mc = document.createElement('canvas'); mc.width = SIZE; mc.height = SIZE;
    const mctx = mc.getContext('2d'), md = mctx.createImageData(SIZE, SIZE);
    for (let i = 0; i < n; i++) { const v = Math.round((pred[i] - lo) / (hi - lo + 1e-8) * 255); md.data[i * 4] = md.data[i * 4 + 1] = md.data[i * 4 + 2] = v; md.data[i * 4 + 3] = 255; }
    mctx.putImageData(md, 0, 0);
    const full = document.createElement('canvas'); full.width = W; full.height = H;
    const fctx = full.getContext('2d'); fctx.imageSmoothingQuality = 'high'; fctx.drawImage(mc, 0, 0, W, H);
    const mask = fctx.getImageData(0, 0, W, H).data;

    // 3) photo + mask as transparency; find the person's box
    fctx.clearRect(0, 0, W, H); fctx.drawImage(img, 0, 0, W, H);
    const id = fctx.getImageData(0, 0, W, H), d = id.data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = (y * W + x) * 4; let a = Math.max(0, Math.min(255, (mask[k] - 40) * 255 / 160)); if (a < 8) a = 0;
      d[k + 3] = a;
      if (a > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) throw new Error('ছবিতে মানুষ খুঁজে পাওয়া যায়নি');
    fctx.putImageData(id, 0, 0);
    const pad = 6; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, sc = Math.min(1, 1400 / ch);
    const oc = document.createElement('canvas'); oc.width = Math.round(cw * sc); oc.height = Math.round(ch * sc);
    const octx = oc.getContext('2d'); octx.imageSmoothingQuality = 'high'; octx.drawImage(full, x0, y0, cw, ch, 0, 0, oc.width, oc.height);
    if (source instanceof Blob) URL.revokeObjectURL(url);
    const blob = await new Promise(r => oc.toBlob(r, 'image/png'));
    onProgress && onProgress('work', 1);
    return { blob, dataUrl: oc.toDataURL('image/png'), width: oc.width, height: oc.height };
  }

  window.BgRemove = { removeBackground };
})();

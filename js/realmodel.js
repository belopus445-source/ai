// Настоящая LLM прямо в браузере: ONNX-рантайм Transformers.js (WebGPU, иначе WASM).
// Веса качаются с HuggingFace CDN один раз и кэшируются браузером. Python не используется.
window.RealModel = (() => {
  const CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3';
  let mod = null, pipe = null, loading = false, ready = false, currentId = null, currentDevice = null;
  let history = [];

  async function detectDevice() {
    try {
      if (navigator.gpu && await navigator.gpu.requestAdapter()) return 'webgpu';
    } catch {}
    return 'wasm';
  }

  async function load(id, dtype, cb) {
    if (loading) throw new Error('уже грузится');
    loading = true; ready = false;
    try {
      if (!mod) {
        cb && cb({ status: 'init', file: 'transformers.js' });
        mod = await import(CDN);
      }
      const device = await detectDevice();
      cb && cb({ status: 'init', device });
      pipe = await mod.pipeline('text-generation', id, {
        dtype: dtype || 'q4',
        device,
        progress_callback: p => cb && cb(p),
      });
      currentId = id; currentDevice = device;
      history = []; ready = true;
      return device;
    } finally { loading = false; }
  }

  const isReady = () => ready;
  const info = () => ({ id: currentId, device: currentDevice });
  const reset = () => { history = []; };

  async function chat(userText, onChunk, opts = {}) {
    if (!ready || !pipe) throw new Error('модель не загружена');
    history.push({ role: 'user', content: userText });
    const msgs = [
      { role: 'system', content: opts.system || 'Ты — полезный ассистент. Отвечай кратко и по делу.' },
      ...history.slice(-8)
    ];
    let acc = '';
    const streamer = new mod.TextStreamer(pipe.tokenizer, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: t => { acc += t; onChunk && onChunk(acc); },
    });
    try {
      await pipe(msgs, {
        max_new_tokens: opts.maxTokens || 256,
        temperature: opts.temperature ?? 0.7,
        top_p: opts.topP ?? 0.9,
        do_sample: true,
        streamer,
      });
    } catch (e) {
      // некоторые модели не любят do_sample/temperature — повторяем жадно
      await pipe(msgs, { max_new_tokens: opts.maxTokens || 256, streamer });
    }
    const text = acc;
    history.push({ role: 'assistant', content: text || '…' });
    return text;
  }

  return { load, chat, isReady, info, reset };
})();

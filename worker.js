// Whisper u browseru (Transformers.js). Radi u pozadini da se stranica ne zamrzne.
import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1";

env.allowLocalModels = false;
env.useBrowserCache = true;

const MODELS = {
  tiny:  ["onnx-community/whisper-tiny_timestamped",  "onnx-community/whisper-tiny"],
  base:  ["onnx-community/whisper-base_timestamped",  "onnx-community/whisper-base"],
  small: ["onnx-community/whisper-small_timestamped", "onnx-community/whisper-small"],
  turbo: ["onnx-community/whisper-large-v3-turbo_timestamped", "onnx-community/whisper-large-v3-turbo"],
};

let asr = null, loadedKey = "";
const say = (type, data = {}) => self.postMessage({ type, ...data });

async function load(model, device) {
  const key = model + "|" + device;
  if (asr && loadedKey === key) return;
  asr = null;
  const files = {};
  const progress_callback = p => {
    if (p.status === "progress" && p.file) {
      files[p.file] = { loaded: p.loaded, total: p.total };
      let l = 0, t = 0;
      for (const f of Object.values(files)) { l += f.loaded; t += f.total; }
      say("download", { loaded: l, total: t });
    }
  };
  let lastErr;
  for (const id of MODELS[model]) {
    for (const dev of device === "webgpu" ? ["webgpu", "wasm"] : ["wasm"]) {
      try {
        const dtype = dev === "webgpu"
          ? { encoder_model: "fp32", decoder_model_merged: "q4" }
          : "q8";
        say("status", { text: `Učitavam model (${id.split("/")[1]}, ${dev})…` });
        asr = await pipeline("automatic-speech-recognition", id, { device: dev, dtype, progress_callback });
        loadedKey = key;
        return { id, dev };
      } catch (e) { lastErr = e; console.warn("Model nije učitan:", id, dev, e); }
    }
  }
  throw lastErr || new Error("Model se nije mogao učitati");
}

function toWords(out, wordLevel, duration) {
  const chunks = out.chunks || [];
  const words = [];
  if (wordLevel) {
    for (const c of chunks) {
      const t = (c.text || "").trim();
      if (!t) continue;
      const s = c.timestamp[0] ?? (words.length ? words[words.length - 1][1] : 0);
      const e = c.timestamp[1] ?? Math.min(duration, s + 0.4);
      words.push([s, Math.max(e, s + 0.05), t]);
    }
  } else {            // model bez vremena po riječima: rasporedi riječi ravnomjerno po segmentu
    for (const c of chunks) {
      const ws = (c.text || "").trim().split(/\s+/).filter(Boolean);
      if (!ws.length) continue;
      const s = c.timestamp[0] ?? 0, e = c.timestamp[1] ?? Math.min(duration, s + ws.length * 0.4);
      const step = (e - s) / ws.length;
      ws.forEach((w, k) => words.push([s + k * step, s + (k + 1) * step, w]));
    }
  }
  return words;
}

self.onmessage = async ev => {
  const { audio, model, language, device } = ev.data;
  try {
    const info = await load(model, device);
    const duration = audio.length / 16000;
    const expected = Math.max(1, Math.ceil(Math.max(0, duration - 30) / 20) + 1);
    let done = 0;
    const opts = {
      task: "transcribe", chunk_length_s: 30, stride_length_s: 5,
      chunk_callback: () => { done++; say("progress", { value: Math.min(done / expected, 0.99) }); },
    };
    if (language) opts.language = language;
    say("status", { text: "Transkribujem…" });
    let out, wordLevel = true;
    try {
      out = await asr(audio, { ...opts, return_timestamps: "word" });
    } catch (e) {
      console.warn("Vrijeme po riječima nije dostupno, koristim segmente", e);
      wordLevel = false;
      out = await asr(audio, { ...opts, return_timestamps: true });
    }
    say("done", { words: toWords(out, wordLevel, duration), wordLevel, model: info.id, device: info.dev });
  } catch (e) {
    say("error", { message: String(e && e.message || e) });
  }
};

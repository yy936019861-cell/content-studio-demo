import { uid, now } from "../domain/model.mjs";
const cache = new Map();
let database;
function db() {
  return (database ||= new Promise((resolve, reject) => {
    const r = indexedDB.open("content-studio-platform-media", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
}
export async function put(file) {
  const id = uid("FILE"),
    d = await db();
  await new Promise((resolve, reject) => {
    const t = d.transaction("files", "readwrite");
    t.objectStore("files").put(file, id);
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
  });
  cache.set(id, URL.createObjectURL(file));
  return id;
}
export async function get(id) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const r = d.transaction("files").objectStore("files").get(id);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export async function url(id) {
  if (!id) return null;
  if (cache.has(id)) return cache.get(id);
  const f = await get(id);
  if (!f) return null;
  const u = URL.createObjectURL(f);
  cache.set(id, u);
  return u;
}
export const cachedUrl = (id) => cache.get(id) || null;
export async function preload(assets) {
  await Promise.all(assets.filter((a) => a.fileId).map((a) => url(a.fileId)));
}
export async function inspect(file) {
  if (file.size > 300 * 1024 * 1024)
    throw Error("文件超过原型 300 MB 处理上限");
  if (!file.size) throw Error("文件为空");
  const type = file.type.split("/")[0];
  if (
    !["image", "audio", "video"].includes(type) ||
    file.type === "image/svg+xml"
  )
    throw Error("请选择 PNG/JPEG/WebP、音频或视频文件");
  const u = URL.createObjectURL(file);
  try {
    if (type === "image") {
      const image = await createImageBitmap(file);
      const info = { width: image.width, height: image.height };
      image.close();
      return info;
    }
    const tag = document.createElement(type);
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        tag.src = "";
        reject(Error("媒体读取超时"));
      }, 12000);
      tag.preload = "metadata";
      tag.onloadedmetadata = () => {
        clearTimeout(timer);
        if (!Number.isFinite(tag.duration) || tag.duration <= 0)
          return reject(Error("媒体时长无效"));
        resolve({
          duration: tag.duration,
          width: tag.videoWidth || null,
          height: tag.videoHeight || null,
        });
        tag.src = "";
      };
      tag.onerror = () => {
        clearTimeout(timer);
        reject(Error("浏览器无法解码此文件"));
      };
      tag.src = u;
    });
  } finally {
    URL.revokeObjectURL(u);
  }
}
export async function importAsset(file, fields) {
  const info = await inspect(file),
    fileId = await put(file);
  return {
    id: uid("ASSET"),
    name: file.name,
    kind: file.type.split("/")[0],
    mime: file.type,
    bytes: file.size,
    fileId,
    ...info,
    ...fields,
    revision: 1,
    demo: false,
    created: now(),
    history: [],
  };
}
export async function resizeImage(asset, width, height, fit) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > 4096 ||
    height > 4096
  )
    throw Error("输出尺寸须为 1–4096 像素的整数");
  const blob = await get(asset.fileId);
  if (!blob) throw Error("请先上传图片原文件");
  const img = await createImageBitmap(blob),
    canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d"),
    scale =
      fit === "cover"
        ? Math.max(width / img.width, height / img.height)
        : Math.min(width / img.width, height / img.height);
  ctx.drawImage(
    img,
    (width - img.width * scale) / 2,
    (height - img.height * scale) / 2,
    img.width * scale,
    img.height * scale,
  );
  img.close();
  const output = await new Promise((r) => canvas.toBlob(r, "image/png"));
  if (!output) throw Error("图片输出失败");
  return importAsset(
    new File(
      [output],
      asset.name.replace(/\.[^.]+$/, "") + `-${width}x${height}.png`,
      { type: "image/png" },
    ),
    {
      source: asset.source,
      owner: asset.owner,
      rights: asset.rights,
      expiry: asset.expiry,
      parentId: asset.id,
    },
  );
}
export function speak(text, locale, rate = 1) {
  if (!window.speechSynthesis) throw Error("浏览器不支持语音试听");
  if (!text.trim()) throw Error("请输入文案");
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale;
  utterance.rate = rate;
  speechSynthesis.speak(utterance);
}
export async function measureAudio(asset) {
  const f = await get(asset.fileId);
  if (!f) throw Error("请先上传音频文件");
  const context = new AudioContext();
  try {
    const buffer = await context.decodeAudioData(await f.arrayBuffer());
    let peak = 0,
      sum = 0,
      count = 0;
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const arr = buffer.getChannelData(c);
      for (const v of arr) {
        peak = Math.max(peak, Math.abs(v));
        sum += v * v;
        count++;
      }
    }
    return {
      peakDb: peak ? 20 * Math.log10(peak) : -Infinity,
      rmsDb: sum ? 20 * Math.log10(Math.sqrt(sum / count)) : -Infinity,
      channels: buffer.numberOfChannels,
      sampleRate: buffer.sampleRate,
    };
  } finally {
    await context.close();
  }
}
// Provider boundary: no API secret is stored in a browser prototype.
export const providers = {
  translation: { connected: false, label: "翻译服务未连接" },
  tts: { connected: false, label: "TTS 文件生成服务未连接" },
  transcode: { connected: false, label: "视频转码服务未连接" },
};
export async function gainAudio(asset, dbGain) {
  if (!Number.isFinite(dbGain) || dbGain < -24 || dbGain > 12)
    throw Error("增益范围为 -24 至 +12 dB");
  const f = await get(asset.fileId);
  if (!f) throw Error("请先上传音频");
  const ctx = new AudioContext();
  try {
    const audio = await ctx.decodeAudioData(await f.arrayBuffer()),
      factor = 10 ** (dbGain / 20),
      channels = audio.numberOfChannels,
      frames = audio.length;
    let peak = 0;
    for (let c = 0; c < channels; c++)
      for (const v of audio.getChannelData(c))
        peak = Math.max(peak, Math.abs(v) * factor);
    if (peak > 1) throw Error("此增益会造成削波，请降低增益");
    const length = frames * channels * 2,
      buf = new ArrayBuffer(44 + length),
      view = new DataView(buf);
    const str = (pos, s) =>
      [...s].forEach((c, i) => view.setUint8(pos + i, c.charCodeAt(0)));
    str(0, "RIFF");
    view.setUint32(4, 36 + length, true);
    str(8, "WAVE");
    str(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, audio.sampleRate, true);
    view.setUint32(28, audio.sampleRate * channels * 2, true);
    view.setUint16(32, channels * 2, true);
    view.setUint16(34, 16, true);
    str(36, "data");
    view.setUint32(40, length, true);
    for (let i = 0; i < frames; i++)
      for (let c = 0; c < channels; c++) {
        const v = audio.getChannelData(c)[i] * factor;
        view.setInt16(
          44 + (i * channels + c) * 2,
          Math.round(v * (v < 0 ? 32768 : 32767)),
          true,
        );
      }
    return importAsset(
      new File([buf], asset.name.replace(/\.[^.]+$/, "") + "-gain.wav", {
        type: "audio/wav",
      }),
      {
        source: asset.source,
        owner: asset.owner,
        rights: asset.rights,
        expiry: asset.expiry,
        parentId: asset.id,
      },
    );
  } finally {
    await ctx.close();
  }
}

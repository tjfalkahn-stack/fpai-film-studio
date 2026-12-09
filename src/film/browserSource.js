import { requireThat } from "./engine.ts";
import { extractDocument } from "./documents.js";

export function validateFile(bytes, file) {
  const ext = file.name.split(".").pop().toLowerCase();
  const starts = (values) => values.every((v, i) => bytes[i] === v);
  const signatures = {
    pdf: () => starts([37, 80, 68, 70, 45]),
    docx: () => starts([80, 75, 3, 4]),
    png: () => starts([137, 80, 78, 71, 13, 10, 26, 10]),
    jpg: () => starts([255, 216, 255]),
    jpeg: () => starts([255, 216, 255]),
    webp: () =>
      new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" &&
      new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP",
    wav: () =>
      new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" &&
      new TextDecoder().decode(bytes.slice(8, 12)) === "WAVE",
    mp3: () =>
      starts([73, 68, 51]) || (bytes[0] === 255 && (bytes[1] & 224) === 224),
    m4a: () => new TextDecoder().decode(bytes.slice(4, 8)) === "ftyp",
    mp4: () => bytes.length >= 12 && new TextDecoder().decode(bytes.slice(4, 8)) === "ftyp",
    mov: () => bytes.length >= 12 && new TextDecoder().decode(bytes.slice(4, 8)) === "ftyp",
    flac: () => new TextDecoder().decode(bytes.slice(0, 4)) === "fLaC",
    ogg: () => new TextDecoder().decode(bytes.slice(0, 4)) === "OggS",
  };
  const types = {
    pdf: "application/pdf",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    wav: "audio/wav",
    mp3: "audio/mpeg",
    m4a: "audio/mp4",
    mp4: "video/mp4",
    mov: "video/quicktime",
    flac: "audio/flac",
    ogg: "audio/ogg",
    fdx: "application/xml",
    txt: "text/plain",
    md: "text/markdown",
    csv: "text/csv",
  };
  requireThat(
    bytes.length && bytes.length <= 24 * 1024 * 1024,
    "Choose a file between 1 byte and 24 MB.",
  );
  requireThat(types[ext], "Unsupported source file type.");
  if (signatures[ext])
    requireThat(signatures[ext](), "File contents do not match the filename.");
  else {
    const value = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    requireThat(!value.includes("\0"), "Binary data is not a text source.");
    if (ext === "fdx") extractDocument(bytes, file.name);
  }
  return types[ext];
}

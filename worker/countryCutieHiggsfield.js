export const COUNTRY_CUTIE_WAN = "higgsfield-wan-2.7-audio";
export const COUNTRY_CUTIE_WAN_SHOT = "DIRECT_COUNTRY_CUTIE_07";
export const COUNTRY_CUTIE_WAN_MAX = 0.90;
const BATCH = "1bf5a299c14e5fe0193389e5563676ee40de4be862d0d9bf940cb84646285c0e";
const IMAGE = "e446328bbd423ba1f50422c970f00dc06757e7ce8ab39ee29ef46e64e9466e90";
const AUDIO = "8cbadbf7585ba02a83e0249391e88befc0592d8d8ca1574f9298d700af0bed62";
const encoder = new TextEncoder();
async function digest(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), x => x.toString(16).padStart(2, "0")).join("");
}
const decode = (data) => Uint8Array.from(atob(data), c => c.charCodeAt(0));
export async function countryCutieWanApproved(input, price, requestKey) {
  if (input.sceneId !== "CREATE" || input.shotId !== COUNTRY_CUTIE_WAN_SHOT || input.duration !== 9 ||
      input.resolution !== "720p" || input.aspectRatio !== "9:16" ||
      price > COUNTRY_CUTIE_WAN_MAX || price <= 0 || input.endFrameImage || input.referenceImages.length !== 1 ||
      input.referenceVideos?.length || input.environmentReferences?.length ||
      input.sourceAudio?.mimeType !== "audio/mpeg" || input.sourceAudio?.duration !== 9 ||
      input.referenceImages[0]?.mimeType !== "image/jpeg" || !input.referenceImages[0].data) return false;
  const [batch, image, audio] = await Promise.all([
    digest(encoder.encode(input.projectId)), digest(decode(input.referenceImages[0].data)), digest(decode(input.sourceAudio.data)),
  ]);
  if (batch !== BATCH || image !== IMAGE || audio !== AUDIO) return false;
  return requestKey === undefined || requestKey === await digest(encoder.encode(input.projectId + ":country-cutie-performance-07-v1"));
}

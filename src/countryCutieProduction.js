export const COUNTRY_CUTIE_ID = "baby-queen-country-cutie";
export const COUNTRY_CUTIE_SESSION = "country-cutie-approved-2026-12-06";
export const COUNTRY_CUTIE_CAP = 3.16;
export const COUNTRY_CUTIE_OWNER_HEADER = "x-fpai-country-cutie-owner";
export const COUNTRY_CUTIE_PERFORMANCE = "DIRECT_CC_07";
export const countryCutieShots = Object.freeze([
  ["01", "Mirror check", 3, 0.252],
  ["02", "Boot on concrete", 3, 0.252],
  ["03", "Hoof impact", 3, 0.252],
  ["04", "Wineberry swangas", 3, 0.252],
  ["05", "Stirrup", 3, 0.252],
  ["06", "Horseback reveal", 4, 0.336],
  ["07", "Street performance · original vocals", 10, 0.9],
  ["08", "Ride-out and title plate", 7, 0.588],
].map(([number, title, duration, maxCost]) => Object.freeze({
  id: `DIRECT_CC_${number}`, number, title, duration, maxCost,
  provider: number === "07" ? "ltx-2.5-fast" : "higgsfield-kling-3-standard",
  sourceAudio: number === "07",
})));
export const countryCutieProduction = {
  project: { id: COUNTRY_CUTIE_ID, title: "COUNTRY CUTIE", subtitle: "Baby Queen · cinematic music video", runtime: 30, budget: COUNTRY_CUTIE_CAP, openingBudget: COUNTRY_CUTIE_CAP, drift: "STRICT", ownerId: "owner", productionBudget: { original: COUNTRY_CUTIE_CAP, current: COUNTRY_CUTIE_CAP, locked: true, history: [] } },
  characters: [], scenes: [], assets: [], providers: [], shots: [], ledger: [],
};
export function countryCutieInputAllowed(input, cost) {
  const shot = countryCutieShots.find(shot => shot.id === input.shotId);
  return Boolean(shot && input.projectId === COUNTRY_CUTIE_ID && input.sceneId === "CREATE" &&
    input.provider === shot.provider && input.duration === shot.duration &&
    input.resolution === "720p" && input.aspectRatio === "9:16" &&
    input.referenceImages?.length === 1 && input.generateAudio === false &&
    Boolean(input.sourceAudio) === shot.sourceAudio && !input.endFrameImage &&
    !input.referenceVideos?.length && !input.environmentReferences?.length &&
    (!shot.sourceAudio || input.sourceAudio.duration === shot.duration) &&
    Number.isFinite(cost) && cost > 0 && cost <= shot.maxCost);
}

export const CREATOR_PROJECTS_KEY = "fpai-film-studio-projects-v1";
export const COUNTRY_CUTIE_WORKSPACE = { id: "baby-queen-country-cutie", title: "Baby Queen · Country Cutie" };
export const byProjectStorage = (id) => `fpai-film-studio-custom:${id}`;
export function readCreatorProjects(storage) {
  try {
    const values = JSON.parse(storage.getItem(CREATOR_PROJECTS_KEY) || "[]");
    return Array.isArray(values) ? values.filter(row => row && /^studio-[a-f0-9-]{36}$/.test(row.id) && typeof row.title === "string") : [];
  } catch { return []; }
}
export function selectedProject(value, allowedIds) {
  return allowedIds.includes(value) ? value : "";
}
export function emptyProject(id, title, subtitle = "Project workspace") {
  return {
    project: { id, title, subtitle, runtime: 0, budget: 0, openingBudget: 0, drift: "STRICT", ownerId: "owner", productionBudget: { original:0, current:0, locked:false, history:[] } },
    characters: [], scenes: [], shots: [], assets: [], providers: [], ledger: [],
  };
}

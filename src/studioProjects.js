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

export const isCreatorProjectId = (id) => typeof id === "string" && /^studio-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
const builtInStudioIds = new Set([
  COUNTRY_CUTIE_WORKSPACE.id,
  "the-yard-homecoming",
  "grooves-pv-talking-2026-10-05",
  "grooves-pv-pro-2026-10-06",
]);
export const isBuiltInStudioProject = (id) => builtInStudioIds.has(id);
export async function registerCreatorProject(project, fetcher = fetch) {
  const response = await fetcher("/api/studio-projects", {
    method: "POST", credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: project.id, title: project.title }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Studio could not register this production.");
  return body.project;
}

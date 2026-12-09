import { isCreatorProjectId, isBuiltInStudioProject } from "../src/studioProjects.js";

const OWNER_HEADER = "x-fpai-verified-studio-owner";
export const ownerStudioRequest = (request) => request.headers.get(OWNER_HEADER) === "1";
export async function projectIsEnabled(request, env, projectId) {
  if (projectId === (env.RENDER_PROJECT_ID || "enemies-closer-ep01")) return true;
  if (!ownerStudioRequest(request)) return false;
  if (isBuiltInStudioProject(projectId)) return true;
  if (!isCreatorProjectId(projectId) || !env.GENERATION_DB) return false;
  return Boolean(await env.GENERATION_DB.prepare(
    "SELECT id FROM studio_projects WHERE id = ?",
  ).bind(projectId).first());
}
export async function studioProjectsRoute(request, env) {
  const json = (value, status = 200) => Response.json(value, {
    status, headers: { "cache-control": "private, no-store" },
  });
  // The adapter authenticates its control token before this function is called.
  // The frontend sets this marker only after validating the owner Access assertion.
  if (!ownerStudioRequest(request)) return json({ error: "Studio owner sign-in is required." }, 403);
  if (!env.GENERATION_DB) return json({ error: "Studio project storage is unavailable." }, 503);
  // Idempotent additive bootstrap. Nothing in film, reference, or render tables
  // is altered, even when upgrading an existing studio.
  await env.GENERATION_DB.prepare(
    "CREATE TABLE IF NOT EXISTS studio_projects (id TEXT PRIMARY KEY, title TEXT NOT NULL, created_at TEXT NOT NULL)",
  ).run();
  if (request.method === "GET") {
    const { results } = await env.GENERATION_DB.prepare(
      "SELECT id, title FROM studio_projects ORDER BY created_at, id",
    ).all();
    return json({ projects: results });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const reader = request.body?.getReader();
  if (!reader) return json({ error: "Choose a project name." }, 400);
  let body = "", size = 0;
  const decoder = new TextDecoder();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4096) {
      await reader.cancel();
      return json({ error: "Project metadata is too large." }, 413);
    }
    body += decoder.decode(value, { stream: true });
  }
  body += decoder.decode();
  let item;
  try { item = JSON.parse(body); } catch { return json({ error: "Invalid project metadata." }, 400); }
  const title = typeof item?.title === "string" ? item.title.trim() : "";
  if (!isCreatorProjectId(item?.id) || !title || title.length > 100)
    return json({ error: "A studio project ID and name are required." }, 400);
  await env.GENERATION_DB.prepare(
    "INSERT INTO studio_projects (id, title, created_at) VALUES (?, ?, ?) ON CONFLICT(id) DO NOTHING",
  ).bind(item.id, title, new Date().toISOString()).run();
  const project = await env.GENERATION_DB.prepare(
    "SELECT id, title FROM studio_projects WHERE id = ?",
  ).bind(item.id).first();
  return json({ project }, 200);
}

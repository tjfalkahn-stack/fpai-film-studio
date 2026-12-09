import { continuityReport, delivery, emptyState, reduce, requireThat, storyGraph } from "./engine.ts";
import { extractDocument } from "./documents.js";
import { validateFile } from "./browserSource.js";

export const LOCAL_FILM_DB = "fpai-film-engine-browser-v1";
const fileLimit = 24 * 1024 * 1024;
const rightsValues = new Set(["unknown", "owned", "licensed", "permission-recorded", "restricted"]);
const disabledJobs = new Set(["create-job", "advance-job", "retry-job", "cancel-job"]);
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };

export function openBrowserFilmDb(factory = indexedDB) {
  return new Promise((resolve, reject) => {
    const req = factory.open(LOCAL_FILM_DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("workspaces", { keyPath: "projectId" });
      req.result.createObjectStore("assets", { keyPath: ["projectId", "id"] });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("Close older Film Studio tabs and retry opening this project."));
  });
}

export function browserFilmStore(open = openBrowserFilmDb) {
  async function tx(names, mode, work) {
    const db = await open();
    try {
      return await new Promise((resolve, reject) => {
        const t = db.transaction(names, mode);
        let result, error;
        t.oncomplete = () => resolve(result);
        t.onabort = () => reject(error || t.error || new Error("Browser storage was interrupted."));
        const read = (store, key, fn) => {
          const q = t.objectStore(store).get(key);
          q.onsuccess = () => {
            try { result = fn(q.result, (name, value) => t.objectStore(name).put(value)); }
            catch (e) { error = e; t.abort(); }
          };
        };
        work(read);
      });
    } finally { db.close(); }
  }
  return {
    read: (projectId) => tx(["workspaces"], "readonly", (read) => read("workspaces", projectId, v => v)),
    asset: (projectId, id) => tx(["assets"], "readonly", (read) => read("assets", [projectId, id], v => v?.blob)),
    update: (projectId, fn) => tx(["workspaces", "assets"], "readwrite", (read) =>
      read("workspaces", projectId, (old, put) => {
        const { workspace, asset, result } = fn(old);
        if (workspace) put("workspaces", workspace);
        if (asset) put("assets", { ...asset, projectId });
        return result;
      })),
  };
}

export function browserFilmWorkspace(project, store = browserFilmStore()) {
  const projectId = project.id;
  const blank = () => ({
    projectId, state: { ...emptyState(projectId), title: project.title },
    sources: [], events: [],
  });
  const load = async () => await store.read(projectId) || blank();
  const update = (fn) => store.update(projectId, old => fn(old || blank()));
  const findSource = (workspace, id) => {
    const row = workspace.sources.find(item => item.id === id);
    if (!row) fail("Source not found in this production.", 404);
    return row;
  };
  const getFile = async (workspace, id) => {
    const row = findSource(workspace, id);
    const blob = await store.asset(projectId, id);
    if (!blob) fail("Source bytes are unavailable in this browser.", 404);
    return { row, blob };
  };
  const unpack = (blob, name) => blob.arrayBuffer().then(bytes => extractDocument(new Uint8Array(bytes), name));
  return async (route, options = {}) => {
    const method = options.method || "GET";
    if (method === "GET" && route === "") {
      const { state, sources } = await load();
      return { state, sources, graph: storyGraph(state), continuity: continuityReport(state), policy: { mode: "browser", liveEnabled: false } };
    }
    if (method === "GET" && route === "history") {
      const { events } = await load();
      return { events: events.slice(-200).reverse().map(({ revision, command_type, created_at }) => ({ revision, command_type, created_at })) };
    }
    if (method === "POST" && route === "sources") {
      const form = options.body;
      const file = form?.get("file");
      requireThat(file && typeof file.arrayBuffer === "function", "Choose a source file.");
      requireThat(file.size > 0 && file.size <= fileLimit, "Choose a file between 1 byte and 24 MB.");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const mime = validateFile(bytes, file);
      const rights = String(form.get("rightsStatus") || "unknown");
      requireThat(rightsValues.has(rights), "Invalid rights status.");
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), byte => byte.toString(16).padStart(2, "0")).join("");
      const row = {
        id: crypto.randomUUID(), project_id: projectId, filename: file.name.slice(0, 200),
        mime_type: mime, byte_size: file.size, content_hash: digest,
        category: String(form.get("category") || "document").slice(0, 100),
        rights_status: rights, provenance: String(form.get("provenance") || "Imported in this browser").slice(0, 2000),
        processing_status: "uploaded", created_at: new Date().toISOString(),
      };
      return update(workspace => {
        row.source_version = 1 + Math.max(0, ...workspace.sources.filter(item => item.filename === row.filename).map(item => item.source_version));
        workspace.sources.unshift(row);
        return { workspace, asset: { id: row.id, blob: new Blob([bytes], { type: mime }) }, result: { source: row } };
      });
    }
    if (method === "POST" && route === "commands") {
      const { requestKey, expectedRevision, command: original } = JSON.parse(options.body);
      requireThat(typeof requestKey === "string" && /^[a-zA-Z0-9_-]{8,100}$/.test(requestKey), "A stable request key is required.");
      requireThat(Number.isInteger(expectedRevision) && expectedRevision >= 0, "Expected revision is required.");
      requireThat(typeof original?.type === "string", "Command is required.");
      if (disabledJobs.has(original.type)) fail("This browser workspace does not submit generation jobs.", 403);
      const encoded = JSON.stringify(original);
      const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(encoded))), byte => byte.toString(16).padStart(2, "0")).join("");
      let command = original;
      if (command.type === "parse-script" && !command.text) {
        const { row, blob } = await getFile(await load(), command.sourceId);
        command = { ...command, text: (await unpack(blob, row.filename)).text };
      }
      return update(workspace => {
        const { state, events } = workspace;
        const prior = events.find(e => e.requestKey === requestKey);
        if (prior) {
          if (prior.fingerprint !== fingerprint) fail("This request key belongs to another operation.", 409);
          return { result: { state, replayed: true } };
        }
        if (expectedRevision !== state.revision) fail("A newer edit was saved. Refresh this production and retry.", 409);
        if (["save-cue", "save-audio", "place-clip", "parse-script"].includes(command.type))
          for (const id of [...(command.sourceIds || []), ...(command.takes || []), command.sourceId].filter(Boolean))
            findSource(workspace, id);
        if (command.type === "place-clip" && command.sourceId)
          requireThat(findSource(workspace, command.sourceId).mime_type.startsWith("audio/"), "Choose an audio source for an audio lane.");
        const next = reduce(state, command);
        next.revision = state.revision + 1;
        requireThat(JSON.stringify(next).length <= 12 * 1024 * 1024, "Production metadata exceeds the workspace limit.");
        workspace.state = next;
        events.push({ requestKey, fingerprint, revision: next.revision, command_type: command.type, created_at: new Date().toISOString() });
        if (events.length > 1000) events.splice(0, events.length - 1000);
        return { workspace, result: { state: next } };
      });
    }
    const source = /^sources\/([a-f0-9-]{36})\/(asset|text)$/.exec(route);
    if (method === "GET" && source) {
      const { row, blob } = await getFile(await load(), source[1]);
      if (source[2] === "text") return unpack(blob, row.filename);
      return blob;
    }
    const cut = /^delivery\/([a-f0-9-]{36})$/.exec(route);
    if (method === "GET" && cut) {
      const { state, sources } = await load();
      const pack = delivery(state, cut[1], sources, []);
      pack.renderManifest.assetResolution = "Sources are saved in this browser. Download originals from Film Engine to take them into another editor.";
      return new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" });
    }
    fail("Film Engine route not found.", 404);
  };
}

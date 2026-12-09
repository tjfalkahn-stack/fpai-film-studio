import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { Miniflare } from "miniflare";
import frontend from "../frontend-worker/index.js";
import { makePng } from "./imageFixtures.js";
import { MOCK_VIDEO_BASE64 } from "../worker/providers/mock-video.js";

const A = "studio-c65e97a0-a353-4f72-964b-b935b47c5b3c";
const B = "studio-d65e97a0-a353-4f72-964b-b935b47c5b3c";
const C = "studio-e65e97a0-a353-4f72-964b-b935b47c5b3c";
const owner = { authorization: "Bearer local-test", "x-fpai-verified-studio-owner": "1" };
const u = "http://localhost";

test("scoped frontend requests require Studio owner sign-in; other clients cannot assert it", async () => {
  const forwarded = [];
  const env = { LOCAL_DEV: "true", FPAI_CONTROL_TOKEN: "local-test", VIDEO_ADAPTER: { fetch: async r => {
    forwarded.push(r);
    return new Response("ok");
  }} };
  for (const path of ["/api/studio-projects", `/api/projects/${A}/film`, `/api/projects/${A}/characters/cast/references`]) {
    const res = await frontend.fetch(new Request(`https://studio.example${path}`, { headers: {
      "x-fpai-verified-studio-owner": "1",
    }}), env);
    assert.equal(res.status, 403);
  }
  assert.equal(forwarded.length, 0);
  assert.equal((await frontend.fetch(new Request(u+"/api/studio-projects"), env)).status, 200);
  assert.equal(forwarded.at(-1).headers.get("x-fpai-verified-studio-owner"), "1");
  assert.equal(forwarded.at(-1).headers.get("authorization"), "Bearer local-test");
});

test("independent productions can register, keep image and video assets, and never borrow another project's asset", async () => {
  const { outputFiles } = await build({ entryPoints:["worker/index.js"], bundle:true, write:false, format:"esm", platform:"browser" });
  const mf = new Miniflare({ modules:true, script:outputFiles[0].text, compatibilityDate:"2026-08-06",
    d1Databases:{ GENERATION_DB:"projects" }, r2Buckets:{ GENERATION_MEDIA:"projects-media" },
    bindings:{ FPAI_CONTROL_TOKEN:"local-test", LIVE_RENDERING_ENABLED:"false" },
    outboundService:() => { throw new Error("No provider calls expected"); },
  });
  const path = (id) => `/api/projects/${id}/film`;
  const call = (url, init={}, headers=owner) => mf.dispatchFetch(u+url, { ...init, headers:{ ...headers, ...init.headers } });
  const add = (id, title) => call("/api/studio-projects", { method:"POST",
    headers:{ "content-type":"application/json" }, body:JSON.stringify({ id,title }) });
  const upload = async (id, file) => {
    const form = new FormData();
    form.set("file",file);
    const req = new Request(u+path(id)+"/sources", { method:"POST", headers: owner, body:form });
    return mf.dispatchFetch(req.url, { method:"POST", headers:Object.fromEntries(req.headers), body:new Uint8Array(await req.arrayBuffer()) });
  };
  try {
    const db=await mf.getD1Database("GENERATION_DB");
    for (const sql of readFileSync("worker/film-schema.sql","utf8").replace(/^--.*$/gm,"").split(";").filter(s=>s.trim()))
      await db.prepare(sql).run();
    assert.equal((await call("/api/studio-projects", {}, {})).status, 401);
    assert.equal((await call("/api/studio-projects", {}, {authorization:owner.authorization})).status, 403);
    assert.equal((await call(path("enemies-closer-ep01"),{}, {authorization:owner.authorization})).status, 200);
    assert.equal((await add(A,"Production A")).status, 200);
    assert.equal((await add(B,"Another production")).status, 200);
    assert.equal((await call(path(C))).status, 403);
    assert.equal((await call(path(A),{}, {authorization:owner.authorization})).status, 403);
    assert.deepEqual((await (await call("/api/studio-projects")).json()).projects.map(p=>p.id).sort(), [A,B]);
    const img = await upload(A,new File([makePng(256,256)],"frame.png",{type:"image/png"}));
    const bytes = Uint8Array.from(atob(MOCK_VIDEO_BASE64),c=>c.charCodeAt(0));
    const vid = await upload(A,new File([bytes],"scene.mp4",{type:"video/mp4"}));
    assert.equal(img.status, 201, await img.clone().text());
    assert.equal(vid.status, 201, await vid.clone().text());
    const a = await (await call(path(A))).json();
    const b = await (await call(path(B))).json();
    assert.deepEqual(a.sources.map(s=>s.mime_type).sort(),["image/png","video/mp4"]);
    assert.deepEqual(b.sources, []);
    const key = a.sources.find(s=>s.mime_type==="video/mp4").id;
    assert.equal((await call(path(B)+`/sources/${key}/asset`)).status, 404);
    const valid = await call(path(A)+`/sources/${key}/asset`);
    assert.equal(valid.status,200);
    assert.equal(valid.headers.get("content-type"),"video/mp4");
    assert.deepEqual(new Uint8Array(await valid.arrayBuffer()),bytes);
    assert.equal((await upload(B,new File(["not footage"],"invalid.mp4"))).status,400);
  } finally { await mf.dispose(); }
});

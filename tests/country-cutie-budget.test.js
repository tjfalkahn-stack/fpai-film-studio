import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { countryCutieInputAllowed, countryCutieShots, COUNTRY_CUTIE_ID, COUNTRY_CUTIE_SESSION, COUNTRY_CUTIE_CAP, COUNTRY_CUTIE_PERFORMANCE, COUNTRY_CUTIE_OWNER_HEADER } from "../src/countryCutieProduction.js";
import { buildProxyHeaders } from "../frontend-worker/index.js";
import { renderRoutes, reservationSessionFor } from "../worker/renders.js";

test("Country Cutie is private; public proxy callers cannot spoof owner access", async () => {
  const spoof = new Request("https://studio.example/api/renders?projectId=" + COUNTRY_CUTIE_ID, {headers: {[COUNTRY_CUTIE_OWNER_HEADER]: "verified"}});
  assert.equal(buildProxyHeaders(spoof, "test").get(COUNTRY_CUTIE_OWNER_HEADER), null);
  const request = new Request(spoof.url);
  assert.equal((await renderRoutes(request, {})).status, 401);
  const post = new Request("https://studio.example/api/renders", { method: "POST", headers: {"content-type":"application/json"}, body: JSON.stringify({ projectId: COUNTRY_CUTIE_ID, estimateOnly: true }) });
  assert.equal((await renderRoutes(post, {})).status, 401);
});
test("Each approved shot has a locked input and bounded price", () => {
  for (const shot of countryCutieShots) {
    const input = { projectId: COUNTRY_CUTIE_ID, sceneId: "CREATE", shotId: shot.id, provider: shot.provider, duration: shot.duration, resolution: "720p", aspectRatio:"9:16", referenceImages:[{}], generateAudio:false, ...(shot.sourceAudio ? {sourceAudio:{duration: shot.duration}} : {}) };
    assert.equal(countryCutieInputAllowed(input, shot.maxCost), true);
    assert.equal(countryCutieInputAllowed(input, shot.maxCost + 0.0001), false);
    assert.equal(countryCutieInputAllowed({...input, duration: 6}, shot.maxCost), false);
    assert.equal(countryCutieInputAllowed({...input, shotId: "DIRECT_BYPASS"}, shot.maxCost), false);
    assert.equal(reservationSessionFor(input, {sessionId:"legacy"}), COUNTRY_CUTIE_SESSION);
  }
  assert.equal(reservationSessionFor({projectId:"unrelated"}, {sessionId:"legacy"}), "legacy");
});
test("Atomic reservation isolates historical spend, requires performance, and blocks duplicates and cap overruns", () => {
  const source=readFileSync(new URL("../worker/renders.js", import.meta.url), "utf8");
  const sql=source.match(/`(INSERT INTO renders[\s\S]*?ON CONFLICT\(project_id,request_key\) DO NOTHING)`/)[1];
  const db=new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../worker/render-schema.sql", import.meta.url), "utf8"));
  db.exec("CREATE TABLE generation_jobs(project_id TEXT,actual_cost REAL,reserved_cost REAL)");
  const statement=db.prepare(sql);
  let seq=0;
  const reserve=(shot,cost)=>{
    const key="req-"+(++seq);
    return statement.run(key,COUNTRY_CUTIE_ID,COUNTRY_CUTIE_SESSION,"CREATE",shot,key,"hash","ltx-2.5-fast","model",cost,cost,"{}","now","now",
      cost,COUNTRY_CUTIE_ID,COUNTRY_CUTIE_ID,cost,25,COUNTRY_CUTIE_SESSION,cost,10,
      0,5,0,COUNTRY_CUTIE_ID,shot,"",COUNTRY_CUTIE_ID,shot,0,COUNTRY_CUTIE_ID,COUNTRY_CUTIE_ID,cost,
      0,"","","","",cost,0,"","","","",cost,"","","","",cost,2.94,
      1,COUNTRY_CUTIE_ID,COUNTRY_CUTIE_SESSION,shot,shot,COUNTRY_CUTIE_PERFORMANCE,COUNTRY_CUTIE_ID,COUNTRY_CUTIE_SESSION,COUNTRY_CUTIE_PERFORMANCE,COUNTRY_CUTIE_SESSION,cost,COUNTRY_CUTIE_CAP).changes;
  };
  db.prepare("INSERT INTO renders (id,project_id,session_id,scene_id,shot_id,request_key,request_hash,provider,model,status,actual_cost,input_json,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run("historic",COUNTRY_CUTIE_ID,"legacy","CREATE","old","historic","hash","x","x","completed",9,"{}","now","now");
  assert.equal(reserve("DIRECT_CC_01",0.252),0);
  assert.equal(reserve(COUNTRY_CUTIE_PERFORMANCE,0.9),1);
  assert.equal(reserve(COUNTRY_CUTIE_PERFORMANCE,0.9),0);
  assert.equal(reserve("DIRECT_CC_01",0.252),0);
  db.prepare("UPDATE renders SET status='completed', output_key='asset', actual_cost=reserved_cost,reserved_cost=0 WHERE shot_id=?").run(COUNTRY_CUTIE_PERFORMANCE);
  assert.equal(reserve("DIRECT_CC_02",2.30),0);
  for (const shot of countryCutieShots.filter(s => !s.sourceAudio)) assert.equal(reserve(shot.id,shot.maxCost),1,shot.id);
});

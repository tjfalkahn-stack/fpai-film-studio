import {test} from "node:test";
import assert from "node:assert/strict";
import {emptyProject, readCreatorProjects, selectedProject, byProjectStorage} from "../src/studioProjects.js";
import {renderRoutes} from "../worker/renders.js";

test("Opening a studio without an explicit project never falls back to an archived production", () => {
  const active=["baby-queen-country-cutie","the-yard-homecoming","studio-new"];
  assert.equal(selectedProject(null,active),"");
  assert.equal(selectedProject("enemies-closer-ep01",active),"");
  assert.equal(selectedProject("baby-queen-country-cutie",active),"baby-queen-country-cutie");
  assert.equal(selectedProject("studio-new",active),"studio-new");
});
test("New workspaces start empty and store data under their own keys", () => {
  const a=emptyProject("country","Country Cutie");
  const b=emptyProject("next","A different video");
  a.shots.push({id:"shot1"});
  assert.deepEqual(b.shots,[]);
  assert.notEqual(byProjectStorage("country"),byProjectStorage("next"));
  assert.deepEqual(readCreatorProjects({getItem:()=>"{broken"}),[]);
  assert.deepEqual(readCreatorProjects({getItem:()=>'[{"id":"enemies-closer-ep01","title":"Do not clone"}]'}),[]);
});
test("The video adapter will not list renders without an explicit project", async () => {
  const response=await renderRoutes(new Request("https://studio.example/api/renders"),{});
  assert.equal(response.status,400);
  assert.equal((await response.json()).error.code,"PROJECT_REQUIRED");
});

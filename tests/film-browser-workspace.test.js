import test from "node:test";
import assert from "node:assert/strict";
import { browserFilmWorkspace } from "../src/film/browserWorkspace.js";
function isolatedStore() {
  const workspaces = new Map(), assets = new Map();
  return {
    read: async (id) => structuredClone(workspaces.get(id)),
    asset: async (p,id) => assets.get(JSON.stringify([p,id])),
    update: async (id, fn) => {
      const { workspace, asset, result } = fn(structuredClone(workspaces.get(id)));
      if (workspace) workspaces.set(id, structuredClone(workspace));
      if (asset) assets.set(JSON.stringify([id,asset.id]), asset.blob);
      return result;
    },
  };
}
const a = { id: "studio-11111111-1111-4111-8111-111111111111", title: "Production A" };
const b = { id: "studio-22222222-2222-4222-8222-222222222222", title: "Production B" };
const mp4 = Uint8Array.from([0,0,0,20,102,116,121,112,105,115,111,109,0,0,0,0,105,115,111,109]);
const png = Uint8Array.from([137,80,78,71,13,10,26,10,1,2,3]);
const upload = (call, file) => {
  const body = new FormData();
  body.set("file", file);
  return call("sources", { method: "POST", body });
};
const command = (call, command, expectedRevision, requestKey = "test-key-1") =>
  call("commands", { method: "POST", body: JSON.stringify({ requestKey, expectedRevision, command }) });

test("browser projects preserve original MP4, MOV, PNG and script, isolated without requests", async () => {
  const store = isolatedStore(), one = browserFilmWorkspace(a, store), two = browserFilmWorkspace(b, store);
  assert.equal((await one("")).state.title, a.title);
  for (const [name,bytes,type] of [["clip.mp4",mp4,"video/mp4"],["clip.mov",mp4,"video/quicktime"],["shot.png",png,"image/png"]]) {
    const { source } = await upload(one, new File([bytes], name));
    const route = `sources/${source.id}/asset`;
    const original = await browserFilmWorkspace(a, store)(route);
    assert.equal(original.type, type);
    assert.deepEqual(new Uint8Array(await original.arrayBuffer()), bytes);
    await assert.rejects(two(route), /not found in this production/);
  }
  const {source} = await upload(one, new File(["INT. SHOP - NIGHT\nA door opens."], "scene.txt"));
  assert.match((await one(`sources/${source.id}/text`)).text, /door opens/);
  const {source: next} = await upload(one, new File(["EXT. STREET - NIGHT"], "scene.txt"));
  assert.equal(next.source_version, 2);
  assert.equal((await two("")).sources.length, 0);
  assert.equal((await one("")).sources.length, 5);
  await assert.rejects(upload(two, new File(["not a video"], "clip.mp4")), /contents do not match/);
});

test("commands stay in the selected project and cannot submit generation", async () => {
  const store = isolatedStore(), one = browserFilmWorkspace(a, store), two = browserFilmWorkspace(b, store);
  const draft = { type: "new-cut", name: "Assembly" };
  assert.equal((await one("")).policy.liveEnabled, false);
  assert.equal((await command(one, draft, 0)).state.revision, 1);
  assert.equal((await command(one, draft, 0)).replayed, true);
  await assert.rejects(command(one, { ...draft, name:"Different" }, 1), /belongs to another/);
  await assert.rejects(command(one, draft, 0, "test-key-2"), /newer edit/);
  await assert.rejects(command(one, {type:"create-job"}, 1, "test-key-3"), /does not submit generation/);
  assert.equal((await one("history")).events[0].command_type, "new-cut");
  assert.equal((await two("")).state.revision, 0);
  assert.equal((await two("")).state.jobs.length, 0);
});

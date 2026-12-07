import { test } from "node:test";
import assert from "node:assert/strict";
import { createHiggsfieldProvider } from "../worker/providers/higgsfield.js";
import { serveHiggsfieldInput } from "../worker/providers/higgsfieldInput.js";
import { COUNTRY_CUTIE_WAN, countryCutieWanApproved } from "../worker/countryCutieHiggsfield.js";

test("Higgsfield receives portrait and the signed original-audio URL, not an invented soundtrack", async () => {
  const renderId = "901ce9e6-d45b-4d4f-a8eb-b499e57918fe";
  const input = {
    renderId, projectId:"not-the-approved-batch", sceneId:"CREATE", shotId:"DIRECT_COUNTRY_CUTIE_07", duration:9, resolution:"720p", aspectRatio:"9:16",
    prompt:"Walk forward and perform the original audio", referenceImages:[{mimeType:"image/jpeg",data:"AQID"}],
    sourceAudio:{mimeType:"audio/mpeg",duration:9,data:"SUQz"},
  };
  const env={HF_CREDENTIALS:"test:test",FPAI_CONTROL_TOKEN:"local-test-token",GENERATION_MEDIA:{get:async()=>({json:async()=>input})}};
  const mockFetch=async(url,{body})=>{
    assert.equal(url,"https://api.higgsfield.ai/wan/v2.7/image-to-video");
    const payload=JSON.parse(body);
    assert.equal(payload.duration,9);
    assert.equal(payload.generate_audio,undefined);
    assert.notEqual(payload.audio_url,payload.image_url);
    const audio=await serveHiggsfieldInput(new Request(payload.audio_url),env);
    assert.equal(audio.status,200);
    assert.equal(audio.headers.get("content-type"),"audio/mpeg");
    assert.equal(await audio.text(),"ID3");
    const tampered=new URL(payload.audio_url);tampered.searchParams.delete("frame");
    assert.equal((await serveHiggsfieldInput(new Request(tampered),env)).status,404);
    return Response.json({request_id:"901ce9e6-d45b-4d4f-a8eb-b499e57918ff"});
  };
  const provider=createHiggsfieldProvider(env,mockFetch,COUNTRY_CUTIE_WAN);
  assert.equal(provider.estimate(input).estimatedCost,.9);
  assert.match((await provider.start(input)).operationId,/\/status$/);
  assert.equal(await countryCutieWanApproved(input,.9),false);
});

test("native 1080p test estimates four seconds without relaxing prior audio requirements", async () => {
  const provider = createHiggsfieldProvider({}, fetch, COUNTRY_CUTIE_WAN);
  const input = {
    projectId: "not-the-approved-batch", sceneId: "CREATE", shotId: "DIRECT_COUNTRY_CUTIE_07_1080_TEST",
    resolution: "1080p", duration: 4, aspectRatio: "9:16", generateAudio: false,
    referenceImages: [{mimeType: "image/jpeg", data: "AQID"}],
    sourceAudio: {mimeType: "audio/mpeg", duration: 4, data: "SUQz"}
  };
  assert.equal(provider.estimate(input).estimatedCost, 0.60);
  assert.ok(provider.capabilities.resolutions.includes("1080p"));
  assert.equal(await countryCutieWanApproved(input, 0.60), false);
  assert.equal(await countryCutieWanApproved({...input, shotId: "DIRECT_COUNTRY_CUTIE_07"}, 0.60), false);
  assert.equal(await countryCutieWanApproved(input, 0.61), false);
});

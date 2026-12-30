import { test } from "node:test";
import assert from "node:assert/strict";
import { createLipSyncProvider, LIPSYNC, LIPSYNC_COST, LIPSYNC_PROJECT, LIPSYNC_SHOT, validateApprovedLipSync, lipsyncEnabled } from "../worker/providers/klingLipSync.js";
import { providerFor } from "../worker/providers/index.js";
import { providerLiveEnabled, reservationSessionFor, singleRenderCeiling } from "../worker/renders.js";
test("registered lip-sync quote is exactly one $0.07 4s 1080p test", () => {
 const p=providerFor(LIPSYNC,{});
 assert.equal(p.estimate({}).estimatedCost,LIPSYNC_COST);
 assert.equal(LIPSYNC_COST,.07);
 assert.deepEqual(p.capabilities.resolutions,["1080p"]);
 assert.deepEqual(p.capabilities.durations,[4]);
 assert.equal(providerLiveEnabled(LIPSYNC,{}),false);
 assert.equal(lipsyncEnabled({LIVE_RENDERING_ENABLED:"true",MOCK_E2E_VERIFIED:"true",FAL_KEY:"fake",FPAI_CONTROL_TOKEN:"fake",GENERATION_DB:{},GENERATION_MEDIA:{}}),true);
});
test("gated to exactly one approved shot, no arbitrary audio/video or request key",async()=>{
 const base={projectId:LIPSYNC_PROJECT,sceneId:"CREATE",shotId:LIPSYNC_SHOT,duration:4,resolution:"1080p",aspectRatio:"9:16",generateAudio:false,referenceImages:[],referenceVideos:[{assetId:"11111111-1111-1111-1111-111111111111"}],sourceAudio:{mimeType:"audio/mpeg",duration:4,data:"SUQz"}};
 for(const patch of [{projectId:"other"},{shotId:"other"},{duration:5},{resolution:"720p"},{referenceVideos:[{url:"https://example.com/other.mp4"}]},{sourceAudio:{mimeType:"audio/mpeg",duration:4,data:"AAA="}}])
   await assert.rejects(validateApprovedLipSync({...base,...patch},{}),e=>e.code==="LIPSYNC_SCOPE");
 await assert.rejects(validateApprovedLipSync(base,{},"incorrect-key"),e=>e.code==="LIPSYNC_SCOPE");
});
test("status uses provider owner/app queue path; result asset retrieved safely",async()=>{
 const calls=[];const fetch=async(url,opts)=>{calls.push(String(url));if(String(url).endsWith("/status"))return Response.json({status:"COMPLETED"});
 if(String(url).includes("queue.fal.run"))return Response.json({video:{url:"https://v3.fal.media/test.mp4"}});
 return new Response("test video",{headers:{"content-type":"video/mp4"}});};
 const p=createLipSyncProvider({FAL_KEY:"fake"},fetch);
 const row={operation_id:"fal-lipsync:12345678-1234-1234-1234-123456789012"};
 const result=await p.status(row);
 assert.equal(result.status,"completed");assert.equal(result.actualCost,.07);
 const out=await p.asset({asset_json:JSON.stringify(result.asset)});
 assert.equal(await out.text(),"test video");
 assert.deepEqual(calls,["https://queue.fal.run/fal-ai/kling-video/requests/12345678-1234-1234-1234-123456789012/status","https://queue.fal.run/fal-ai/kling-video/requests/12345678-1234-1234-1234-123456789012","https://v3.fal.media/test.mp4"]);
 await assert.rejects(p.status({operation_id:"fal-lipsync:../../bad"}));
});

test("separate approved session is restricted to the lip-sync provider and capped at seven cents",()=>{
 const input={provider:LIPSYNC,projectId:LIPSYNC_PROJECT,sceneId:"CREATE",shotId:LIPSYNC_SHOT};
 const policy={sessionId:"existing-global-session",sessionCeiling:10};
 assert.equal(reservationSessionFor(input,policy),"training-day-nip-car-lipsync-2026-12-29-one-use");
 assert.equal(singleRenderCeiling(input,4),.07);
 assert.equal(reservationSessionFor({...input,provider:"higgsfield-kling-3-pro"},policy),"existing-global-session");
 assert.equal(singleRenderCeiling({...input,provider:"higgsfield-kling-3-pro"},4),4);
 assert.equal(singleRenderCeiling(input,.03),.03);
});

import { ProviderError, fail } from "./contract.js";
import { falAuthHeader, downloadFalAsset, assertSafeFalAssetUrl } from "./falQueue.js";
import { signedHiggsfieldInputUrl } from "./higgsfieldInput.js";
import { signedReferenceVideoUrl, objectKey } from "../referenceVideos.js";
import { inspectMotionVideo } from "../../src/motionVideo.js";
export const LIPSYNC = "fal-kling-lipsync";
export const LIPSYNC_PROJECT = "training-day-pac-nip";
export const LIPSYNC_SHOT = "DIRECT_TRAINING_DAY_NIP_CAR_LIPSYNC_001";
export const LIPSYNC_COST = 0.07;
export const LIPSYNC_ENDPOINT = "fal-ai/kling-video/lipsync/audio-to-video";
const API = "https://queue.fal.run";
const VIDEO_SHA = "2b04cddd0bf618515487020e8a4e7629185676231a235b0f8c99e78f01c80a4a";
const AUDIO_SHA = "01f9e4d8f77e1105add1a750ae17d01d6c3b0225278ff6838387c3667d562391";
const KEY_SHA = "e12c27f41a364763fdd6cfd575a1f63bd50414c4d258d1939787d2522acb6336";
const digest = async (bytes) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)), x => x.toString(16).padStart(2,"0")).join("");
const capability = {
  id: LIPSYNC, label: "Kling LipSync · approved original audio test",
  model: LIPSYNC_ENDPOINT, paid: true, ledgerRoutes: {"1080p": LIPSYNC},
  durations:[4], resolutions:["1080p"], aspectRatios:["9:16"], maxReferences:0,
  audio:true, audioInput:true, referenceVideo:true, cancelRunning:false,
  providerFamily:"fal-lipsync",
  uiHint:"One approved existing-video lip-sync test; original 4-second video and audio required."
};
export const lipsyncEnabled = (env) => env.LIVE_RENDERING_ENABLED === "true" && env.MOCK_E2E_VERIFIED === "true" &&
  Boolean(env.FAL_KEY && env.FPAI_CONTROL_TOKEN && env.GENERATION_DB && env.GENERATION_MEDIA);
export async function validateApprovedLipSync(input, env, requestKey) {
  if (input.projectId!==LIPSYNC_PROJECT || input.sceneId!=="CREATE" || input.shotId!==LIPSYNC_SHOT ||
      input.duration!==4 || input.resolution!=="1080p" || input.aspectRatio!=="9:16" || input.generateAudio!==false ||
      input.referenceImages?.length || input.endFrameImage || input.environmentReferences?.length ||
      input.referenceVideos?.length!==1 || !/^[a-f0-9-]{36}$/i.test(input.referenceVideos[0].assetId||"") ||
      input.referenceVideos[0].url || input.referenceVideos[0].data || input.sourceAudio?.mimeType!=="audio/mpeg" ||
      input.sourceAudio?.duration!==4 || typeof input.sourceAudio.data!=="string")
    fail("LIPSYNC_SCOPE","Only the approved Training Day 4-second 1080p test is permitted.",403);
  if (requestKey !== undefined && await digest(new TextEncoder().encode(requestKey)) !== KEY_SHA)
    fail("LIPSYNC_SCOPE","This request is not the approved one-use test.",403);
  let audio;
  try { audio=Uint8Array.from(atob(input.sourceAudio.data), x=>x.charCodeAt(0)); } catch { fail("INVALID_AUDIO","Invalid original audio."); }
  if (await digest(audio)!==AUDIO_SHA) fail("LIPSYNC_SCOPE","Audio must match the approved original dialogue.",403);
  const ref=input.referenceVideos[0];
  const object=await env.GENERATION_MEDIA?.get(objectKey(ref.assetId));
  if (!object) fail("NOT_FOUND","Approved source video is missing.",404);
  const bytes=new Uint8Array(await object.arrayBuffer());
  if (await digest(bytes)!==VIDEO_SHA || inspectMotionVideo(bytes).duration!==4)
    fail("LIPSYNC_SCOPE","Video must match the approved 4-second clip.",403);
  input.referenceVideos=[{assetId:ref.assetId,mimeType:"video/mp4",duration:4,verifiedSha256:VIDEO_SHA}];
}
function reqPath(operation) {
  const m=/^fal-lipsync:([A-Za-z0-9_-]{8,128})$/.exec(operation||"");
  if (!m) fail("INVALID_OPERATION","Invalid stored lip-sync operation.");
  return "/fal-ai/kling-video/requests/"+encodeURIComponent(m[1]);
}
async function call(env, fetchImpl, path, body) {
  try {
    const response=await fetchImpl(API+path,{method:body?"POST":"GET",redirect:"error",signal:AbortSignal.timeout(30000),
      headers:{authorization:falAuthHeader(env),accept:"application/json",...(body?{"content-type":"application/json","X-Fal-No-Retry":"1","X-Fal-Store-IO":"0"}:{})},
      ...(body?{body:JSON.stringify(body)}:{})});
    if(!response.ok) throw new ProviderError("FAL_LIPSYNC_HTTP", "Kling LipSync returned HTTP "+response.status+". No retry is authorized.",{httpStatus:502,uncertain:!!body && response.status>=500});
    return await response.json();
  } catch(error) {
    if(error instanceof ProviderError) throw error;
    throw new ProviderError("FAL_LIPSYNC_TRANSPORT","Kling LipSync response was not received safely. Do not resubmit.",{httpStatus:502,uncertain:!!body});
  }
}
export function createLipSyncProvider(env={},fetchImpl=fetch) {
  return {capabilities:capability,
    estimate(){return {estimatedCost:LIPSYNC_COST,currency:"USD",priceBasis:"fal Kling LipSync $0.014/sec rounded to 5-second increment, exactly 4 seconds"};},
    async start(input){
      if(!lipsyncEnabled(env)) fail("LIVE_DISABLED","Lip-sync execution is not configured.",403);
      await validateApprovedLipSync(input,env);
      const data=await call(env,fetchImpl,"/"+LIPSYNC_ENDPOINT,{
        video_url:await signedReferenceVideoUrl(env,input.referenceVideos[0].assetId),
        audio_url:await signedHiggsfieldInputUrl(env,input.renderId,Date.now(),"audio"),
        enable_safety_checker:true
      });
      if(!/^[A-Za-z0-9_-]{8,128}$/.test(data.request_id||""))
        throw new ProviderError("INVALID_OPERATION","No valid request ID; do not resubmit.",{uncertain:true,httpStatus:502});
      return {operationId:"fal-lipsync:"+data.request_id};
    },
    async status(job){
      const path=reqPath(job.operation_id);
      const s=await call(env,fetchImpl,path+"/status");
      if(s.status==="IN_QUEUE"||s.status==="IN_PROGRESS") return {status:"running"};
      if(s.error || s.status==="FAILED") return {status:"failed",actualCost:null,costBasis:"provider-failed-billing-unverified",error:{code:"FAL_LIPSYNC_FAILED",message:"Lip-sync provider failed. No retry.",retryable:false}};
      if(s.status!=="COMPLETED") fail("INVALID_STATUS","Unexpected lip-sync status.",502);
      const result=await call(env,fetchImpl,path);
      if(!result.video?.url) return {status:"failed",actualCost:null,costBasis:"provider-no-output-billing-unverified",error:{code:"NO_OUTPUT",message:"No lip-sync result returned.",retryable:false}};
      assertSafeFalAssetUrl(result.video.url);
      return {status:"completed",actualCost:LIPSYNC_COST,costBasis:"completed-usage-at-quoted-rate",asset:{url:result.video.url,contentType:"video/mp4",provider:LIPSYNC}};
    },
    async cancel(){fail("CANCEL_UNSUPPORTED","This one-use request cannot be retried or canceled here.",409);},
    async asset(job){ const data=job.outputAsset || job.asset || (job.asset_json ? JSON.parse(job.asset_json) : null); if(!data?.url) fail("NO_OUTPUT","No lip-sync asset.",404); return downloadFalAsset(fetchImpl,data.url); }
  };
}

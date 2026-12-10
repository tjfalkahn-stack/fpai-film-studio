import test from "node:test";
import assert from "node:assert/strict";
import { createHiggsfieldProvider, HAPPY_WAN } from "../worker/providers/higgsfield.js";
import { providers } from "../worker/providers/index.js";
import { serveHiggsfieldInput } from "../worker/providers/higgsfieldInput.js";
import { validateInput } from "../worker/providers/contract.js";

const renderId = "abcdef12-1234-4567-89ab-000000001234";
const image = { mimeType: "image/png", data: "iVBORw==" };
const sourceAudio = { mimeType: "audio/mpeg", data: "SUQz", duration: 45 };
const input = {
  provider: HAPPY_WAN, projectId: "studio-new-project", sceneId: "CREATE",
  shotId: "DIRECT_test", renderId, prompt: "Gentle dolly toward a recording studio.",
  duration: 45, resolution: "1080p", aspectRatio: "9:16",
  referenceImages: Array(16).fill(image), sourceAudio, generateAudio: false,
};

test("Happy Wan is off by default and a 45s 1080p cut quotes $9", () => {
  assert(!providers({}).some(p => p.capabilities.id === HAPPY_WAN));
  const provider = providers({ HIGGSFIELD_HAPPY_WAN_ENABLED: "true" }).find(p => p.capabilities.id === HAPPY_WAN);
  validateInput(structuredClone(input), provider.capabilities);
  assert.equal(provider.estimate(input).estimatedCost, 9);
  assert.throws(() => provider.estimate({ ...input, duration: 46 }), /2 to 45/);
  assert.throws(() => provider.estimate({ ...input, referenceVideos: [{}] }), /stills and audio only/);
  assert.throws(() => provider.estimate({ ...input, referenceImages: [], sourceAudio: null }), /at least one/);
});

test("submits ordered signed JPEG/PNG and MP3 references, then polls the official status route", async () => {
  const env = { HF_CREDENTIALS: "test:only", FPAI_CONTROL_TOKEN: "test-only",
    GENERATION_MEDIA: { get: async () => ({ json: async () => input }) } };
  let submits = 0;
  const provider = createHiggsfieldProvider(env, async (url, options) => {
    assert.equal(options.headers.Authorization, "Key test:only");
    if (options.method === "POST") {
      submits++;
      assert.equal(url, "https://api.higgsfield.ai/alibaba/happy-wan/reference-to-video");
      const body = JSON.parse(options.body);
      assert.equal(body.duration, 45);
      assert.equal(body.aspect_ratio, "9:16");
      assert.equal(body.resolution, "1080p");
      assert.equal(body.generate_audio, false);
      assert.equal(body.image_urls.length, 16);
      assert(!("video_urls" in body));
      assert.equal(new URL(body.image_urls[15]).searchParams.get("frame"), "ref-15");
      assert.equal((await serveHiggsfieldInput(new Request(body.image_urls[15]), env)).status, 200);
      assert.equal((await serveHiggsfieldInput(new Request(body.audio_urls[0]), env)).headers.get("content-type"), "audio/mpeg");
      const altered = new URL(body.image_urls[0]);
      altered.searchParams.set("frame", "ref-1");
      assert.equal((await serveHiggsfieldInput(new Request(altered), env)).status, 404);
      return Response.json({ request_id: renderId });
    }
    assert.equal(url, `https://api.higgsfield.ai/requests/${renderId}/status`);
    return Response.json({ status: "completed", video: { url: "https://media.example.com/happy.mp4" } });
  }, HAPPY_WAN);
  const result = await provider.start(input);
  const output = await provider.status({ operation_id: result.operationId, estimated_cost: 9 });
  assert.equal(output.status, "completed");
  assert.equal(output.actualCost, 9);
  assert.equal(submits, 1);
});

test("a caller cannot forge the verified Studio marker through the frontend proxy", async () => {
  const { createProxyRequest } = await import("../frontend-worker/index.js");
  const request = new Request("https://studio.example.com/api/renderers", {
    headers: { "x-fpai-verified-studio-access": "1" },
  });
  assert.equal(createProxyRequest(request, {}).proxyRequest.headers.get("x-fpai-verified-studio-access"), null);
  assert.equal(createProxyRequest(request, {}, true).proxyRequest.headers.get("x-fpai-verified-studio-access"), "1");
});

test("provider quotes and submissions require verified Studio access", async () => {
  const { renderRoutes } = await import("../worker/renders.js");
  const env = { HIGGSFIELD_HAPPY_WAN_ENABLED: "true" };
  const denied = await renderRoutes(new Request("https://adapter.example.com/api/renders", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, estimateOnly: true }),
  }), env);
  assert.equal(denied.status, 403);
  const catalog = await renderRoutes(new Request("https://adapter.example.com/api/renderers"), env);
  assert(!(await catalog.json()).providers.some(p => p.id === HAPPY_WAN));
});

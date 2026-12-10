import { authorizeStudio } from "./auth.js";

const DEFAULT_ADAPTER_URL = "https://fpai-film-studio-video-adapter.tjfalkahn.workers.dev";

const PROXY_HEADER_ALLOWLIST = ["content-type", "accept", "range", "if-range", "content-length", "x-fpai-owner-override"];
const STRIP_RESPONSE_HEADERS = [
  "access-control-allow-origin",
  "access-control-allow-credentials",
  "access-control-allow-headers",
  "access-control-allow-methods",
  "access-control-max-age",
  "vary",
];

export function isProxyPath(pathname) {
  const path = String(pathname || "");
  return path === "/health" || path === "/health/" || path === "/api" || path.startsWith("/api/");
}

export function adapterOrigin(env = {}) {
  return String(env.VIDEO_ADAPTER_URL || DEFAULT_ADAPTER_URL).replace(/\/+$/, "");
}

export function buildAdapterTarget(env, sourceUrl) {
  const source = sourceUrl instanceof URL ? sourceUrl : new URL(sourceUrl);
  return `${adapterOrigin(env)}${source.pathname}${source.search}`;
}

export function buildProxyHeaders(request, token) {
  const headers = new Headers();
  for (const name of PROXY_HEADER_ALLOWLIST) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (!headers.has("accept")) headers.set("accept", "application/json");
  headers.set("authorization", `Bearer ${token}`);
  return headers;
}

export function sanitizeProxyResponseHeaders(headers) {
  const next = new Headers(headers);
  for (const name of STRIP_RESPONSE_HEADERS) next.delete(name);
  next.delete("authorization");
  next.delete("set-cookie");
  return next;
}

export function hasServiceBinding(env = {}) {
  return Boolean(env.VIDEO_ADAPTER && typeof env.VIDEO_ADAPTER.fetch === "function");
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function logProxy(event, details) {
  const safe = { ...details };
  delete safe.authorization;
  delete safe.token;
  delete safe.headers;
  console.log(`fpai-proxy ${event} ${JSON.stringify(safe)}`);
}

function looksLikeCloudflareHtml404(response) {
  const contentType = response.headers.get("content-type") || "";
  return response.status === 404 && contentType.includes("text/html");
}

export function createProxyRequest(request, env, studioAuthorized = false) {
  const target = buildAdapterTarget(env, request.url);
  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  const headers = buildProxyHeaders(request, env.FPAI_CONTROL_TOKEN);
  if (studioAuthorized) headers.set("x-fpai-verified-studio-access", "1");
  const init = {
    method,
    headers,
    redirect: "manual",
  };
  if (hasBody) {
    init.body = request.body;
    init.duplex = "half";
  }
  return { target, proxyRequest: new Request(target, init) };
}

async function proxyToAdapter(request, env, verified = false) {
  if (!env.FPAI_CONTROL_TOKEN) {
    logProxy("error", { reason: "missing-frontend-control-token" });
    return jsonResponse({ error: "FPAI_CONTROL_TOKEN is not configured on the frontend Worker." }, 503);
  }

  const via = hasServiceBinding(env) ? "service-binding" : "http";
  // The browser cannot supply this marker; only a verified Access assertion adds it.
  const { target, proxyRequest } = createProxyRequest(request, env, verified);

  logProxy("request", {
    method: request.method,
    sourcePath: new URL(request.url).pathname,
    target,
    via,
    tokenConfigured: true,
  });

  try {
    const fetcher = via === "service-binding" ? env.VIDEO_ADAPTER : globalThis;
    const response = await fetcher.fetch(proxyRequest);
    logProxy("response", {
      target,
      via,
      status: response.status,
      contentType: response.headers.get("content-type"),
    });

    if (looksLikeCloudflareHtml404(response)) {
      logProxy("error", {
        target,
        via,
        status: response.status,
        reason: "adapter-html-404",
      });
      return jsonResponse({
        error: "Video adapter proxy received HTML 404 instead of JSON. Same-zone workers.dev fetch cannot reach the adapter; deploy with the VIDEO_ADAPTER service binding.",
        target,
        via,
      }, 502);
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: sanitizeProxyResponseHeaders(response.headers),
    });
  } catch (error) {
    logProxy("error", {
      target,
      via,
      reason: "proxy-fetch-failed",
      message: String(error?.message || error),
    });
    return jsonResponse({
      error: "Video adapter proxy failed.",
      target,
      via,
    }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && request.headers.get("origin") && request.headers.get("origin") !== url.origin) return jsonResponse({ error: "Cross-origin writes are blocked." }, 403);

    // Only this dedicated Cloudflare Access path can grant paid Happy Wan access.
    if (url.pathname.startsWith("/happy-wan/")) {
      const upstream = url.pathname.slice("/happy-wan".length);
      const isRenderApi = /^\/api\/(?:renderers|renders(?:\/[a-f0-9-]{36}(?:\/(?:asset|cancel|recover))?)?|higgsfield\/probe)$/.test(upstream);
      const isPage = upstream === "/create" && ["GET", "HEAD"].includes(request.method);
      if (!isRenderApi && !isPage) return jsonResponse({ error: "Not found." }, 404);
      if (!await authorizeStudio(request, { ...env, ACCESS_AUD: env.HAPPY_WAN_ACCESS_AUD }))
        return jsonResponse({ error: "Owner sign-in is required for Happy Wan." }, 403);
      url.pathname = isPage ? "/" : upstream;
      if (isPage) return env.ASSETS.fetch(new Request(url, request));
      return proxyToAdapter(new Request(url, request), env, true);
    }

    if (isProxyPath(url.pathname)) {
      return proxyToAdapter(request, env);
    }

    if (!env.ASSETS || typeof env.ASSETS.fetch !== "function") {
      return jsonResponse({ error: "Frontend assets binding is not configured." }, 500);
    }

    return env.ASSETS.fetch(request);
  },
};

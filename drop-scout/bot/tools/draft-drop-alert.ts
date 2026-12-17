import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

export default defineTool({
  description: prompt`
    Build a Slack-ready drop alert skeleton from confirmed facts only.
    Call after list-drops or watchlist. Do not invent a time, SKU, or URL.
  `,
  execution: "agent",
  inputSchema: z.object({
    name: z.string(),
    brand: z.string(),
    sku: z.string().optional(),
    dropsAt: z.string().optional(),
    heat: z.number().optional(),
    method: z.enum(["draw", "fcfs", "members", "calendar"]),
    officialUrl: z.string(),
    watchlisted: z.boolean().optional(),
    fixture: z.boolean().optional(),
  }),
  script: `#!/usr/bin/env python3
import json
import sys

inp = json.load(sys.stdin)
name = inp.get("name", "")
brand = inp.get("brand", "")
method = inp.get("method", "calendar")
url = inp.get("officialUrl", "")
lines = [f"*{brand} — {name}*"]
sku = inp.get("sku")
if sku:
    lines.append(f"SKU: {sku}")
heat = inp.get("heat")
if heat is not None:
    lines.append(f"Heat: {heat}/10")
drops_at = inp.get("dropsAt")
if drops_at:
    lines.append(f"Window: {drops_at} (confirm on the retailer page)")
else:
    lines.append("Window: check the official calendar — no confirmed time in catalog")
method_label = {
    "draw": "Official draw / raffle only",
    "fcfs": "Official FCFS — account, size, and payment must already be saved",
    "members": "Members / Exclusive Access on the official app",
    "calendar": "Watch the official calendar",
}.get(method, method)
lines.append(method_label)
if inp.get("watchlisted"):
    lines.append("On your watchlist")
if inp.get("fixture"):
    lines.append("_Catalog sample — confirm live details before you enter._")
lines.append(f"Enter here: {url}")
out = {
    "title": f"Drop alert: {name}",
    "lines": lines,
    "cta": url,
    "method": method,
}
print(json.dumps(out))
`,
});

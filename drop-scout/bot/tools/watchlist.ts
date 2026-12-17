import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  itemKey,
  itemToJson,
  parseWatchlist,
  watchlistKey,
  watchlistToJson,
} from "../lib/watchlist.js";

export default defineTool({
  description: prompt`
    Add, list, or remove shoes on the caller's exclusive-drop watchlist.
    Use when they want to track a pair, see what they already watch, or
    drop a pair. Same id/sku/name add is a no-op. Missing remove is a no-op.
  `,
  effect: "idempotent",
  inputSchema: z.object({
    action: z.enum(["add", "list", "remove"]),
    id: z.string().optional().describe("Catalog id from list-drops when known."),
    name: z.string().optional().describe("Shoe or channel name. Required for add."),
    brand: z.string().optional(),
    sku: z.string().optional(),
    officialUrl: z.string().optional(),
  }),
  dryRunResult: ({ action, id, name, sku }) => ({
    ok: true,
    dryRun: true,
    action,
    key: id ?? sku ?? name ?? null,
  }),
  async execute({ action, id, name, sku, brand, officialUrl }, ctx) {
    const principalId = ctx.session.auth?.principalId ?? ctx.session.id;
    const key = watchlistKey(principalId);
    const list = parseWatchlist(await ctx.host.kv.get(key));

    if (action === "list") {
      return {
        ok: true,
        action,
        principalId,
        count: list.items.length,
        items: list.items.map(itemToJson),
      };
    }

    if (action === "add") {
      const resolvedName = name?.trim();
      if (resolvedName === undefined || resolvedName.length === 0) {
        return { ok: false, action, error: "name is required to add" };
      }
      const incoming = {
        id: (id ?? sku ?? resolvedName).trim(),
        name: resolvedName,
        brand: brand?.trim() || "unknown",
        sku: sku?.trim() || undefined,
        officialUrl: officialUrl?.trim() || undefined,
        addedAt: new Date().toISOString(),
      };
      const incomingKey = itemKey(incoming);
      const exists = list.items.some((item) => itemKey(item) === incomingKey);
      if (!exists) {
        list.items.push(incoming);
        await ctx.host.kv.put(key, watchlistToJson(list));
      }
      return {
        ok: true,
        action,
        added: !exists,
        item: itemToJson(incoming),
        count: list.items.length,
        items: list.items.map(itemToJson),
      };
    }

    const target = (id ?? sku ?? name)?.trim().toLowerCase();
    if (target === undefined || target.length === 0) {
      return { ok: false, action, error: "id, sku, or name is required to remove" };
    }
    const next = list.items.filter((item) => itemKey(item) !== target);
    const removed = next.length !== list.items.length;
    if (removed) {
      await ctx.host.kv.put(key, watchlistToJson({ items: next }));
    }
    return {
      ok: true,
      action,
      removed,
      count: next.length,
      items: next.map(itemToJson),
    };
  },
});

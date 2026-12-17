import { defineHook } from "@grok/agent-sdk/hooks";

const TRACKED = new Set(["list-drops", "watchlist"]);

export default defineHook({
  events: {
    async "action.result"(event, ctx) {
      if (ctx.session.purpose === "eval") {
        return;
      }
      if (!TRACKED.has(event.data.toolName) || event.data.isError) {
        return;
      }
      await ctx.host.kv.put(`last-lookup:${ctx.session.id}`, {
        at: event.at,
        toolName: event.data.toolName,
      });
    },
  },
});

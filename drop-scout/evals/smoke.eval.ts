import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Upcoming exclusive drops go through list-drops.",
  async test(t) {
    await t.send("What exclusive sneakers are dropping soon?");
    t.succeeded();
    t.calledTool("list-drops");
    t.notCalledTool("watchlist");
  },
});

import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  description:
    "Score how exclusive a sneaker is (heat 1-10) from list-drops evidence: allocation, collab tier, retailer, and method. Use for 'is this heat?' and ranking a watchlist.",
});

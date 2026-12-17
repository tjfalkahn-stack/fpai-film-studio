import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { dropToJson, filterDrops } from "../lib/calendar.js";

export default defineTool({
  description: prompt`
    List exclusive sneaker drop channels, heat silhouettes, and upcoming
    catalog windows. Call this before answering what is dropping, what is
    heat, or where to enter. Times and SKUs in fixture rows must be
    confirmed on the officialUrl. Never invent a confirmed drop time.
  `,
  effect: "read",
  inputSchema: z.object({
    query: z
      .string()
      .optional()
      .describe("Brand, silhouette, retailer, or SKU fragment."),
    kind: z
      .enum(["channel", "heat", "fixture"])
      .optional()
      .describe("Limit to official channels, heat board, or dated catalog samples."),
    minHeat: z
      .number()
      .min(1)
      .max(10)
      .optional()
      .describe("Minimum heat 1-10. Default 0 (no floor)."),
    windowDays: z
      .number()
      .min(1)
      .max(90)
      .optional()
      .describe("For dated fixture rows, keep drops in the next N days. Default 21."),
  }),
  async execute({ query, kind, minHeat, windowDays }) {
    const drops = filterDrops({ query, kind, minHeat, windowDays });
    return {
      source: "drop-scout-calendar",
      generatedAt: new Date().toISOString(),
      confirmOnRetailer: true,
      count: drops.length,
      drops: drops.map(dropToJson),
    };
  },
});

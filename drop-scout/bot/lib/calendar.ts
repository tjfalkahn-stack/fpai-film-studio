/** Curated exclusive-drop catalog. Confirm every time and URL on the retailer page. */

export type DropMethod = "draw" | "fcfs" | "members" | "calendar";

export type DropKind = "channel" | "heat" | "fixture";

export type Drop = {
  id: string;
  kind: DropKind;
  name: string;
  brand: string;
  sku?: string;
  silhouette?: string;
  heat: number;
  method: DropMethod;
  officialUrl: string;
  retailers: string[];
  dropsAt?: string;
  region: string;
  notes: string;
};

export const DROPS: Drop[] = [
  {
    id: "nike-snkrs",
    kind: "channel",
    name: "Nike SNKRS / Nike App launches",
    brand: "Nike",
    heat: 9,
    method: "draw",
    officialUrl: "https://www.nike.com/launch",
    retailers: ["SNKRS", "Nike App"],
    region: "US",
    notes:
      "Primary exclusive Nike and Jordan drops. Draws, Exclusive Access, and FCFS launches post here first.",
  },
  {
    id: "nike-snkrs-ea",
    kind: "channel",
    name: "SNKRS Exclusive Access",
    brand: "Nike",
    heat: 10,
    method: "members",
    officialUrl: "https://www.nike.com/launch",
    retailers: ["SNKRS"],
    region: "US",
    notes:
      "Invite-only member drops. Keep size, payment, and address current on the Nike account that actually shops.",
  },
  {
    id: "adidas-confirmed",
    kind: "channel",
    name: "adidas Confirmed",
    brand: "adidas",
    heat: 8,
    method: "draw",
    officialUrl: "https://www.adidas.com/us/confirmed",
    retailers: ["Confirmed"],
    region: "US",
    notes: "Official adidas draws and Shock Drops. Enter only through Confirmed or adidas.com.",
  },
  {
    id: "end-launches",
    kind: "channel",
    name: "END. Launches",
    brand: "Multi",
    heat: 8,
    method: "draw",
    officialUrl: "https://www.endclothing.com/us/launch-calendar",
    retailers: ["END."],
    region: "US / UK",
    notes: "Boutique draws for Nike, Jordan, New Balance, and collabs. One entry per account.",
  },
  {
    id: "sns-raffles",
    kind: "channel",
    name: "Sneakersnstuff raffles",
    brand: "Multi",
    heat: 8,
    method: "draw",
    officialUrl: "https://www.sneakersnstuff.com/en/release-info",
    retailers: ["SNS"],
    region: "EU / US",
    notes: "Timed raffles. Confirm close time on the SNS release page before you enter.",
  },
  {
    id: "kith",
    kind: "channel",
    name: "Kith drops",
    brand: "Kith",
    heat: 8,
    method: "fcfs",
    officialUrl: "https://kith.com",
    retailers: ["Kith"],
    region: "US",
    notes: "FCFS site drops plus in-store. Account and checkout details must already be saved.",
  },
  {
    id: "concepts",
    kind: "channel",
    name: "Concepts raffles",
    brand: "Multi",
    heat: 9,
    method: "draw",
    officialUrl: "https://cncpts.com",
    retailers: ["Concepts"],
    region: "US",
    notes: "High-heat boutique raffles, often Nike SB and collabs.",
  },
  {
    id: "union-la",
    kind: "channel",
    name: "Union Los Angeles",
    brand: "Multi",
    heat: 9,
    method: "draw",
    officialUrl: "https://store.unionlosangeles.com",
    retailers: ["Union"],
    region: "US",
    notes: "Jordan and boutique exclusives. Follow Union's own draw posts; do not use unofficial queues.",
  },
  {
    id: "heat-jordan-1-collab",
    kind: "heat",
    name: "Jordan 1 High collaborations",
    brand: "Jordan",
    silhouette: "Air Jordan 1 High",
    heat: 10,
    method: "draw",
    officialUrl: "https://www.nike.com/launch",
    retailers: ["SNKRS", "END.", "Union", "Kith"],
    region: "Global",
    notes:
      "Highest heat silhouette. Expect SNKRS draws plus boutique raffles. Enter every official draw; skip unofficial telegram/discord queues.",
  },
  {
    id: "heat-sb-dunk",
    kind: "heat",
    name: "Nike SB Dunk limited colorways",
    brand: "Nike SB",
    silhouette: "Dunk Low / High SB",
    heat: 9,
    method: "draw",
    officialUrl: "https://www.nike.com/launch",
    retailers: ["SNKRS", "Concepts", "skate shops"],
    region: "US",
    notes: "Skate-shop raffles plus SNKRS. Local shop draws are often the real exclusive path.",
  },
  {
    id: "heat-nb-made",
    kind: "heat",
    name: "New Balance Made in USA limited",
    brand: "New Balance",
    silhouette: "990 / 991 / 992 / 993",
    heat: 8,
    method: "fcfs",
    officialUrl: "https://www.newbalance.com",
    retailers: ["New Balance", "END.", "Kith"],
    region: "US",
    notes: "Short FCFS windows on NB.com and boutiques. Saved size and payment matter more than speed hacks.",
  },
  {
    id: "heat-travis-fragment-collab-tier",
    kind: "heat",
    name: "A-tier collab (Travis, Union, Fragment, Off-White lineage)",
    brand: "Multi",
    heat: 10,
    method: "draw",
    officialUrl: "https://www.nike.com/launch",
    retailers: ["SNKRS", "END.", "SNS", "Union"],
    region: "Global",
    notes:
      "Treat any named A-tier collab as max heat. Official draws only. Multiple accounts or queue-bypass tools are out of scope.",
  },
  {
    id: "fixture-jordan-1-watch",
    kind: "fixture",
    name: "Jordan 1 High OG — confirm on SNKRS",
    brand: "Jordan",
    sku: "WATCH-AJ1-HIGH",
    silhouette: "Air Jordan 1 High",
    heat: 9,
    method: "draw",
    officialUrl: "https://www.nike.com/launch",
    retailers: ["SNKRS"],
    dropsAt: "2026-12-19T10:00:00-06:00",
    region: "US",
    notes:
      "Catalog sample for upcoming Jordan 1 heat. Confirm the live SKU, time, and draw vs FCFS on SNKRS before you enter.",
  },
  {
    id: "fixture-sb-dunk-watch",
    kind: "fixture",
    name: "Nike SB Dunk — boutique raffle window",
    brand: "Nike SB",
    sku: "WATCH-SB-DUNK",
    silhouette: "Dunk Low SB",
    heat: 9,
    method: "draw",
    officialUrl: "https://cncpts.com",
    retailers: ["Concepts", "skate shops"],
    dropsAt: "2026-12-20T11:00:00-06:00",
    region: "US",
    notes:
      "Catalog sample for SB heat. Confirm the live raffle on the shop page. Do not use unofficial entry bots.",
  },
  {
    id: "fixture-nb-990-watch",
    kind: "fixture",
    name: "New Balance 990v6 Made — site drop",
    brand: "New Balance",
    sku: "WATCH-990V6",
    silhouette: "990v6",
    heat: 7,
    method: "fcfs",
    officialUrl: "https://www.newbalance.com",
    retailers: ["New Balance"],
    dropsAt: "2027-01-08T10:00:00-06:00",
    region: "US",
    notes:
      "Catalog sample for NB Made FCFS. Confirm the live colorway and time on newbalance.com.",
  },
];

export function dropToJson(drop: Drop): Record<string, string | number | boolean | string[]> {
  const row: Record<string, string | number | boolean | string[]> = {
    id: drop.id,
    kind: drop.kind,
    name: drop.name,
    brand: drop.brand,
    heat: drop.heat,
    method: drop.method,
    officialUrl: drop.officialUrl,
    retailers: drop.retailers,
    region: drop.region,
    notes: drop.notes,
  };
  if (drop.sku !== undefined) {
    row.sku = drop.sku;
  }
  if (drop.silhouette !== undefined) {
    row.silhouette = drop.silhouette;
  }
  if (drop.dropsAt !== undefined) {
    row.dropsAt = drop.dropsAt;
  }
  return row;
}

export function filterDrops(input: {
  query?: string;
  kind?: DropKind;
  minHeat?: number;
  windowDays?: number;
  nowMs?: number;
}): Drop[] {
  const nowMs = input.nowMs ?? Date.now();
  const windowDays = input.windowDays ?? 21;
  const windowEnd = nowMs + windowDays * 24 * 60 * 60 * 1000;
  const query = input.query?.trim().toLowerCase();
  const minHeat = input.minHeat ?? 0;

  return DROPS.filter((drop) => {
    if (input.kind !== undefined && drop.kind !== input.kind) {
      return false;
    }
    if (drop.heat < minHeat) {
      return false;
    }
    if (drop.dropsAt !== undefined) {
      const at = Date.parse(drop.dropsAt);
      if (Number.isNaN(at) || at < nowMs || at > windowEnd) {
        return false;
      }
    }
    if (query === undefined || query.length === 0) {
      return true;
    }
    const hay = [
      drop.name,
      drop.brand,
      drop.sku,
      drop.silhouette,
      drop.notes,
      ...drop.retailers,
    ]
      .filter((part): part is string => part !== undefined)
      .join(" ")
      .toLowerCase();
    return hay.includes(query);
  });
}

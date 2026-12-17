export const WATCHLIST_PREFIX = "watchlist:";

export type WatchItem = {
  id: string;
  name: string;
  brand: string;
  sku?: string;
  officialUrl?: string;
  addedAt: string;
};

export type Watchlist = {
  items: WatchItem[];
};

export function watchlistKey(principalId: string): string {
  return `${WATCHLIST_PREFIX}${principalId}`;
}

export function parseWatchlist(value: unknown): Watchlist {
  if (value === undefined || value === null) {
    return { items: [] };
  }
  if (typeof value !== "object" || Array.isArray(value)) {
    return { items: [] };
  }
  const items = (value as { items?: unknown }).items;
  if (!Array.isArray(items)) {
    return { items: [] };
  }
  const parsed: WatchItem[] = [];
  for (const item of items) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      continue;
    }
    const row = item as Record<string, unknown>;
    if (typeof row.id !== "string" || typeof row.name !== "string") {
      continue;
    }
    if (typeof row.brand !== "string" || typeof row.addedAt !== "string") {
      continue;
    }
    parsed.push({
      id: row.id,
      name: row.name,
      brand: row.brand,
      sku: typeof row.sku === "string" ? row.sku : undefined,
      officialUrl: typeof row.officialUrl === "string" ? row.officialUrl : undefined,
      addedAt: row.addedAt,
    });
  }
  return { items: parsed };
}

export function itemKey(item: { id?: string; sku?: string; name: string }): string {
  return (item.id ?? item.sku ?? item.name).trim().toLowerCase();
}

export function itemToJson(item: WatchItem): Record<string, string> {
  const row: Record<string, string> = {
    id: item.id,
    name: item.name,
    brand: item.brand,
    addedAt: item.addedAt,
  };
  if (item.sku !== undefined) {
    row.sku = item.sku;
  }
  if (item.officialUrl !== undefined) {
    row.officialUrl = item.officialUrl;
  }
  return row;
}

export function watchlistToJson(list: Watchlist): { items: Record<string, string>[] } {
  return { items: list.items.map(itemToJson) };
}

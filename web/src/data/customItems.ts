/** A personal item the user always packs, managed from the My Items screen. */
export interface CustomItem {
  id: string;
  label: string;
  /** Which trip type(s) this item belongs to, or "all" for every list. */
  tripId: "all" | "beach" | "camping" | "overseas" | "business";
  createdAt: number;
}

const STORAGE_KEY = "packgo_custom_items_v1";

export function loadCustomItems(): CustomItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as CustomItem[];
    }
  } catch {
    // ignore corrupt data
  }
  return [];
}

export function saveCustomItems(items: CustomItem[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export const TRIP_OPTIONS: { id: CustomItem["tripId"]; label: string; icon: string }[] = [
  { id: "all", label: "All trips", icon: "🌍" },
  { id: "beach", label: "Beach", icon: "🏖️" },
  { id: "camping", label: "Camping", icon: "🏕️" },
  { id: "overseas", label: "Overseas", icon: "✈️" },
  { id: "business", label: "Business", icon: "💼" },
];

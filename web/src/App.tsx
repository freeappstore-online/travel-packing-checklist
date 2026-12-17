import { useState, useEffect } from "react";
import { Shell } from "./components/Shell";
import { ChecklistView } from "./components/ChecklistView";
import { MyItemsScreen } from "./screens/MyItemsScreen";
import { buildDefaultLists } from "./data/defaultLists";
import { loadCustomItems, saveCustomItems } from "./data/customItems";
import type { TripList, ItemState } from "./data/defaultLists";
import type { CustomItem } from "./data/customItems";

const LISTS_KEY = "packgo_lists_v1";
const CUSTOM_CHECKED_KEY = "packgo_custom_checked_v1";

const NAV_ITEMS = [
  { id: "beach", label: "Beach", icon: "🏖️" },
  { id: "camping", label: "Camping", icon: "🏕️" },
  { id: "overseas", label: "Overseas", icon: "✈️" },
  { id: "business", label: "Business", icon: "💼" },
  { id: "myitems", label: "My Items", icon: "⭐" },
];

/** Migrate a saved list: convert legacy `checked: boolean` to `state` */
function migrateLists(lists: TripList[]): TripList[] {
  return lists.map((list) => ({
    ...list,
    categories: list.categories.map((cat) => ({
      ...cat,
      items: cat.items.map((item) => {
        if (!item.state) {
          return { ...item, state: (item.checked ? "checked" : "unchecked") as ItemState };
        }
        return item;
      }),
    })),
  }));
}

function loadLists(): TripList[] {
  try {
    const raw = localStorage.getItem(LISTS_KEY);
    if (raw) return migrateLists(JSON.parse(raw) as TripList[]);
  } catch {
    // ignore
  }
  return buildDefaultLists();
}

/** Migrate legacy boolean customChecked map to ItemState map */
function loadCustomStates(): Record<string, ItemState> {
  try {
    const raw = localStorage.getItem(CUSTOM_CHECKED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, boolean | ItemState>;
      const result: Record<string, ItemState> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (v === true) result[k] = "checked";
        else if (v === false) result[k] = "unchecked";
        else result[k] = v as ItemState;
      }
      return result;
    }
  } catch {
    // ignore
  }
  return {};
}

export default function App() {
  const [lists, setLists] = useState<TripList[]>(loadLists);
  const [activeId, setActiveId] = useState<string>("beach");
  const [customItems, setCustomItems] = useState<CustomItem[]>(loadCustomItems);
  const [customStates, setCustomStates] = useState<Record<string, ItemState>>(loadCustomStates);

  useEffect(() => {
    localStorage.setItem(LISTS_KEY, JSON.stringify(lists));
  }, [lists]);

  useEffect(() => {
    saveCustomItems(customItems);
  }, [customItems]);

  useEffect(() => {
    localStorage.setItem(CUSTOM_CHECKED_KEY, JSON.stringify(customStates));
  }, [customStates]);

  function handleListChange(updated: TripList) {
    setLists((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  }

  function handleCustomStateChange(id: string, state: ItemState) {
    setCustomStates((prev) => ({ ...prev, [id]: state }));
  }

  /** Items that apply to a given trip: those tagged for that trip OR tagged "all" */
  function itemsForTrip(tripId: string): CustomItem[] {
    return customItems.filter((i) => i.tripId === tripId || i.tripId === "all");
  }

  const tripIds = ["beach", "camping", "overseas", "business"] as const;
  const isTripScreen = (tripIds as readonly string[]).includes(activeId);
  const activeList = lists.find((l) => l.id === activeId);

  return (
    <Shell navItems={NAV_ITEMS} activeNav={activeId} onNavChange={setActiveId}>
      {activeId === "myitems" ? (
        <MyItemsScreen items={customItems} onChange={setCustomItems} />
      ) : isTripScreen && activeList ? (
        <ChecklistView
          list={activeList}
          onChange={handleListChange}
          customItems={itemsForTrip(activeId)}
          customStates={customStates}
          onCustomStateChange={handleCustomStateChange}
        />
      ) : null}
    </Shell>
  );
}

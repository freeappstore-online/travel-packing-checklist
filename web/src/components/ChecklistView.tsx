import { useState, useRef } from "react";
import type { TripList, CheckItem, ItemState } from "../data/defaultLists";
import type { CustomItem } from "../data/customItems";

interface ChecklistViewProps {
  list: TripList;
  onChange: (updated: TripList) => void;
  /** Personal items from My Items screen that apply to this trip type */
  customItems: CustomItem[];
  /** Three-state for custom items (keyed by CustomItem.id) */
  customStates: Record<string, ItemState>;
  onCustomStateChange: (id: string, state: ItemState) => void;
}

/** unchecked → checked → skipped → unchecked */
function nextState(current: ItemState): ItemState {
  if (current === "unchecked") return "checked";
  if (current === "checked") return "skipped";
  return "unchecked";
}

/** Visual config for each state */
const STATE_CONFIG: Record<
  ItemState,
  { label: string; boxBg: string; boxBorder: string; textStyle: React.CSSProperties; icon: React.ReactNode }
> = {
  unchecked: {
    label: "Mark as taking",
    boxBg: "transparent",
    boxBorder: "var(--line-strong)",
    textStyle: {},
    icon: null,
  },
  checked: {
    label: "Mark as not taking",
    boxBg: "TRIP_COLOR",   // replaced at render time
    boxBorder: "TRIP_COLOR",
    textStyle: { opacity: 0.6, textDecoration: "line-through" },
    icon: (
      <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
        <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  skipped: {
    label: "Clear",
    boxBg: "transparent",
    boxBorder: "var(--error)",
    textStyle: { opacity: 0.45, textDecoration: "line-through" },
    icon: (
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
        <path d="M2 2L8 8M8 2L2 8" stroke="var(--error)" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
};

/** A single item row — works for both standard and custom items */
function ItemRow({
  label,
  state,
  isCustom,
  tripColor,
  onToggle,
  onDelete,
}: {
  label: string;
  state: ItemState;
  isCustom?: boolean;
  tripColor: string;
  onToggle: () => void;
  onDelete?: () => void;
}) {
  const cfg = STATE_CONFIG[state];
  const boxBg = cfg.boxBg === "TRIP_COLOR" ? tripColor : cfg.boxBg;
  const boxBorder = cfg.boxBorder === "TRIP_COLOR" ? tripColor : cfg.boxBorder;

  return (
    <div
      className="flex items-center gap-3 px-4 py-2.5 group"
      style={{ background: state === "checked" ? "var(--panel)" : "var(--paper)" }}
    >
      {/* Three-state toggle button */}
      <button
        onClick={onToggle}
        className="shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all"
        style={{ borderColor: boxBorder, background: boxBg }}
        aria-label={`${cfg.label}: ${label}`}
        title={cfg.label}
      >
        {cfg.icon}
      </button>

      {/* Label */}
      <span
        className="flex-1 text-sm transition-all"
        style={{ color: "var(--ink)", ...cfg.textStyle }}
      >
        {label}
        {isCustom && (
          <span
            className="ml-1.5 text-xs px-1.5 py-0.5 rounded-full"
            style={{ background: "var(--line)", color: "var(--muted)" }}
          >
            custom
          </span>
        )}
      </span>

      {/* State badge */}
      {state === "skipped" && (
        <span className="text-xs px-2 py-0.5 rounded-full shrink-0"
          style={{ background: "color-mix(in srgb, var(--error) 12%, transparent)", color: "var(--error)" }}>
          skipping
        </span>
      )}

      {/* Delete button (custom items only) */}
      {onDelete && (
        <button
          onClick={onDelete}
          className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-xs px-1.5 py-0.5 rounded transition-opacity"
          style={{ color: "var(--error)" }}
          aria-label={`Delete ${label}`}
        >
          ✕
        </button>
      )}
    </div>
  );
}

export function ChecklistView({
  list,
  onChange,
  customItems,
  customStates,
  onCustomStateChange,
}: ChecklistViewProps) {
  const [newItemText, setNewItemText] = useState<Record<string, string>>({});
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(list.categories.map((c) => [c.id, true]))
  );
  const [myItemsExpanded, setMyItemsExpanded] = useState(true);
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Progress: checked = taking it. Skipped items don't count against you.
  const listItems = list.categories.flatMap((c) => c.items);
  const listActive = listItems.filter((i) => i.state !== "skipped");
  const listChecked = listItems.filter((i) => i.state === "checked").length;

  const myActive = customItems.filter((i) => (customStates[i.id] ?? "unchecked") !== "skipped");
  const myChecked = customItems.filter((i) => (customStates[i.id] ?? "unchecked") === "checked").length;

  const totalActive = listActive.length + myActive.length;
  const totalChecked = listChecked + myChecked;
  const progress = totalActive === 0 ? 0 : Math.round((totalChecked / totalActive) * 100);
  const allDone = totalActive > 0 && totalChecked === totalActive;

  function cycleItem(catId: string, itemId: string) {
    onChange({
      ...list,
      categories: list.categories.map((cat) =>
        cat.id !== catId
          ? cat
          : {
              ...cat,
              items: cat.items.map((item) =>
                item.id !== itemId ? item : { ...item, state: nextState(item.state ?? "unchecked") }
              ),
            }
      ),
    });
  }

  function toggleCategory(catId: string) {
    setExpandedCats((prev) => ({ ...prev, [catId]: !prev[catId] }));
  }

  function checkAllInCategory(catId: string, toState: ItemState) {
    onChange({
      ...list,
      categories: list.categories.map((cat) =>
        cat.id !== catId
          ? cat
          : { ...cat, items: cat.items.map((item) => ({ ...item, state: toState })) }
      ),
    });
  }

  function checkAllMyItems(toState: ItemState) {
    customItems.forEach((item) => onCustomStateChange(item.id, toState));
  }

  function addItem(catId: string) {
    const text = (newItemText[catId] || "").trim();
    if (!text) return;
    const newItem: CheckItem = { id: crypto.randomUUID(), label: text, state: "unchecked", custom: true };
    onChange({
      ...list,
      categories: list.categories.map((cat) =>
        cat.id !== catId ? cat : { ...cat, items: [...cat.items, newItem] }
      ),
    });
    setNewItemText((prev) => ({ ...prev, [catId]: "" }));
    setAddingTo(null);
  }

  function deleteItem(catId: string, itemId: string) {
    onChange({
      ...list,
      categories: list.categories.map((cat) =>
        cat.id !== catId
          ? cat
          : { ...cat, items: cat.items.filter((item) => item.id !== itemId) }
      ),
    });
  }

  function resetAll() {
    if (!confirm("Reset all items in this list?")) return;
    onChange({
      ...list,
      categories: list.categories.map((cat) => ({
        ...cat,
        items: cat.items.map((item) => ({ ...item, state: "unchecked" as ItemState })),
      })),
    });
    customItems.forEach((item) => onCustomStateChange(item.id, "unchecked"));
  }

  const myItemsAllChecked =
    customItems.length > 0 &&
    customItems.every((i) => (customStates[i.id] ?? "unchecked") === "checked");

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-5 gap-4">
        <div>
          <h1
            className="text-3xl font-bold flex items-center gap-3"
            style={{ fontFamily: "Fraunces, serif", color: "var(--ink)" }}
          >
            <span>{list.icon}</span>
            {list.name} Trip
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {list.description}
          </p>
        </div>
        <button
          onClick={resetAll}
          className="shrink-0 text-xs px-3 py-1.5 rounded-lg border transition-colors hover:opacity-80"
          style={{ borderColor: "var(--line)", color: "var(--muted)" }}
        >
          Reset
        </button>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mb-5 flex-wrap">
        <span className="text-xs font-medium" style={{ color: "var(--muted)" }}>Tap to cycle:</span>
        <span className="flex items-center gap-1.5 text-xs" style={{ color: "var(--muted)" }}>
          <span className="w-4 h-4 rounded border-2 inline-block" style={{ borderColor: "var(--line-strong)" }} />
          Undecided
        </span>
        <span className="flex items-center gap-1.5 text-xs" style={{ color: "var(--muted)" }}>
          <span className="w-4 h-4 rounded border-2 inline-flex items-center justify-center" style={{ borderColor: list.color, background: list.color }}>
            <svg width="8" height="6" viewBox="0 0 10 8" fill="none"><path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          Taking it
        </span>
        <span className="flex items-center gap-1.5 text-xs" style={{ color: "var(--muted)" }}>
          <span className="w-4 h-4 rounded border-2 inline-flex items-center justify-center" style={{ borderColor: "var(--error)" }}>
            <svg width="8" height="8" viewBox="0 0 10 10" fill="none"><path d="M2 2L8 8M8 2L2 8" stroke="var(--error)" strokeWidth="2" strokeLinecap="round" /></svg>
          </span>
          Not taking it
        </span>
      </div>

      {/* Progress */}
      <div className="rounded-2xl p-4 mb-6 flex items-center gap-4" style={{ background: "var(--panel)" }}>
        <div className="flex-1">
          <div className="flex justify-between text-sm mb-1.5">
            <span style={{ color: "var(--ink)" }} className="font-medium">
              {allDone ? "All packed!" : "Packing progress"}
            </span>
            <span style={{ color: "var(--muted)" }}>
              {totalChecked} / {totalActive}
              {totalActive < (listItems.length + customItems.length) && (
                <span className="ml-1 text-xs" style={{ color: "var(--error)" }}>
                  ({(listItems.length + customItems.length) - totalActive} skipped)
                </span>
              )}
            </span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden" style={{ background: "var(--line)" }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${progress}%`, background: allDone ? "var(--success)" : list.color }}
            />
          </div>
        </div>
        <div
          className="text-2xl font-bold shrink-0"
          style={{ color: allDone ? "var(--success)" : list.color, fontFamily: "Fraunces, serif" }}
        >
          {progress}%
        </div>
      </div>

      {/* My Items section */}
      {customItems.length > 0 && (
        <div
          className="rounded-2xl overflow-hidden border mb-3"
          style={{ borderColor: "var(--accent)", background: "var(--paper)" }}
        >
          <div
            className="flex items-center gap-3 px-4 py-3 cursor-pointer select-none"
            style={{ background: "color-mix(in srgb, var(--accent) 8%, var(--panel))" }}
            onClick={() => setMyItemsExpanded((v) => !v)}
          >
            <span className="text-xl">⭐</span>
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-sm" style={{ color: "var(--ink)" }}>My Items</span>
              <span className="ml-2 text-xs" style={{ color: "var(--muted)" }}>
                {myChecked}/{myActive.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  checkAllMyItems(myItemsAllChecked ? "unchecked" : "checked");
                }}
                className="text-xs px-2 py-1 rounded-lg border transition-colors hover:opacity-80"
                style={{ borderColor: "var(--line)", color: "var(--muted)" }}
              >
                {myItemsAllChecked ? "Uncheck all" : "Check all"}
              </button>
              <span
                className="text-sm"
                style={{
                  color: "var(--muted)",
                  display: "inline-block",
                  transform: myItemsExpanded ? "rotate(0deg)" : "rotate(-90deg)",
                  transition: "transform 0.2s",
                }}
              >
                ▾
              </span>
            </div>
          </div>
          {myItemsExpanded && (
            <div className="divide-y" style={{ borderColor: "var(--line)" }}>
              {customItems.map((item) => (
                <ItemRow
                  key={item.id}
                  label={item.label}
                  state={customStates[item.id] ?? "unchecked"}
                  tripColor={list.color}
                  onToggle={() =>
                    onCustomStateChange(item.id, nextState(customStates[item.id] ?? "unchecked"))
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Standard categories */}
      <div className="space-y-3">
        {list.categories.map((cat) => {
          const catChecked = cat.items.filter((i) => i.state === "checked").length;
          const catActive = cat.items.filter((i) => i.state !== "skipped").length;
          const catDone = catActive > 0 && catChecked === catActive;
          const isExpanded = expandedCats[cat.id] ?? true;
          const isAdding = addingTo === cat.id;

          return (
            <div
              key={cat.id}
              className="rounded-2xl overflow-hidden border"
              style={{ borderColor: "var(--line)", background: "var(--paper)" }}
            >
              {/* Category header */}
              <div
                className="flex items-center gap-3 px-4 py-3 cursor-pointer select-none"
                style={{ background: "var(--panel)" }}
                onClick={() => toggleCategory(cat.id)}
              >
                <span className="text-xl">{cat.icon}</span>
                <div className="flex-1 min-w-0">
                  <span className="font-semibold text-sm" style={{ color: "var(--ink)" }}>
                    {cat.name}
                  </span>
                  <span className="ml-2 text-xs" style={{ color: "var(--muted)" }}>
                    {catChecked}/{catActive}
                    {catActive < cat.items.length && (
                      <span style={{ color: "var(--error)" }}>
                        {" "}({cat.items.length - catActive} skipped)
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {catDone && (
                    <span className="text-xs" style={{ color: "var(--success)" }}>Done</span>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      checkAllInCategory(cat.id, catDone ? "unchecked" : "checked");
                    }}
                    className="text-xs px-2 py-1 rounded-lg border transition-colors hover:opacity-80"
                    style={{ borderColor: "var(--line)", color: "var(--muted)" }}
                  >
                    {catDone ? "Uncheck all" : "Check all"}
                  </button>
                  <span
                    className="text-sm"
                    style={{
                      color: "var(--muted)",
                      display: "inline-block",
                      transform: isExpanded ? "rotate(0deg)" : "rotate(-90deg)",
                      transition: "transform 0.2s",
                    }}
                  >
                    ▾
                  </span>
                </div>
              </div>

              {/* Items */}
              {isExpanded && (
                <div className="divide-y" style={{ borderColor: "var(--line)" }}>
                  {cat.items.map((item) => (
                    <ItemRow
                      key={item.id}
                      label={item.label}
                      state={item.state ?? "unchecked"}
                      isCustom={item.custom}
                      tripColor={list.color}
                      onToggle={() => cycleItem(cat.id, item.id)}
                      onDelete={item.custom ? () => deleteItem(cat.id, item.id) : undefined}
                    />
                  ))}

                  {/* Add item row */}
                  {isAdding ? (
                    <div className="flex items-center gap-2 px-4 py-2.5">
                      <input
                        ref={inputRef}
                        type="text"
                        placeholder="Item name..."
                        value={newItemText[cat.id] || ""}
                        onChange={(e) =>
                          setNewItemText((prev) => ({ ...prev, [cat.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") addItem(cat.id);
                          if (e.key === "Escape") setAddingTo(null);
                        }}
                        autoFocus
                        className="flex-1 text-sm px-3 py-1.5 rounded-lg border outline-none"
                        style={{
                          borderColor: "var(--line-strong)",
                          background: "var(--paper)",
                          color: "var(--ink)",
                        }}
                      />
                      <button
                        onClick={() => addItem(cat.id)}
                        className="text-sm px-3 py-1.5 rounded-lg font-medium"
                        style={{ background: list.color, color: "#fff" }}
                      >
                        Add
                      </button>
                      <button
                        onClick={() => setAddingTo(null)}
                        className="text-sm px-2 py-1.5 rounded-lg"
                        style={{ color: "var(--muted)" }}
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setAddingTo(cat.id);
                        setTimeout(() => inputRef.current?.focus(), 50);
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm hover:opacity-80"
                      style={{ color: "var(--muted)" }}
                    >
                      + Add item
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-center text-xs" style={{ color: "var(--muted)" }}>
        Your list is saved automatically in your browser.
      </p>
    </div>
  );
}

import { useState, useRef, useEffect } from "react";
import type { CustomItem } from "../data/customItems";
import { TRIP_OPTIONS } from "../data/customItems";

interface MyItemsScreenProps {
  items: CustomItem[];
  onChange: (items: CustomItem[]) => void;
}

type EditingState = { id: string; label: string; tripId: CustomItem["tripId"] } | null;

export function MyItemsScreen({ items, onChange }: MyItemsScreenProps) {
  const [newLabel, setNewLabel] = useState("");
  const [newTripId, setNewTripId] = useState<CustomItem["tripId"]>("all");
  const [editing, setEditing] = useState<EditingState>(null);
  const [addError, setAddError] = useState("");
  const newInputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [editing?.id]);

  function handleAdd() {
    const label = newLabel.trim();
    if (!label) {
      setAddError("Please enter an item name.");
      newInputRef.current?.focus();
      return;
    }
    if (label.length > 80) {
      setAddError("Item name must be 80 characters or fewer.");
      return;
    }
    const duplicate = items.some(
      (i) => i.label.toLowerCase() === label.toLowerCase() && i.tripId === newTripId
    );
    if (duplicate) {
      setAddError("You already have this item for that trip type.");
      return;
    }
    const newItem: CustomItem = {
      id: crypto.randomUUID(),
      label,
      tripId: newTripId,
      createdAt: Date.now(),
    };
    onChange([...items, newItem]);
    setNewLabel("");
    setAddError("");
    newInputRef.current?.focus();
  }

  function handleDelete(id: string) {
    onChange(items.filter((i) => i.id !== id));
    if (editing?.id === id) setEditing(null);
  }

  function startEdit(item: CustomItem) {
    setEditing({ id: item.id, label: item.label, tripId: item.tripId });
  }

  function commitEdit() {
    if (!editing) return;
    const label = editing.label.trim();
    if (!label) return;
    onChange(
      items.map((i) =>
        i.id === editing.id ? { ...i, label, tripId: editing.tripId } : i
      )
    );
    setEditing(null);
  }

  function cancelEdit() {
    setEditing(null);
  }

  // Group items by tripId
  const groups = TRIP_OPTIONS.map((opt) => ({
    ...opt,
    items: items.filter((i) => i.tripId === opt.id),
  })).filter((g) => g.items.length > 0);

  const isEmpty = items.length === 0;

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto">
      <h1
        className="text-3xl font-bold mb-1"
        style={{ fontFamily: "Fraunces, serif", color: "var(--ink)" }}
      >
        My Items
      </h1>
      <p className="text-sm mb-8" style={{ color: "var(--muted)" }}>
        Personal items you frequently pack. They appear in a dedicated section on each matching checklist.
      </p>

      {/* Add form */}
      <div
        className="rounded-2xl p-5 mb-8 border"
        style={{ borderColor: "var(--line)", background: "var(--panel)" }}
      >
        <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--ink)" }}>
          Add a new item
        </h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            ref={newInputRef}
            type="text"
            placeholder="e.g. Neck pillow, Lucky socks..."
            value={newLabel}
            maxLength={80}
            onChange={(e) => {
              setNewLabel(e.target.value);
              if (addError) setAddError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleAdd();
            }}
            className="flex-1 text-sm px-3 py-2 rounded-xl border outline-none"
            style={{
              borderColor: addError ? "var(--error)" : "var(--line-strong)",
              background: "var(--paper)",
              color: "var(--ink)",
            }}
            aria-label="New item name"
            aria-describedby={addError ? "add-error" : undefined}
          />
          <select
            value={newTripId}
            onChange={(e) => setNewTripId(e.target.value as CustomItem["tripId"])}
            className="text-sm px-3 py-2 rounded-xl border outline-none"
            style={{
              borderColor: "var(--line-strong)",
              background: "var(--paper)",
              color: "var(--ink)",
            }}
            aria-label="Trip type"
          >
            {TRIP_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.icon} {opt.label}
              </option>
            ))}
          </select>
          <button
            onClick={handleAdd}
            className="text-sm px-4 py-2 rounded-xl font-semibold transition-opacity hover:opacity-90"
            style={{ background: "var(--accent)", color: "#fff" }}
          >
            Add
          </button>
        </div>
        {addError && (
          <p id="add-error" className="mt-2 text-xs" style={{ color: "var(--error)" }}>
            {addError}
          </p>
        )}
      </div>

      {/* Empty state */}
      {isEmpty && (
        <div
          className="rounded-2xl p-10 text-center border"
          style={{ borderColor: "var(--line)", background: "var(--panel)" }}
        >
          <div className="text-4xl mb-3">🎒</div>
          <p className="font-semibold mb-1" style={{ color: "var(--ink)" }}>
            No personal items yet
          </p>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Add items above — they'll appear in a "My Items" section on the matching checklists.
          </p>
        </div>
      )}

      {/* Grouped item list */}
      {!isEmpty && (
        <div className="space-y-4">
          {groups.map((group) => (
            <div
              key={group.id}
              className="rounded-2xl overflow-hidden border"
              style={{ borderColor: "var(--line)", background: "var(--paper)" }}
            >
              {/* Group header */}
              <div
                className="flex items-center gap-2 px-4 py-3"
                style={{ background: "var(--panel)" }}
              >
                <span className="text-lg">{group.icon}</span>
                <span className="text-sm font-semibold" style={{ color: "var(--ink)" }}>
                  {group.label}
                </span>
                <span className="text-xs ml-1" style={{ color: "var(--muted)" }}>
                  {group.items.length} item{group.items.length !== 1 ? "s" : ""}
                </span>
              </div>

              {/* Items */}
              <div className="divide-y" style={{ borderColor: "var(--line)" }}>
                {group.items.map((item) => {
                  const isEditing = editing?.id === item.id;
                  return (
                    <div key={item.id} className="px-4 py-2.5">
                      {isEditing ? (
                        /* Edit row */
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            ref={editInputRef}
                            type="text"
                            value={editing.label}
                            maxLength={80}
                            onChange={(e) =>
                              setEditing((prev) => prev && { ...prev, label: e.target.value })
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") commitEdit();
                              if (e.key === "Escape") cancelEdit();
                            }}
                            className="flex-1 text-sm px-3 py-1.5 rounded-lg border outline-none"
                            style={{
                              borderColor: "var(--accent)",
                              background: "var(--paper)",
                              color: "var(--ink)",
                            }}
                            aria-label="Edit item name"
                          />
                          <select
                            value={editing.tripId}
                            onChange={(e) =>
                              setEditing(
                                (prev) =>
                                  prev && { ...prev, tripId: e.target.value as CustomItem["tripId"] }
                              )
                            }
                            className="text-sm px-2 py-1.5 rounded-lg border outline-none"
                            style={{
                              borderColor: "var(--line-strong)",
                              background: "var(--paper)",
                              color: "var(--ink)",
                            }}
                            aria-label="Trip type"
                          >
                            {TRIP_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.icon} {opt.label}
                              </option>
                            ))}
                          </select>
                          <div className="flex gap-1">
                            <button
                              onClick={commitEdit}
                              className="text-xs px-3 py-1.5 rounded-lg font-semibold"
                              style={{ background: "var(--accent)", color: "#fff" }}
                            >
                              Save
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="text-xs px-3 py-1.5 rounded-lg border"
                              style={{ borderColor: "var(--line)", color: "var(--muted)" }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* View row */
                        <div className="flex items-center gap-3 group">
                          <span className="flex-1 text-sm" style={{ color: "var(--ink)" }}>
                            {item.label}
                          </span>
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                            <button
                              onClick={() => startEdit(item)}
                              className="text-xs px-2.5 py-1 rounded-lg border transition-colors hover:opacity-80"
                              style={{ borderColor: "var(--line)", color: "var(--muted)" }}
                              aria-label={`Edit ${item.label}`}
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="text-xs px-2.5 py-1 rounded-lg border transition-colors hover:opacity-80"
                              style={{ borderColor: "var(--line)", color: "var(--error)" }}
                              aria-label={`Delete ${item.label}`}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          <p className="text-center text-xs pt-2" style={{ color: "var(--muted)" }}>
            {items.length} personal item{items.length !== 1 ? "s" : ""} saved to this device
          </p>
        </div>
      )}
    </div>
  );
}

import { useMemo } from "preact/hooks";
import type { JSX } from "preact";
import { ROOM_TYPES, type RoomSpec } from "../../core";
import { Section, Segmented } from "../../ui";
import { roomsByAttention, type EditorStore } from "../store";
import { StepNav } from "./StepNav";

/**
 * Step 3, the room list of doc 06 step 5: the fast path to confirm OCR labels. Rooms without a
 * label or type come first; the order is fixed while the floor is shown, so rows don't jump.
 */
export function RoomsStep({ store }: { readonly store: EditorStore }): JSX.Element {
  const draft = store.draft.value;
  const floor = store.floor.value;
  const order = useMemo(
    () => (floor ? roomsByAttention(floor.rooms).map((r) => r.id) : []),
    [floor?.id, floor?.rooms.length],
  );
  if (!draft || !floor) return <p class="muted">Add a floor first.</p>;
  const byId = new Map(floor.rooms.map((r) => [r.id, r]));
  const rooms = order.flatMap((id) => byId.get(id) ?? []);
  return (
    <div class="editor-rooms">
      {draft.floors.length > 1 ? (
        <Segmented
          name="rooms-floor"
          legend="Floor"
          value={floor.id}
          options={draft.floors.map((f) => ({ value: f.id, label: f.name }))}
          onChange={(id) => {
            store.floorId.value = id;
          }}
        />
      ) : null}
      <Section
        title={`Rooms on ${floor.name}`}
        description="Check the labels read from the plan and give rooms a type. Press Enter or Tab to confirm a field."
      >
        <table class="ui-table editor-room-table">
          <thead>
            <tr>
              <th scope="col">Label</th>
              <th scope="col">Name</th>
              <th scope="col">Type</th>
              <th scope="col">Restricted</th>
              <th scope="col">Bookable</th>
              <th scope="col">Badges</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => (
              <RoomRow
                key={r.id}
                room={r}
                badges={floor.pois.filter((p) => p.roomId === r.id).length}
                onEdit={(patch) => {
                  store.editRoom(floor.id, r.id, patch);
                }}
              />
            ))}
          </tbody>
        </table>
      </Section>
      <StepNav store={store} next="link" nextLabel="Next: link floors" />
    </div>
  );
}

type RoomPatch = Partial<Pick<RoomSpec, "label" | "name" | "type" | "bookable" | "restricted">>;

function RoomRow({
  room,
  badges,
  onEdit,
}: {
  readonly room: RoomSpec;
  readonly badges: number;
  readonly onEdit: (patch: RoomPatch) => void;
}): JSX.Element {
  const text = (key: "label" | "name", max: number): JSX.Element => (
    <input
      class="ui-input"
      aria-label={key === "label" ? "Room label" : "Room name"}
      value={room[key] ?? ""}
      maxLength={max}
      onChange={(e) => {
        const value = e.currentTarget.value.trim();
        if (value !== (room[key] ?? "")) onEdit({ [key]: value });
      }}
    />
  );
  return (
    <tr class={room.label ? "" : "editor-room--attention"}>
      <td>{text("label", 40)}</td>
      <td>{text("name", 120)}</td>
      <td>
        <select
          class="ui-input"
          aria-label="Room type"
          value={room.type}
          onChange={(e) => {
            onEdit({ type: e.currentTarget.value as RoomSpec["type"] });
          }}
        >
          {ROOM_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </td>
      <td>
        <input
          type="checkbox"
          aria-label="Restricted"
          checked={room.restricted}
          onChange={(e) => {
            onEdit({ restricted: e.currentTarget.checked });
          }}
        />
      </td>
      <td>
        <input
          type="checkbox"
          aria-label="Bookable"
          checked={room.bookable}
          onChange={(e) => {
            onEdit({ bookable: e.currentTarget.checked });
          }}
        />
      </td>
      <td>{badges}</td>
    </tr>
  );
}

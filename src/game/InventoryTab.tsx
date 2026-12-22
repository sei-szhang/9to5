import type { JSX } from "preact";
import { formatStamp, type InventoryEntry, type WorkWeekRun } from "../workweek";

/** "Floor 1 · Kitchen" for a room, or "" when unknown (see `placeName`). */
export type PlaceOf = (floorId: string, roomId: string | undefined) => string;

const ACTION_TEXT: Record<InventoryEntry["action"], string> = {
  "picked-up": "Picked up",
  delivered: "Delivered",
  dropped: "Dropped",
};

function where(e: InventoryEntry, placeOf: PlaceOf): string {
  return e.floorId === undefined ? "" : placeOf(e.floorId, e.spaceId);
}

/** The character sheet's Inventory tab: what is carried now and the log of the run (SCR-340). */
export function InventoryTab(props: {
  readonly run: WorkWeekRun | undefined;
  readonly placeOf: PlaceOf;
}): JSX.Element {
  const { run, placeOf } = props;
  const carried = run?.carried() ?? [];
  const log = [...(run?.inventory ?? [])].reverse();
  return (
    <section class="inventory" aria-label="Inventory">
      <div class="charsheet__box" data-testid="inventory-carried-box">
        <h3>Carrying now</h3>
        {carried.length === 0 ? (
          <p class="charsheet__empty">Nothing.</p>
        ) : (
          <ul class="inventory__carried" data-testid="inventory-carried">
            {carried.map((a) => (
              <li key={a.id}>
                <strong>{run?.itemLabel(a) ?? "item"}</strong> for {a.offer.task.title}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div class="charsheet__box" data-testid="inventory-log-box">
        <h3>Log</h3>
        {log.length === 0 ? (
          <p class="charsheet__empty">
            Nothing yet. Items you pick up and deliver for tasks are listed here.
          </p>
        ) : (
          <div class="inventory__scroll">
            <table class="social-awards" data-testid="inventory-log">
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">What</th>
                  <th scope="col">Where</th>
                </tr>
              </thead>
              <tbody>
                {log.map((e, i) => (
                  <tr key={log.length - i} data-action={e.action}>
                    <td>{formatStamp(e.minute)}</td>
                    <td>
                      {ACTION_TEXT[e.action]}: <strong>{e.item}</strong>
                      <div class="inventory__task">{e.task}</div>
                    </td>
                    <td>
                      {e.to === undefined ? null : <div>To {e.to}</div>}
                      {where(e, placeOf) || "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

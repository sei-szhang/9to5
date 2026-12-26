import type { JSX } from "preact";
import {
  formatStamp,
  type CollectibleSlot,
  type InventoryEntry,
  type WorkWeekRun,
} from "../workweek";
import { CountBar } from "./CountBar";
import { ItemIcon } from "./ItemIcon";

/** "Floor 1 · Kitchen" for a room, or "" when unknown (see `placeName`). */
export type PlaceOf = (floorId: string, roomId: string | undefined) => string;

type Images = ReadonlyMap<string, string> | undefined;

const ACTION_TEXT: Record<InventoryEntry["action"], string> = {
  "picked-up": "Picked up",
  delivered: "Delivered",
  dropped: "Dropped",
};

function where(e: InventoryEntry, placeOf: PlaceOf): string {
  return e.floorId === undefined ? "" : placeOf(e.floorId, e.spaceId);
}

/**
 * The character sheet's Inventory tab: what is carried now and the log of the run (SCR-340).
 */
export function InventoryTab(props: {
  readonly run: WorkWeekRun | undefined;
  readonly images: Images;
  readonly placeOf: PlaceOf;
}): JSX.Element {
  const { run, images, placeOf } = props;
  return (
    <section class="inventory" aria-label="Inventory">
      <Carried run={run} images={images} />
      <Log run={run} placeOf={placeOf} />
    </section>
  );
}

function Carried(props: {
  readonly run: WorkWeekRun | undefined;
  readonly images: Images;
}): JSX.Element {
  const { run, images } = props;
  const carried = run?.carried() ?? [];
  const kept = run?.keptItems() ?? [];
  const url = (image: string | undefined): string | undefined =>
    image === undefined ? undefined : images?.get(image);
  return (
    <div class="charsheet__box" data-testid="inventory-carried-box">
      <h3>Carrying now</h3>
      {carried.length + kept.length === 0 ? (
        <p class="charsheet__empty">Nothing.</p>
      ) : (
        <ul class="inventory__grid" data-testid="inventory-carried">
          {carried.map((a) => {
            const name = run?.itemLabel(a) ?? "item";
            const image = run?.itemImage(a);
            return (
              <li key={a.id} class="inventory__slot">
                <ItemIcon name={name} url={url(image)} />
                <strong>{name}</strong>
                <p>for {a.offer.task.title}</p>
              </li>
            );
          })}
          {kept.map((item) => (
            <li key={item.id} class="inventory__slot" data-testid="inventory-kept">
              <ItemIcon name={item.label} url={url(item.imageId)} />
              <strong>{item.label}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The character sheet's Collectibles tab (SCR-1071, SCR-1191): each set and its places. */
export function CollectiblesTab(props: {
  readonly run: WorkWeekRun | undefined;
  readonly images: Images;
}): JSX.Element {
  const { run, images } = props;
  return (
    <section class="inventory" aria-label="Collectibles">
      {(run?.collections() ?? []).map((set) => (
        <div class="charsheet__box" key={set.id} data-testid="collection">
          <h3>
            <CountBar
              label={set.name}
              value={set.slots.filter((s) => s.found).length}
              total={set.slots.length}
            />
          </h3>
          <ul class="inventory__grid">
            {set.slots.map((slot) => (
              <Slot key={slot.item.id} slot={slot} images={images} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

/** One place of a set: a hint until it is found, then the thing and its words. */
function Slot(props: { readonly slot: CollectibleSlot; readonly images: Images }): JSX.Element {
  const { item, found, here } = props.slot;
  if (!found)
    return (
      <li class="inventory__slot inventory__slot--missing" data-state="missing">
        <span class="inventory__unknown" aria-label="Not found yet">
          ?
        </span>
        <p>{item.hint}</p>
      </li>
    );
  return (
    <li
      class={`inventory__slot${here ? "" : " inventory__slot--before"}`}
      data-state={here ? "here" : "before"}
    >
      <ItemIcon name={item.name} url={props.images?.get(item.imageId)} />
      <strong>{item.name}</strong>
      <p>{item.flavor}</p>
      {here ? null : <p class="inventory__mark">Found before</p>}
    </li>
  );
}

function Log(props: {
  readonly run: WorkWeekRun | undefined;
  readonly placeOf: PlaceOf;
}): JSX.Element {
  const { run, placeOf } = props;
  const log = [...(run?.inventory ?? [])].reverse();
  return (
    <div class="charsheet__box" data-testid="inventory-log-box">
      <h3>Log</h3>
      {log.length === 0 ? (
        <p class="charsheet__empty">Nothing yet.</p>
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
                    {e.task === undefined ? null : <div class="inventory__task">{e.task}</div>}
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
  );
}

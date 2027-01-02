import type { JSX } from "preact";
import { styleInForce, type StoragePort, type StyleId } from "../../core";
import { Character, CollectiblesTab, PortraitStyle } from "../../game";
import {
  imageUrl,
  personalityLook,
  swatchBackground,
  type CollectiblesConfig,
  type ImageBank,
  type PeopleBank,
  type WorldPackage,
} from "../../workweek";
import type { ModalStore } from "../../ui";
import {
  folderById,
  loadFolder,
  loadProgress,
  packageOf,
  type CollectionKind,
  type WorldFolder,
  type WorldSummary,
} from "../worlds";

/** Everyone who can be networked with: lit up once networked, gray until then (SCR-2670). */
function NetworkCards(props: {
  readonly bank: PeopleBank;
  readonly ids: readonly string[];
  readonly networked: readonly string[];
}): JSX.Element {
  const { bank } = props;
  return (
    <ul class="network-cards" data-testid="network-cards">
      {bank.people
        .filter((p) => props.ids.includes(p.id))
        .map((p) => {
          const on = props.networked.includes(p.id);
          const look = personalityLook(bank.personalities.find((x) => x.id === p.personalityId));
          return (
            <li key={p.id} class={`network-card${on ? " is-on" : ""}`}>
              <Character
                look={p.person}
                {...(on ? { mood: "very-happy" as const } : {})}
                size={72}
                label={`${p.name}, ${on ? "networked" : "not networked yet"}`}
              />
              <strong>{p.name}</strong>
              <span class="network-card__type">
                <span class="ww-person__swatch" style={{ background: swatchBackground(look) }} />
                {look.label}
              </span>
            </li>
          );
        })}
    </ul>
  );
}

/** The sets of every scenario's collectibles file, as the character sheet lists them. */
function setsOf(folder: WorldFolder, pkg: WorldPackage, found: readonly string[]) {
  const paths = new Set(pkg.scenarios.flatMap((v) => v.config.collectibles ?? []));
  const sets = [...paths].flatMap(
    (path) => (folder.files.get(path) as CollectiblesConfig | undefined)?.sets ?? [],
  );
  return [...new Map(sets.map((s) => [s.id, s])).values()].map((s) => ({
    id: s.id,
    name: s.name,
    // Found here means without the character sheet's "Found before".
    slots: s.items.map((item) => ({
      item,
      found: found.includes(item.id),
      here: found.includes(item.id),
    })),
  }));
}

/** The world's pictures by id, as data URLs. */
function picturesOf(folder: WorldFolder, pkg: WorldPackage): Map<string, string> {
  const path = pkg.library?.imageBank;
  const out = new Map<string, string>();
  if (path === undefined) return out;
  for (const def of (folder.files.get(path) as ImageBank | undefined)?.images ?? []) {
    const url = imageUrl(def, path, (p) => folder.assets.get(p));
    if (url !== undefined) out.set(def.id, url);
  }
  return out;
}

/** A lobby's opener of the Network and Collectibles popups; `onError` says why one did not open. */
export function collectionOpener(
  storage: StoragePort,
  modals: ModalStore,
  styleChoice: () => StyleId | undefined,
  onError: (text: string) => void,
): (row: WorldSummary, what: CollectionKind) => void {
  return (row, what) => {
    openCollection({ storage, modals, styleChoice, row, what }).catch((error: unknown) => {
      onError(error instanceof Error ? error.message : String(error));
    });
  };
}

/** Opens what a lobby row's Network or Collectibles cell counts. */
async function openCollection(args: {
  readonly storage: StoragePort;
  readonly modals: ModalStore;
  readonly styleChoice: () => StyleId | undefined;
  readonly row: WorldSummary;
  readonly what: CollectionKind;
}): Promise<void> {
  const { storage, modals, row, what } = args;
  // The hosted version downloads the world first.
  await loadFolder(row.id);
  const folder = folderById(row.id);
  const pkg = folder && packageOf(folder);
  if (!folder || !pkg?.library) return;
  const progress = await loadProgress(storage, row.id);
  const bank = folder.files.get(pkg.library.peopleBank) as PeopleBank;
  await modals.open({
    title: `${what === "network" ? "Network" : "Collectibles"} · ${row.name}`,
    dismissResult: false,
    render: () => (
      <PortraitStyle.Provider value={styleInForce(args.styleChoice(), pkg.style)}>
        {what === "network" ? (
          <NetworkCards bank={bank} ids={row.networkable} networked={progress.networked ?? []} />
        ) : (
          <CollectiblesTab
            sets={setsOf(folder, pkg, progress.found ?? [])}
            images={picturesOf(folder, pkg)}
          />
        )}
      </PortraitStyle.Provider>
    ),
  });
}

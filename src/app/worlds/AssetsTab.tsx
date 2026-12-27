import type { JSX } from "preact";
import { useMemo, useState } from "preact/hooks";
import { builtinProp } from "../../game";
import { BASE_MODELS, dirOf, glbVariants } from "../../workweek";
import { GlbPreview } from "./GlbPreview";

/** What is known about the picked GLB, under its preview. */
function AssetInfo(props: { readonly path: string; readonly bytes: Uint8Array }): JSX.Element {
  const palettes = glbVariants(props.bytes);
  return (
    <p class="muted">
      {props.path} · {(props.bytes.byteLength / 1024).toFixed(0)} KB
      {palettes.length > 0 ? ` · palettes: ${palettes.join(", ")}` : ""}
    </p>
  );
}

/** The base library models the furnishing bank uses, in its tints, by name (SCR-2200). */
function baseModels(bank: string | undefined): Map<string, Uint8Array> {
  const out = new Map<string, Uint8Array>();
  let doc: { definitions?: unknown };
  try {
    doc = JSON.parse(bank ?? "{}") as { definitions?: unknown };
  } catch {
    return out;
  }
  const list = Array.isArray(doc.definitions) ? (doc.definitions as unknown[]) : [];
  for (const d of list) {
    const { modelKey, tint } = (d ?? {}) as { modelKey?: unknown; tint?: unknown };
    if (typeof modelKey !== "string" || !BASE_MODELS.has(modelKey)) continue;
    const bytes = builtinProp(modelKey, typeof tint === "string" ? tint : undefined);
    const name = `base library/${modelKey.slice("base-".length)}`;
    if (bytes) out.set(typeof tint === "string" ? `${name} ${tint}` : name, new Uint8Array(bytes));
  }
  return out;
}

/**
 * Library → Objects → Preview (SCR-102): every GLB model of the world in a list, its own and then those
 * from the base library; click one to see it turn on the right. Models are added as files on disk (SCR-1790).
 */
export function AssetsTab(props: {
  readonly assets: ReadonlyMap<string, Uint8Array>;
  /** The furnishing bank's text. */
  readonly bank?: string | undefined;
}): JSX.Element {
  const base = useMemo(() => baseModels(props.bank), [props.bank]);
  const models = new Map([...props.assets, ...base]);
  // Picture files are shown by the Images element (SCR-550).
  const own = [...props.assets.keys()].filter((n) => /\.glb$/i.test(n)).sort();
  const names = [...own, ...[...base.keys()].sort()];
  const [picked, setPicked] = useState<string | undefined>();
  const current = picked !== undefined && models.has(picked) ? picked : names[0];
  const bytes = current === undefined ? undefined : models.get(current);
  if (names.length === 0) return <p class="muted">This world has no GLB models yet.</p>;
  return (
    <div class="scn-assets">
      <ul class="scn-assets__list" aria-label="GLB models">
        {names.map((n) => (
          <li key={n}>
            <button
              type="button"
              class={`scn-assets__item${n === current ? " scn-assets__item--active" : ""}`}
              onClick={() => {
                setPicked(n);
              }}
            >
              {base.has(n) ? n : n.slice(dirOf(n).length)}
            </button>
          </li>
        ))}
      </ul>
      {bytes && current !== undefined ? (
        <div>
          <GlbPreview bytes={bytes} label={current} />
          <AssetInfo path={current} bytes={bytes} />
        </div>
      ) : null}
    </div>
  );
}

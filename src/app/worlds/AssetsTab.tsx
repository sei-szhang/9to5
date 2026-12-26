import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { dirOf, glbVariants } from "../../workweek";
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

/**
 * Library → Objects → Preview (SCR-102): every GLB model of the world in a list; click one to see it
 * turn on the right. Models are added as files on disk (SCR-1790).
 */
export function AssetsTab(props: {
  readonly assets: ReadonlyMap<string, Uint8Array>;
}): JSX.Element {
  // Picture files are shown by the Images element (SCR-550).
  const names = [...props.assets.keys()].filter((n) => /\.glb$/i.test(n)).sort();
  const [picked, setPicked] = useState<string | undefined>();
  const current = picked !== undefined && props.assets.has(picked) ? picked : names[0];
  const bytes = current === undefined ? undefined : props.assets.get(current);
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
              {n.slice(dirOf(n).length)}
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

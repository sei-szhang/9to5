import { type JSX } from "preact";
import { useMemo, useState } from "preact/hooks";
import { off } from "../../../ui";
import { type AppServices } from "../../composition-root";
import { hrefFor } from "../../router";
import { type WorldSummary } from "../analyze";
import { needsUpgrade, upgradeWorldCopy } from "../upgrade-world";
import { type Draft } from "./draft";
import { UNSAVED } from "./types";

/** For one of your worlds of the older format: makes an upgraded copy and opens it. */
export function UpgradeOffer(props: {
  readonly d: Draft;
  readonly row: WorldSummary;
  readonly services: AppServices;
  readonly onMade?: (() => void) | undefined;
}): JSX.Element | null {
  const { d, row } = props;
  const needed = useMemo(
    () => row.source === "user" && needsUpgrade(d.baseline),
    [row.source, d.baseline],
  );
  const unsaved = d.dirtyIn(d.allNames).length > 0;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  if (!needed) return null;
  const upgrade = (): void => {
    setBusy(true);
    setFailed("");
    void upgradeWorldCopy(props.services.storage, props.row)
      .then((made) => {
        props.onMade?.();
        location.hash = hrefFor("plans", made.id);
      })
      .catch((error: unknown) => {
        setBusy(false);
        setFailed(`Not upgraded: ${error instanceof Error ? error.message : String(error)}`);
      });
  };
  return (
    <p class="scn-actions">
      <span>This world is in an older format.</span>
      <button
        type="button"
        class="ui-button ui-button--primary"
        {...off(unsaved ? UNSAVED : busy && "Upgrading")}
        onClick={upgrade}
      >
        Upgrade a copy
      </button>
      {failed ? (
        <span class="scn-detail__missing" aria-live="polite">
          {failed}
        </span>
      ) : null}
    </p>
  );
}

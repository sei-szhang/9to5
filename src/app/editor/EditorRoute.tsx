import { useEffect, useMemo } from "preact/hooks";
import type { JSX } from "preact";
import {
  EditorScreen,
  EditorStore,
  ImportService,
  createImporterWorker,
  type EditorSources,
} from "../../editor";
import { DEFAULT_PROFILE } from "../../importer";
import type { AppServices } from "../composition-root";
import { PRESETS, loadPreset } from "../play/building-catalog";
import { hrefFor } from "../router";

/**
 * Mounts the Building Editor (FR-APP-03: created only when opened). With `buildingId`
 * (`#/editor/<id>`, the Play lobby's Edit button) it opens that saved building.
 */
export function EditorRoute({
  services,
  buildingId,
}: {
  readonly services: AppServices;
  readonly buildingId?: string | undefined;
}): JSX.Element {
  const { store, importer } = useMemo(() => {
    const importer = new ImportService(createImporterWorker, async () => {
      const ocr = services.ocr();
      await ocr.init();
      return ocr;
    });
    const store = new EditorStore({
      storage: services.storage,
      importer,
      profile: DEFAULT_PROFILE,
      appVersion: __APP_VERSION__,
      now: () => new Date().toISOString(),
      newId: () => `b-${crypto.randomUUID()}`,
      notify: (kind, text) => services.status.notify(kind, text),
    });
    return { store, importer };
  }, [services]);
  useEffect(
    () => () => {
      importer.dispose();
    },
    [importer],
  );
  useEffect(() => {
    if (buildingId === undefined) return;
    services.storage.loadBuilding(buildingId).then(
      (spec) => {
        store.open(spec);
      },
      () => {
        services.status.notify("error", "That building could not be opened.");
      },
    );
  }, [buildingId, services, store]);
  const sources = useMemo<EditorSources>(
    () => ({
      presets: PRESETS,
      loadPreset,
      listSaved: () => services.storage.listBuildings(),
      loadSaved: (id) => services.storage.loadBuilding(id),
      deleteSaved: (id) => services.storage.deleteBuilding(id),
      blueprints: services.blueprints,
    }),
    [services],
  );
  return <EditorScreen store={store} sources={sources} playHref={(id) => hrefFor("play", id)} />;
}

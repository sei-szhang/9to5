import { useEffect, useRef, useState } from "preact/hooks";
import type { JSX } from "preact";
import type { RasterRGBA } from "../../importer";
import { Button, ProgressBar, Section, StatusPill } from "../../ui";
import type { EditorFloor } from "../model/draft";
import { pixelsPerFoot, type EditorStore } from "../store";
import { StepNav } from "./StepNav";

/** Confidence below which the scale needs an explicit check (doc 06 step 3). */
const LOW_SCALE_CONFIDENCE = 0.5;

/** Step 2: run extraction (S0–S11) on every floor, then check each floor's scale. */
export function ExtractStep({ store }: { readonly store: EditorStore }): JSX.Element {
  const floors = store.draft.value?.floors ?? [];
  const progress = store.progress.value;
  const busy = progress !== undefined;
  const pending = store.pendingCount();
  const withImage = floors.filter((f) => store.hasImage(f.id)).length;
  const run = (discard: boolean): void => {
    void store.extractAll(discard);
  };
  return (
    <div class="editor-extract">
      <Section
        title="Extract"
        description="Finds walls, doors, rooms, badges and labels in each screenshot. It runs in the background and takes a few seconds per floor; reading labels takes longest the first time."
      >
        <div class="editor__row">
          <Button
            variant="primary"
            busy={busy}
            disabled={withImage === 0}
            onClick={() => {
              run(false);
            }}
          >
            {pending === withImage
              ? `Extract ${withImage} floors`
              : "Extract again (keep my edits)"}
          </Button>
          {!busy && pending < withImage && store.editedCount() > 0 ? (
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                run(true);
              }}
            >
              Extract again and discard {store.editedCount()} edits
            </Button>
          ) : null}
        </div>
        {progress ? <ProgressBar value={progress.fraction} label={progress.label} /> : null}
      </Section>
      {floors.map((f) => (
        <FloorResult key={f.id} store={store} floor={f} overlay={store.overlays.value.get(f.id)} />
      ))}
      <StepNav
        store={store}
        next="rooms"
        nextLabel="Next: rooms"
        disabled={!floors.some((f) => f.extracted)}
      />
    </div>
  );
}

function FloorResult({
  store,
  floor,
  overlay,
}: {
  readonly store: EditorStore;
  readonly floor: EditorFloor;
  readonly overlay: RasterRGBA | undefined;
}): JSX.Element {
  if (!floor.extracted) {
    return (
      <Section title={floorTitle(floor)}>
        <p class="muted">Not extracted yet.</p>
      </Section>
    );
  }
  const est = floor.scaleEstimate;
  const low = est.method === "door-leaf" && est.confidence < LOW_SCALE_CONFIDENCE;
  return (
    <Section title={floorTitle(floor)}>
      <p>
        {floor.walls.length} walls · {floor.doors.length} doors · {floor.rooms.length} rooms ·{" "}
        {floor.pois.length} badges · {floor.connectorCandidates.length} stairs or elevators
      </p>
      <ScaleEditor store={store} floor={floor} low={low} />
      {overlay ? <OverlayCanvas raster={overlay} /> : null}
    </Section>
  );
}

function ScaleEditor({
  store,
  floor,
  low,
}: {
  readonly store: EditorStore;
  readonly floor: EditorFloor;
  readonly low: boolean;
}): JSX.Element {
  const current = Math.round(pixelsPerFoot(floor) * 100) / 100;
  const [value, setValue] = useState(current);
  useEffect(() => {
    setValue(current);
  }, [current]);
  const est = floor.scaleEstimate;
  const method = est.method === "door-leaf" ? `from ${est.samples} doors` : est.method;
  return (
    <div class="editor__row">
      <span>
        Scale: <strong>{current}</strong> px per foot ({method}, confidence{" "}
        {Math.round(est.confidence * 100)} %)
      </span>
      {low ? <StatusPill tone="warn">Check the scale</StatusPill> : null}
      <label class="muted">
        Pixels per foot{" "}
        <input
          class="ui-input editor-floor__num"
          type="number"
          min={0.5}
          max={200}
          step={0.1}
          value={value}
          onInput={(e) => {
            setValue(Number(e.currentTarget.value));
          }}
        />
      </label>
      <Button
        small
        onClick={() => {
          store.setPixelsPerFoot(floor.id, value);
        }}
      >
        {low && value === current ? "Looks right" : "Set"}
      </Button>
      <Button
        small
        variant="ghost"
        onClick={() => {
          store.setPixelsPerFoot(floor.id, value, true);
        }}
      >
        Use for all floors
      </Button>
    </div>
  );
}

/** Draws the diagnostics overlay (doc 05) scaled to the panel width. */
function OverlayCanvas({ raster }: { readonly raster: RasterRGBA }): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = raster.width;
    canvas.height = raster.height;
    ctx.putImageData(
      new ImageData(new Uint8ClampedArray(raster.data), raster.width, raster.height),
      0,
      0,
    );
  }, [raster]);
  return <canvas ref={ref} class="editor-overlay" aria-label="Extraction overlay" />;
}

/** "Floor 1 · level-1.png": the floor name with its blueprint file name (issue #2 feedback 9). */
function floorTitle(floor: EditorFloor): string {
  const file = floor.source.fileName;
  return file ? `${floor.name} · ${file}` : floor.name;
}

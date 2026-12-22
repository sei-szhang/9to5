import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  coffeeObstacles,
  INBOX_HELPED,
  shuffledOrder,
  STAPLER_HITS,
  STAPLER_PRESSES,
  STAPLER_SECONDS,
  staplerHit,
  staplerMarker,
  staplerZone,
} from "../../workweek";
import { Rng } from "../../core";
import { Avatar } from "../Avatar";
import { useGameKeys, useSaved, useTicker, type GameProps } from "./shared";

const percent = (share: number): string => `${String(Math.round(share * 1000) / 10)}%`;

function Start(props: { readonly onStart: () => void; readonly label: string }): JSX.Element {
  return (
    <button type="button" class="computer__button mg__big" onClick={props.onStart}>
      {props.label}
    </button>
  );
}

/** The email on its way to the end of the belt; swipe it left or right to file it. */
function Belt(props: {
  readonly subject: string;
  readonly share: number;
  readonly onSwipe: (urgent: boolean) => void;
}): JSX.Element {
  const down = useRef<number | undefined>(undefined);
  return (
    <div
      class="mg__belt"
      onPointerDown={(e) => {
        down.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={(e) => {
        const dx = e.clientX - (down.current ?? e.clientX);
        if (Math.abs(dx) > 40) props.onSwipe(dx < 0);
      }}
    >
      <div class="mg__email" style={{ left: percent(props.share * 0.4) }}>
        {props.subject}
      </div>
      <div class="mg__timer" style={{ width: percent(1 - props.share) }} />
    </div>
  );
}

/** Emails slide toward the end of the belt; file each as Urgent (left) or Later (right). */
export function InboxSort(props: GameProps<"inbox-sort">): JSX.Element {
  const { level } = props;
  const [s, set] = useSaved(props, () => ({
    started: false,
    t: 0,
    answers: [] as (boolean | null)[],
    helped: false,
  }));
  const file = (urgent: boolean | null, from = s): void => {
    const answers = [...from.answers, urgent];
    set({ ...from, t: 0, answers });
    if (answers.length === level.emails.length) props.done(answers);
  };
  useEffect(() => {
    if (!props.helped || s.helped) return;
    const filed = level.emails.slice(s.answers.length, s.answers.length + INBOX_HELPED);
    const answers = [...s.answers, ...filed.map((e) => e.urgent)];
    set({ ...s, started: true, helped: true, t: 0, answers });
    if (answers.length === level.emails.length) props.done(answers);
  }, [props.helped]);
  const running = s.started && !props.waiting && s.answers.length < level.emails.length;
  useTicker(running, (dt) => {
    const t = s.t + dt;
    if (t >= level.secondsPerEmail) file(null);
    else set({ ...s, t });
  });
  useGameKeys(["ArrowLeft", "ArrowRight"], (k) => {
    if (running) file(k === "ArrowLeft");
  });
  const email = level.emails[s.answers.length];
  if (!s.started) {
    return (
      <Start
        label={`Start (${String(level.emails.length)} emails)`}
        onStart={() => {
          set({ ...s, started: true });
        }}
      />
    );
  }
  return (
    <>
      <p class="mg__count">
        Email {Math.min(s.answers.length + 1, level.emails.length)} of {level.emails.length}
      </p>
      <Belt
        subject={email?.subject ?? ""}
        share={s.t / level.secondsPerEmail}
        onSwipe={(urgent) => {
          if (running) file(urgent);
        }}
      />
      <div class="mg__row">
        <button
          type="button"
          class="computer__button mg__big"
          onClick={() => {
            if (running) file(true);
          }}
        >
          ← Urgent
        </button>
        <button
          type="button"
          class="computer__button mg__big"
          onClick={() => {
            if (running) file(false);
          }}
        >
          Later →
        </button>
      </div>
    </>
  );
}

/** A marker sweeps a bar; staple while it is in the green zone. */
export function StaplerTiming(props: GameProps<"stapler-timing">): JSX.Element {
  const { level, helped } = props;
  const [s, set] = useSaved(props, () => ({ started: false, t: 0, presses: [] as number[] }));
  const hits = s.presses.filter((at) => staplerHit(level, helped, at)).length;
  const running = s.started && !props.waiting;
  useTicker(running, (dt) => {
    const t = s.t + dt;
    set({ ...s, t });
    if (t >= STAPLER_SECONDS) props.done(s.presses);
  });
  const press = (): void => {
    if (!s.started) {
      set({ ...s, started: true });
      return;
    }
    if (!running) return;
    const at = staplerMarker(level, s.t);
    const presses = [...s.presses, at];
    set({ ...s, presses });
    const good = hits + (staplerHit(level, helped, at) ? 1 : 0);
    if (good >= STAPLER_HITS || presses.length >= STAPLER_PRESSES) props.done(presses);
  };
  useGameKeys([" "], press);
  const zone = staplerZone(level, helped);
  return (
    <>
      <p class="mg__count">
        Hits {hits} of {STAPLER_HITS} · presses left {STAPLER_PRESSES - s.presses.length} ·{" "}
        {Math.ceil(STAPLER_SECONDS - s.t)} s
      </p>
      <div class="mg__bar">
        <div class="mg__zone" style={{ left: percent(0.5 - zone / 2), width: percent(zone) }} />
        <div class="mg__marker" style={{ left: percent(staplerMarker(level, s.t)) }} />
      </div>
      {/* Pointer down, not click: the press counts the moment the finger lands. */}
      <button type="button" class="computer__button mg__big" onPointerDown={press}>
        {s.started ? "Staple!" : "Start"}
      </button>
    </>
  );
}

const SPARE_FACES = ["☕", "📎", "🖨️", "🌵"];

/** Flip two cards at a time to match the pairs of coworker faces. */
export function MeetingMemory(props: GameProps<"meeting-memory">): JSX.Element {
  const { level, run } = props;
  const [s, set] = useSaved(props, () => ({
    t: 0,
    open: [] as number[],
    matched: [] as number[],
    helped: false,
  }));
  const [peek, setPeek] = useState(0);
  const people = run.files.peopleBank.people;
  const rng = new Rng(props.seed);
  const faces = shuffledOrder(people.length, rng)
    .slice(0, 4)
    .map((i) => people[i]);
  const cards = shuffledOrder(8, rng).map((i) => i % 4);
  const card = (i: number): number => cards[i] ?? 0;
  const started = s.t > 0 || s.open.length > 0;
  const mismatch = s.open.length === 2;
  useEffect(() => {
    if (!props.helped || s.helped) return;
    setPeek(2);
    set({ ...s, helped: true });
  }, [props.helped]);
  const flipBack = useRef(0);
  useTicker((started || peek > 0) && !props.waiting, (dt) => {
    if (peek > 0) {
      setPeek(Math.max(0, peek - dt));
      return;
    }
    const t = s.t + dt;
    let open = s.open;
    if (mismatch) {
      flipBack.current += dt;
      if (flipBack.current >= 0.8) open = [];
    }
    set({ ...s, t, open });
    if (t >= level.seconds) props.done(s.matched.length);
  });
  const flip = (i: number): void => {
    if (peek > 0 || mismatch || s.open.includes(i) || s.matched.includes(card(i))) return;
    const open = [...s.open, i];
    const [a, b] = open;
    if (a !== undefined && b !== undefined && card(a) === card(b)) {
      const matched = [...s.matched, card(a)];
      set({ ...s, open: [], matched });
      if (matched.length === 4) props.done(4);
    } else {
      flipBack.current = 0;
      set({ ...s, open });
    }
  };
  return (
    <>
      <p class="mg__count">
        Pairs {s.matched.length} of 4 · {Math.ceil(level.seconds - s.t)} s
      </p>
      <div class="mg__cards">
        {cards.map((face, i) => {
          const up = peek > 0 || s.open.includes(i) || s.matched.includes(face);
          const person = faces[face];
          return (
            <button
              key={i}
              type="button"
              class={`mg__card${up ? " is-up" : ""}`}
              data-face={face}
              aria-label={up ? (person?.name ?? `Card ${String(face + 1)}`) : "Face-down card"}
              onClick={() => {
                flip(i);
              }}
            >
              {!up ? "?" : person ? <Avatar look={person.person} size={56} /> : SPARE_FACES[face]}
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Seconds an obstacle is in sight before it reaches the cup. */
const LOOK_AHEAD = 1.8;

/** Carry a cup down a three-lane hallway and dodge the obstacles. */
export function CoffeeRun(props: GameProps<"coffee-run">): JSX.Element {
  const { level, helped } = props;
  const [s, set] = useSaved(props, () => ({
    started: false,
    t: 0,
    lane: 1,
    lanes: [] as number[],
  }));
  const obstacles = coffeeObstacles(level, helped);
  const running = s.started && !props.waiting;
  useTicker(running, (dt) => {
    const t = s.t + dt;
    const lanes = [...s.lanes];
    for (const o of coffeeObstacles(level, false))
      if (o.at > s.t && o.at <= t) lanes[o.index] = s.lane;
    set({ ...s, t, lanes });
    if (t >= level.seconds) props.done(lanes);
  });
  const steer = (by: number): void => {
    set({ ...s, lane: Math.max(0, Math.min(2, s.lane + by)) });
  };
  useGameKeys(["ArrowLeft", "ArrowRight"], (k) => {
    steer(k === "ArrowLeft" ? -1 : 1);
  });
  const spills = obstacles.filter((o) => s.lanes[o.index] === o.lane).length;
  const lane = (n: number): string => percent((n + 0.5) / 3);
  return (
    <>
      <p class="mg__count">
        Spills {spills} · {Math.ceil(level.seconds - s.t)} s
      </p>
      <div class="mg__hall">
        {obstacles
          .filter((o) => o.at >= s.t && o.at - s.t <= LOOK_AHEAD)
          .map((o) => (
            <div
              key={o.index}
              class="mg__obstacle"
              style={{ left: lane(o.lane), top: percent((1 - (o.at - s.t) / LOOK_AHEAD) * 0.85) }}
            >
              📦
            </div>
          ))}
        <div class="mg__cup" style={{ left: lane(s.lane) }}>
          ☕
        </div>
        {!s.started ? (
          <Start
            label="Start"
            onStart={() => {
              set({ ...s, started: true });
            }}
          />
        ) : null}
      </div>
      <div class="mg__row">
        <button
          type="button"
          class="computer__button mg__big"
          aria-label="Move left"
          onPointerDown={() => {
            steer(-1);
          }}
        >
          ◀
        </button>
        <button
          type="button"
          class="computer__button mg__big"
          aria-label="Move right"
          onPointerDown={() => {
            steer(1);
          }}
        >
          ▶
        </button>
      </div>
    </>
  );
}

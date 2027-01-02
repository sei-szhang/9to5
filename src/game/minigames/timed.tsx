import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import {
  coffeeObstacles,
  type Levels,
  INBOX_HELPED,
  memoryFaces,
  type MemoryCard,
  shuffledOrder,
  memoryPairs,
  staplerCenter,
  staplerHearts,
  staplerMarker,
  staplerPresses,
  staplerTargets,
  staplerZone,
} from "../../workweek";
import { Rng } from "../../core";
import { Character } from "../Character";
import { useGameSound } from "../sound/context";
import { useCloseLock } from "../close-lock";
import { StartButton } from "./StartButton";
import { TimerBar } from "./TimerBar";
import { useGameKeys, useHelpUseless, useSaved, useTicker, type GameProps } from "./shared";

const percent = (share: number): string => `${String(Math.round(share * 1000) / 10)}%`;

/** The email to file, on its card; swipe it left or right. */
function MailCard(props: {
  readonly subject: string;
  readonly onSwipe: (urgent: boolean) => void;
}): JSX.Element {
  const down = useRef<number | undefined>(undefined);
  return (
    <div
      class="mg__mail"
      onPointerDown={(e) => {
        down.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={(e) => {
        const dx = e.clientX - (down.current ?? e.clientX);
        if (Math.abs(dx) > 40) props.onSwipe(dx < 0);
      }}
    >
      <span aria-hidden="true">✉️ New mail</span>
      <strong>{props.subject}</strong>
    </div>
  );
}

/** How the emails filed so far went: a dot each, and a word on the latest. */
function Filed(props: {
  readonly emails: Levels["inbox-sort"]["emails"];
  readonly answers: readonly (boolean | null)[];
}): JSX.Element {
  const { emails, answers } = props;
  const last = answers.length - 1;
  const right = (i: number): boolean => answers[i] === emails[i]?.urgent;
  const verdict =
    last < 0
      ? ""
      : answers[last] === null
        ? "✗ Too slow!"
        : right(last)
          ? "✓ Filed right"
          : `✗ That was ${emails[last]?.urgent ? "Urgent" : "for Later"}`;
  return (
    <>
      <ol class="mg__dots" aria-label="Emails filed">
        {emails.map((_, i) => (
          <li key={i} class={i > last ? "" : right(i) ? "is-right" : "is-wrong"} />
        ))}
      </ol>
      <p key={last} class={`mg__toast${last >= 0 && right(last) ? " is-good" : " is-bad"}`}>
        {verdict}
      </p>
    </>
  );
}

/** Inbox Sort's two ways to file an email. */
function FileButtons(props: { readonly onFile: (urgent: boolean) => void }): JSX.Element {
  return (
    <div class="mg__row">
      <button
        type="button"
        class="computer__button ui-button--control mg__big"
        onClick={() => {
          props.onFile(true);
        }}
      >
        ← Urgent
      </button>
      <button
        type="button"
        class="computer__button ui-button--control mg__big"
        onClick={() => {
          props.onFile(false);
        }}
      >
        Later →
      </button>
    </div>
  );
}

/** Emails come one at a time; file each as Urgent (left) or Later (right) before its time ends. */
export function InboxSort(props: GameProps<"inbox-sort">): JSX.Element {
  const { level } = props;
  const [s, set] = useSaved(props, () => ({
    started: false,
    t: 0,
    answers: [] as (boolean | null)[],
    helped: false,
  }));
  useCloseLock(s.started && !props.over);
  // Extra seconds are shared over the emails.
  const each = (props.bonus ?? 0) / level.emails.length;
  const play = useGameSound();
  const file = (urgent: boolean | null, from = s): void => {
    const right = urgent === level.emails[from.answers.length]?.urgent;
    // Paper sliding away, higher to the Later pile; a soft buzz for a wrong one.
    if (right) play("swish", urgent ? 1 : 1.2);
    else play("bad");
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
  const running =
    s.started && !props.waiting && !props.over && s.answers.length < level.emails.length;
  useTicker(running, (dt) => {
    const t = s.t + dt;
    if (t >= level.secondsPerEmail + each) file(null);
    else set({ ...s, t });
  });
  useGameKeys(["ArrowLeft", "ArrowRight"], (k) => {
    if (running) file(k === "ArrowLeft");
  });
  const email = level.emails[s.answers.length];
  if (!s.started) {
    return (
      <StartButton
        class="mg__start"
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
      <Filed emails={level.emails} answers={s.answers} />
      <MailCard
        key={`email-${String(s.answers.length)}`}
        subject={email?.subject ?? "Inbox empty"}
        onSwipe={(urgent) => {
          if (running) file(urgent);
        }}
      />
      <FileButtons
        onFile={(urgent) => {
          if (running) file(urgent);
        }}
      />
      <TimerBar
        left={level.secondsPerEmail - s.t}
        total={level.secondsPerEmail}
        bonus={each}
        label="for this email"
      />
    </>
  );
}

/** The time left of a level's limit, with the bonus of Extra seconds. */
function LevelBar(props: {
  readonly seconds: number;
  readonly t: number;
  readonly bonus: number | undefined;
}): JSX.Element {
  const { seconds, t, bonus = 0 } = props;
  return <TimerBar left={seconds - t} total={seconds} bonus={bonus} label="left" />;
}

/** Start, then the stapler itself. */
function StaplerButton(props: {
  readonly started: boolean;
  readonly over: boolean;
  readonly onStart: () => void;
  readonly onPress: () => void;
}): JSX.Element {
  if (!props.started) return <StartButton onStart={props.onStart} />;
  // Pointer down, not click: the press counts the moment the finger lands.
  return (
    <button
      type="button"
      class="computer__button ui-button--control mg__big"
      disabled={props.over}
      onPointerDown={props.onPress}
    >
      Staple!
    </button>
  );
}

/** The misses still allowed, as red hearts, and the staples still to land, as black triangles. */
function Supplies(props: { readonly misses: number; readonly staples: number }): JSX.Element {
  const misses = Math.max(0, props.misses);
  const staples = Math.max(0, props.staples);
  return (
    <p
      class="mg__count mg__supplies"
      role="img"
      aria-label={`Misses left ${String(misses)}, staples to land ${String(staples)}`}
    >
      <span class="mg__hearts">{"♥".repeat(misses)}</span>
      <span class="mg__spikes">{"▲".repeat(staples)}</span>
    </p>
  );
}

/** A marker sweeps a bar; staple while it is in the green zone. */
export function StaplerTiming(props: GameProps<"stapler-timing">): JSX.Element {
  const { level, helped } = props;
  const [s, set] = useSaved(props, () => ({ started: false, t: 0, times: [] as number[] }));
  const goal = staplerTargets(level);
  const presses = staplerPresses(level, helped, s.times);
  const hits = presses.filter((p) => p.hit).length;
  useCloseLock(s.started && !props.over);
  const running = s.started && !props.waiting && !props.over;
  useTicker(running, (dt) => {
    const t = s.t + dt;
    set({ ...s, t });
    if (t >= goal.seconds + (props.bonus ?? 0)) props.done(s.times);
  });
  const play = useGameSound();
  const press = (): void => {
    if (props.over) return;
    if (!s.started) {
      play("start");
      set({ ...s, started: true });
      return;
    }
    if (!running) return;
    const times = [...s.times, s.t];
    set({ ...s, times });
    const landed = staplerPresses(level, helped, times);
    play(landed[landed.length - 1]?.hit ? "staple" : "thud");
    const good = landed.filter((p) => p.hit).length;
    if (good >= goal.hits || staplerHearts(level, landed) === 0) props.done(times);
  };
  useGameKeys([" "], press);
  const zone = staplerZone(level, helped, hits);
  const stapled = presses[presses.length - 1]?.hit;
  return (
    <>
      <Supplies misses={staplerHearts(level, presses)} staples={goal.hits - hits} />
      <div class="mg__staple">
        <div class="mg__bar">
          <div
            class="mg__zone"
            style={{ left: percent(staplerCenter(level, s.t) - zone / 2), width: percent(zone) }}
          />
          <div class="mg__marker" style={{ left: percent(staplerMarker(level, s.t)) }} />
        </div>
        {/* Where each staple landed, under the bar; the newest is the largest. */}
        <div class="mg__hits" aria-hidden="true">
          {presses.map((p, i) => (
            <span
              key={i}
              class={`mg__hit${p.hit ? " is-right" : " is-wrong"}${i === presses.length - 1 ? " is-last" : ""}`}
              style={{ left: percent(p.at) }}
            >
              ▲
            </span>
          ))}
        </div>
      </div>
      <p
        key={s.times.length}
        class={`mg__toast${stapled ? " is-good" : " is-bad"}`}
        aria-live="polite"
      >
        {stapled === undefined ? "" : stapled ? "✓ Ka-chunk!" : "✗ Missed"}
      </p>
      <StaplerButton
        started={s.started}
        over={props.over}
        onPress={press}
        onStart={() => {
          set({ ...s, started: true });
        }}
      />
      <LevelBar seconds={goal.seconds} t={s.t} bonus={props.bonus} />
    </>
  );
}

const SPARE_FACES = ["☕", "📎", "🖨️", "🌵", "🗂️", "💡", "🔑", "⏰"];

/** One card of Meeting Memory: an NPC's face and name once it is up. */
function Card(props: {
  readonly face: number;
  readonly person: MemoryCard | undefined;
  readonly up: boolean;
  readonly state: string;
  readonly size: number;
  readonly onFlip: () => void;
}): JSX.Element {
  const { face, person, up } = props;
  return (
    <button
      type="button"
      class={`mg__card${props.state}`}
      data-face={face}
      aria-label={up ? (person?.label ?? `Card ${String(face + 1)}`) : "Face-down card"}
      onClick={props.onFlip}
    >
      {!up ? (
        "?"
      ) : person ? (
        <>
          <Character look={person.look} size={props.size} />
          <span class="mg__name">{person.label}</span>
        </>
      ) : (
        SPARE_FACES[face]
      )}
    </button>
  );
}

/** Two face-down cards to change places after a miss, drawn from the seed. */
function swapped(order: readonly number[], matched: readonly number[], rng: Rng): number[] {
  const hidden = order.flatMap((face, i) => (matched.includes(face) ? [] : [i]));
  const a = hidden[rng.int(0, hidden.length - 1)] ?? 0;
  const others = hidden.filter((i) => order[i] !== order[a]);
  const b = others[rng.int(0, others.length - 1)];
  if (b === undefined) return [...order];
  const next = [...order];
  [next[a], next[b]] = [next[b] ?? 0, next[a] ?? 0];
  return next;
}

/** What Meeting Memory keeps while its window is closed. */
interface MemoryState {
  readonly started: boolean;
  readonly t: number;
  readonly open: readonly number[];
  readonly matched: readonly number[];
  readonly helped: boolean;
  /** Seconds left of every card being shown. */
  readonly peek: number;
  readonly misses: number;
  /** The face under each card. */
  readonly order: readonly number[];
  /** Cards that have just changed places. */
  readonly moved: readonly number[];
}

/** Runs the time: the look at the start, the cards that turn back and, on some levels, swap. */
function useMemoryClock(
  props: GameProps<"meeting-memory">,
  s: MemoryState,
  set: (next: MemoryState) => void,
  pairs: number,
): void {
  const { level } = props;
  const mismatch = s.open.length === 2;
  const flipBack = useRef(0);
  const play = useGameSound();
  useEffect(() => {
    if (!mismatch) flipBack.current = 0;
  }, [mismatch]);
  useTicker(s.started && !props.waiting && !props.over, (dt) => {
    if (s.peek > 0) {
      set({ ...s, peek: Math.max(0, s.peek - dt) });
      return;
    }
    const t = s.t + dt;
    let { open, order, moved, misses } = s;
    if (mismatch) {
      flipBack.current += dt;
      if (flipBack.current >= 0.8) {
        open = [];
        misses += 1;
        play("flip", 0.75);
        const every = level.swapEvery ?? 0;
        moved = [];
        if (every > 0 && misses % every === 0) {
          order = swapped(s.order, s.matched, new Rng(props.seed + misses));
          play("swish", 0.8);
          moved = order.flatMap((face, i) => (face === s.order[i] ? [] : [i]));
        }
      }
    }
    set({ ...s, t, open, order, moved, misses });
    if (t >= level.seconds + (props.bonus ?? 0) && pairs > s.matched.length)
      props.done(s.matched.length, 1);
  });
}

/** Columns of the card table for this many cards. */
const columnsFor = (cards: number): number => (cards === 6 ? 3 : cards === 10 ? 5 : 4);

/** Flip two cards at a time to match the pairs of NPC faces. */
export function MeetingMemory(props: GameProps<"meeting-memory">): JSX.Element {
  const { level, people } = props;
  const pairs = memoryPairs(level);
  const rng = new Rng(props.seed);
  const faces = memoryFaces(level, people, rng);
  const [s, set] = useSaved<MemoryState>(props, () => ({
    started: false,
    t: 0,
    open: [],
    matched: [],
    helped: false,
    peek: 0,
    misses: 0,
    order: shuffledOrder(pairs * 2, rng).map((i) => i % pairs),
    moved: [],
  }));
  useCloseLock(s.started && !props.over);
  const card = (i: number): number => s.order[i] ?? 0;
  const mismatch = s.open.length === 2;
  useMemoryClock(props, s, set, pairs);
  const play = useGameSound();
  const flip = (i: number): void => {
    if (props.over || s.peek > 0 || mismatch || s.open.includes(i) || s.matched.includes(card(i)))
      return;
    const open = [...s.open, i];
    const [a, b] = open;
    play("flip");
    if (a !== undefined && b !== undefined && card(a) === card(b)) {
      play("good");
      const matched = [...s.matched, card(a)];
      set({ ...s, open: [], moved: [], matched });
      if (matched.length === pairs) props.done(pairs, Math.min(1, s.t / level.seconds));
    } else {
      set({ ...s, open, moved: [] });
    }
  };
  if (!s.started && !props.over) {
    return (
      <StartButton
        class="mg__start"
        onStart={() => {
          set({ ...s, started: true, peek: level.preview ?? 0 });
        }}
      />
    );
  }
  return (
    <>
      <p class="mg__count">
        Pairs {s.matched.length} of {pairs}
        {s.peek > 0 ? " · remember them" : s.moved.length > 0 ? " · two cards moved!" : ""}
      </p>
      <div
        class={`mg__cards${pairs > 4 ? " is-many" : ""}`}
        style={{ "--mg-columns": columnsFor(pairs * 2) }}
      >
        {s.order.map((face, i) => {
          const matched = s.matched.includes(face);
          const up = props.over || s.peek > 0 || s.open.includes(i) || matched;
          return (
            <Card
              key={i}
              face={face}
              person={faces[face]}
              size={pairs > 4 ? 40 : 56}
              state={`${up ? " is-up" : ""}${matched ? " is-matched" : ""}${mismatch && s.open.includes(i) ? " is-nope" : ""}${s.moved.includes(i) ? " is-moved" : ""}`}
              up={up}
              onFlip={() => {
                flip(i);
              }}
            />
          );
        })}
      </div>
      <LevelBar seconds={level.seconds} t={s.t} bonus={props.bonus} />
    </>
  );
}

/** Seconds an obstacle is in sight before it reaches the cup, unless a level sets its own. */
const LOOK_AHEAD = 1.8;

/** The middle of a hallway lane, as a CSS offset. */
const laneAt = (n: number): string => percent((n + 0.5) / 3);

/** The hallway seen from above: what is coming, the cup, and a splash after each spill. */
function Hall(props: {
  readonly obstacles: ReturnType<typeof coffeeObstacles>;
  readonly t: number;
  readonly lane: number;
  readonly spills: number;
  readonly sight: number;
  readonly onStart: (() => void) | undefined;
}): JSX.Element {
  const { t, spills } = props;
  return (
    // The floor runs toward the cup while the walk goes on.
    <div class="mg__hall" style={{ backgroundPositionY: `${String(Math.round(t * 90))}px` }}>
      {spills > 0 ? (
        <div key={spills} class="mg__splash" aria-hidden="true">
          <span style={{ left: laneAt(props.lane) }}>💦</span>
        </div>
      ) : null}
      {props.obstacles
        .filter((o) => o.at >= t && o.at - t <= props.sight)
        .flatMap((o) =>
          o.lanes.map((lane) => (
            <div
              key={`${String(o.index)}-${String(lane)}`}
              class="mg__obstacle"
              style={{ left: laneAt(lane), top: percent((1 - (o.at - t) / props.sight) * 0.85) }}
            >
              📦
            </div>
          )),
        )}
      <div class="mg__cup" style={{ left: laneAt(props.lane) }}>
        ☕
      </div>
      {props.onStart ? <StartButton onStart={props.onStart} /> : null}
    </div>
  );
}

/** Carry a cup down a three-lane hallway and dodge the obstacles. */
export function CoffeeRun(props: GameProps<"coffee-run">): JSX.Element {
  const { level, helped } = props;
  const [s, set] = useSaved(props, () => ({
    started: false,
    t: 0,
    lane: 1,
    lanes: [] as number[],
  }));
  useCloseLock(s.started && !props.over);
  const obstacles = coffeeObstacles(level, helped);
  // Help leaves only the last obstacle, so it is no use once the others are behind.
  useHelpUseless(
    coffeeObstacles(level, false)
      .slice(0, -1)
      .every((o) => o.at <= s.t),
  );
  const running = s.started && !props.waiting && !props.over;
  const play = useGameSound();
  useTicker(running, (dt) => {
    const t = s.t + dt;
    const lanes = [...s.lanes];
    for (const o of coffeeObstacles(level, false))
      if (o.at > s.t && o.at <= t) lanes[o.index] = s.lane;
    const spilled = obstacles.some((o) => o.at > s.t && o.at <= t && o.lanes.includes(s.lane));
    if (spilled) play("splash");
    set({ ...s, t, lanes });
    if (spilled || t >= level.seconds) props.done(lanes);
  });
  const steer = (by: number): void => {
    if (props.over) return;
    const lane = Math.max(0, Math.min(2, s.lane + by));
    if (lane !== s.lane) play("swish", 1.5);
    set({ ...s, lane });
  };
  useGameKeys(["ArrowLeft", "ArrowRight"], (k) => {
    steer(k === "ArrowLeft" ? -1 : 1);
  });
  const spills = obstacles.filter((o) => o.lanes.includes(s.lanes[o.index] ?? -1)).length;
  return (
    <>
      <Hall
        obstacles={obstacles}
        t={s.t}
        lane={s.lane}
        spills={spills}
        sight={level.sight ?? LOOK_AHEAD}
        onStart={
          s.started
            ? undefined
            : () => {
                set({ ...s, started: true });
              }
        }
      />
      <div class="mg__row">
        <button
          type="button"
          class="computer__button ui-button--control mg__big"
          aria-label="Move left"
          onPointerDown={() => {
            steer(-1);
          }}
        >
          ◀
        </button>
        <button
          type="button"
          class="computer__button ui-button--control mg__big"
          aria-label="Move right"
          onPointerDown={() => {
            steer(1);
          }}
        >
          ▶
        </button>
      </div>
      <TimerBar left={level.seconds - s.t} total={level.seconds} label="to your desk" />
    </>
  );
}

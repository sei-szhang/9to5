import { describe, expect, it } from "vitest";
import { BUILTIN_URLS } from "../../game";
import { MenuPlayer, TRACKS, type AudioElement } from "./menu-player";

const sound = { volume: 0.5, muted: false, repeat: false, shuffle: false };

function make(random = () => 0) {
  const made: (AudioElement & { playing: boolean })[] = [];
  const player = new MenuPlayer(() => {
    const element = {
      src: "",
      volume: 1,
      muted: false,
      loop: false,
      onended: null,
      playing: false,
      play() {
        this.playing = true;
        return Promise.resolve();
      },
      pause() {
        this.playing = false;
      },
    };
    made.push(element);
    return element;
  }, random);
  const playing = () => made.filter((e) => e.playing).map((e) => e.src);
  return { player, made, playing };
}

const url = (i: number) => BUILTIN_URLS.get(TRACKS[i]?.id ?? "") ?? "";

describe("the menu music player (SCR-821)", () => {
  it("has the ten tracks, each with its maker", () => {
    expect(TRACKS.map((t) => [t.label, t.credit])).toEqual([
      ["Clock In", "ChatGPT"],
      ["First Light", "ChatGPT"],
      ["Desk Bell Routine", "Gemini"],
      ["Before the First Cup", "Gemini"],
      ["Paper Trail", "Claude"],
      ["Window Seat", "Claude"],
      ["Coffee Before the Elevator", "ChatGPT"],
      ["The Door Ajar", "ChatGPT"],
      ["Ink and Morning Light", "Gemini"],
      ["Arrival at Desk Four", "Gemini"],
    ]);
  });

  it("plays one track after another, one at a time, and stops off the menu", () => {
    const { player, made, playing } = make();
    player.set(true, sound);
    expect(playing()).toEqual([url(0)]);
    made[0]?.onended?.(new Event("ended"));
    expect(playing()).toEqual([url(1)]);
    player.skip(-1);
    expect(playing()).toEqual([url(0)]);
    player.set(false, sound);
    expect(playing()).toEqual([]);
    player.set(true, sound);
    expect(playing()).toEqual([url(0)]);
  });

  it("stays paused until asked, repeats, mutes and shuffles to another track", () => {
    const { player, made, playing } = make(() => 0.99);
    player.set(true, { ...sound, repeat: true, muted: true, shuffle: true });
    expect([made[0]?.loop, made[0]?.muted]).toEqual([true, true]);
    player.toggle();
    player.sync();
    expect(playing()).toEqual([]);
    player.skip(1);
    expect(playing()).toEqual([url(9)]);
  });

  it("waits while sounds are previewed and keeps Pause as it was (SCR-910)", () => {
    const { player, made, playing } = make();
    player.set(true, sound);
    const release = player.hold();
    expect([player.state.value.held, playing()]).toEqual([true, []]);
    release();
    expect(playing()).toEqual([url(0)]);
    expect(made).toHaveLength(1);
    player.toggle();
    player.hold()();
    expect(playing()).toEqual([]);
  });

  it("says how far the track has played (SCR-1004)", () => {
    const { player, made } = make();
    expect(player.progress()).toBe(0);
    player.set(true, sound);
    expect(player.progress()).toBe(0);
    Object.assign(made[0] ?? {}, { currentTime: 30, duration: 120 });
    expect(player.progress()).toBe(0.25);
  });

  it("shows silent while the browser refuses to play, and starts at the Play key (SCR-1320)", async () => {
    let allowed = false;
    const element = {
      src: "",
      volume: 1,
      muted: false,
      loop: false,
      onended: null,
      paused: true,
      play() {
        if (!allowed) return Promise.reject(new Error("NotAllowedError"));
        this.paused = false;
        return Promise.resolve();
      },
      pause() {
        this.paused = true;
      },
    };
    const player = new MenuPlayer(
      () => element,
      () => 0,
    );
    const settle = () => new Promise((done) => setTimeout(done, 0));
    player.set(true, sound);
    await settle();
    expect([player.state.value.on, player.state.value.silent]).toEqual([true, true]);
    allowed = true;
    player.toggle();
    await settle();
    expect([player.state.value.on, player.state.value.silent, element.paused]).toEqual([
      true,
      false,
      false,
    ]);
    // Paused by the person: a later click does not start it again.
    player.toggle();
    player.sync();
    expect([player.state.value.on, element.paused]).toEqual([false, true]);
  });
});

import { useEffect, useMemo } from "preact/hooks";
import { attachPlayer, SoundPlayer, type SoundPlan } from "../../game";
import type { AppServices } from "../composition-root";
import type { Route } from "../router";
import { decodeDataUrl } from "../scenarios/bundled";

/**
 * The game's own menu track (SCR-820), built in when `src/app/menu/music/main-menu.*` exists. Its
 * description for an audio AI is docs/prompts/main-menu-music.md.
 */
const FILES = import.meta.glob<string>("./music/main-menu.{mp3,ogg,m4a,wav}", {
  eager: true,
  import: "default",
  query: "?inline",
});

const MENU = "menu";

function menuPlan(): SoundPlan | undefined {
  const url = Object.values(FILES)[0];
  if (url === undefined) return undefined;
  return {
    clips: new Map([[MENU, decodeDataUrl(url)]]),
    musicOf: (place) => (place === MENU ? MENU : undefined),
    effects: () => [],
    voiceOf: () => undefined,
  };
}

/**
 * Plays the menu track on the menu screens at the music volume; silent without the file. Not in a
 * run, and not in the Scenario Editor, which previews sounds.
 */
export function useMenuMusic(services: AppServices, route: Route, param: string | undefined): void {
  const active = route !== "plans" && !(route === "play" && param !== undefined);
  const volumes = services.settings.shown.value.audio;
  const player = useMemo(() => {
    const plan = menuPlan();
    return plan && new SoundPlayer(plan, volumes);
  }, []);
  useEffect(() => {
    if (!player) return;
    const off = attachPlayer(player);
    return () => {
      off();
      player.dispose();
    };
  }, [player]);
  useEffect(() => {
    player?.setVolumes(volumes);
  }, [player, volumes.muted, volumes.music]);
  useEffect(() => {
    player?.setFloor(active ? MENU : "");
  }, [player, active]);
}

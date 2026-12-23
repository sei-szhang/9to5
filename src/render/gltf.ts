import { LoadingManager } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Stands in for an address a model may not fetch: nothing. */
const NOTHING = "data:,";

/** An address a model may load: data it holds itself (`data:`, or a `blob:` made from it). */
export function offlineUrl(url: string): string {
  return /^(data|blob):/i.test(url) ? url : NOTHING;
}

/**
 * The loader for every model. Scenario files can come from other people, so a model never reaches
 * the network, whatever it names; the scenario checks reject such a file as well.
 */
export function offlineGltfLoader(): GLTFLoader {
  const manager = new LoadingManager();
  manager.setURLModifier(offlineUrl);
  return new GLTFLoader(manager);
}

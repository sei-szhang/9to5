import { render, type JSX } from "preact";
import "./app.css";
import { holdPageZoom } from "../ui";
import { App } from "./App";
import { createServices } from "./composition-root";
import { SpikeRunner, exposeDiagnostics } from "./diagnostics/spike-runner";
import { createRouter } from "./router";
import { dropOldCheckpoints } from "./worlds/progress";

/** Boots the app: wires services, then renders the shell (doc 02 §3). */
async function main(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) throw new Error("Missing #app element");
  holdPageZoom(window);
  const services = await createServices();
  await dropOldCheckpoints(services.storage).catch((error: unknown) => {
    services.logger.warn("app", `Old checkpoints were not removed: ${String(error)}`);
  });
  const route = createRouter();
  const spikes = new SpikeRunner(services);
  exposeDiagnostics(spikes);
  window.addEventListener("unhandledrejection", (event) => {
    services.logger.error("app", `Unhandled: ${String(event.reason)}`);
    services.status.notify(
      "error",
      "Something went wrong. Details are in the log on the About page.",
    );
  });
  if (services.storageVolatile) {
    services.status.notify(
      "warning",
      "Browser storage is unavailable. Changes last until you reload.",
    );
  }
  // Components read signals directly, so Preact re-renders only what changed.
  const Root = (): JSX.Element => (
    <App services={services} route={route.value.route} param={route.value.param} spikes={spikes} />
  );
  render(<Root />, root);
  services.logger.info("app", "Ready.");
}

main().catch((error: unknown) => {
  const root = document.getElementById("app");
  if (root) {
    root.textContent = `9to5 could not start: ${error instanceof Error ? error.message : String(error)}`;
  }
});

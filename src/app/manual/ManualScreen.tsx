import { fillStation, GENERAL_WORDS } from "../../workweek";
import type { ComponentChildren, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { CONTROLS, controlsKind, HELP_DIAGRAMS, helpPages, Points } from "../../game";
import { ZoomImage } from "../../ui";
import { hrefFor } from "../router";
import { CHAPTERS, type Chapter } from "./chapters";
import { Markdown } from "./Markdown";
import "./manual.css";

/** The manual's diagrams and screenshots, by the path the Markdown names them with. */
const IMAGES = new Map(
  Object.entries(
    import.meta.glob<string>("../../../docs/manual/{diagrams/*.svg,screenshots/*.webp}", {
      eager: true,
      import: "default",
    }),
  ).map(([path, url]) => [path.slice(path.indexOf("/manual/") + "/manual/".length), url]),
);

function figure(src: string | undefined, alt: string): JSX.Element {
  return (
    <figure class="manual__figure">
      {src === undefined ? <img alt={alt} /> : <ZoomImage src={src} alt={alt} button />}
    </figure>
  );
}

/** A Help! page of the game, shown inside a chapter. */
function helpPage(id: string): ComponentChildren {
  const page = helpPages(controlsKind()).find((p) => p.id === id);
  if (!page) return null;
  const diagram = HELP_DIAGRAMS[page.diagram];
  const fill = (text: string): string => fillStation(text, GENERAL_WORDS);
  return (
    <>
      <p>{fill(page.lead)}</p>
      {/* The chapter shows a screenshot itself, so GitHub readers see it too. */}
      {diagram.shot ? null : figure(diagram.src, fill(diagram.alt))}
      <Points numbered={page.numbered}>
        {page.points.map((p) => (
          <li key={p}>{fill(p)}</li>
        ))}
      </Points>
    </>
  );
}

/** This device's list of controls, the same one as Settings → Controls. */
function controlsTable(): JSX.Element {
  return (
    <div class="md-table">
      <table class="scn-table">
        <thead>
          <tr>
            <th>{controlsKind() === "touch" ? "Action" : "Keys or mouse"}</th>
            <th>What it does</th>
          </tr>
        </thead>
        <tbody>
          {CONTROLS[controlsKind()].map(([keys, what]) => (
            <tr key={keys}>
              <td>{keys}</td>
              <td>{fillStation(what, GENERAL_WORDS)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function directive(name: string): ComponentChildren {
  if (name === "controls") return controlsTable();
  if (name.startsWith("help:")) return helpPage(name.slice("help:".length));
  return null;
}

/** The list of chapters, filtered by the search box. */
function Contents(props: { readonly current: Chapter; readonly onPick: () => void }): JSX.Element {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = CHAPTERS.filter((c) => c.search.includes(q));
  return (
    <>
      <input
        type="search"
        class="manual__search"
        placeholder="Search the manual"
        aria-label="Search the manual"
        value={query}
        onInput={(e) => {
          setQuery((e.target as HTMLInputElement).value);
        }}
      />
      <ol class="manual__chapters">
        {found.map((c) => (
          <li key={c.id}>
            <a
              href={hrefFor("manual", c.id)}
              aria-current={c.id === props.current.id ? "page" : undefined}
              onClick={props.onPick}
            >
              {c.title}
            </a>
          </li>
        ))}
      </ol>
      {found.length === 0 ? <p class="muted">No chapter has these words.</p> : null}
    </>
  );
}

/** The user manual: contents beside one chapter at a time (above it on a narrow screen). */
export function ManualScreen(props: { readonly chapter?: string | undefined }): JSX.Element {
  const at = Math.max(
    0,
    CHAPTERS.findIndex((c) => c.id === props.chapter),
  );
  const chapter = CHAPTERS[at];
  const [open, setOpen] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.getElementById("main")?.scrollTo(0, 0);
  }, [at]);
  if (!chapter) return <p>The manual is empty.</p>;
  const prev = CHAPTERS[at - 1];
  const next = CHAPTERS[at + 1];
  return (
    <div class="manual">
      <nav class={`manual__contents${open ? " manual__contents--open" : ""}`} aria-label="Contents">
        <button
          type="button"
          class="ui-button manual__toggle"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
          }}
        >
          Contents
        </button>
        <div class="manual__list">
          <Contents
            current={chapter}
            onPick={() => {
              setOpen(false);
            }}
          />
        </div>
      </nav>
      <article class="manual__page">
        <h2>{chapter.title}</h2>
        <Markdown
          key={chapter.id}
          class="manual__text"
          text={chapter.text}
          image={(src, alt) => figure(IMAGES.get(src), alt)}
          directive={directive}
        />
        <div class="manual__nav">
          {prev ? (
            <a class="ui-button" href={hrefFor("manual", prev.id)}>
              ‹ {prev.title}
            </a>
          ) : (
            <span />
          )}
          {next ? (
            <a class="ui-button ui-button--primary" href={hrefFor("manual", next.id)}>
              {next.title} ›
            </a>
          ) : null}
        </div>
      </article>
    </div>
  );
}

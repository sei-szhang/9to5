import type { IconTemplate } from "../core";

/** Glyph templates sampled from the notation sheet (generated; see test/importer/icons.test.ts). */
export const DEFAULT_ICON_TEMPLATES: IconTemplate[] = [
  {
    kind: "restroom",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAADwAADwAADwAAAAAAAAAADwAAHwAAH4AAP8AAf8AADwAADwAADwAADwAADwAAAAAAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "restroom",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAADwAADwAADwAAAAAADwAAH4AAHwAAHwAAHwAADwAADwAADwAADwAADwAADwAAAAAAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "elevator",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAD//wDAAwCAAQCIAQCIMQCAeQCcAQCcAQCcAQCceQCcMQCIAQCAAQCAAQDAAwD//wAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "exit",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAB//wD//wDAAQDAAQDBgQDAwQAA4QP/8QP/8QAA4QBBwQDBgQDAAQDAAwD//wAAAAAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "stairs-up",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAABgAADwAAG4AAOcAAYOAAxjAAjyAAG4AAOcAAYOAAwDAAgCAAAAAAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "stairs-down",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAAAAAAgCAA4HAAcOAAOcAAH4AAjyAA5nAAcOAAOcAAH4AADwAABgAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "printer",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAA//AAwDAAgBAAgBAAwDAH//4EAB4EAB4E//YE//YGgBYHgB4AgBAAwDAA//AAAAAAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "recycling",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAAPAAAPgAAfgAA3wAAz7AADzAADzgAABgBABwD4A4Dwf4Bwf4BwfwB4eAB/+AA/4AAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "mail",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAAAAAH//4H//4HwD4HwD4EcOYEOcYEDwYEBgYEAAYEAAYEAAYGAAYH//4H//4AAAAAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "water",
    size: 24,
    bits: "AAAAAAAAAAAAABgAADwAAC4AAEIAAYEAAYCAAwDAAgBABgBgBAAgDAAgDIAgDIAgDEAgBnhgAxDAAYGAAf8AAHwAAAAAAAAA",
    source: "default",
  },
  {
    kind: "appliance",
    size: 24,
    bits: "AAAAAAAAAAAAB//gBwDgBgBgBoBgBoBgBgBgB//gB//gBgBgBoBgBoBgBoBgBoBgBgBgBgBgBgBgB//gB//gAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "seating",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAA//ABABgDAAgDAAgDABwHgB4HgB4HgB4F//4E//YEAAYEAAYEAAYD//wB//gAwDAAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "food",
    size: 24,
    bits: "AAAAAAAAAAHgAAHgAAGAAAGAAD/4AB/4B4AYHOAYOHAQf/gQf/AQAAAQf/gQAAAQP/gAP/AgAABgAAfgAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "security",
    size: 24,
    bits: "AAAAAAAAAAAAABgAA+fADwDwCAAQCAAQCBgQCBgQCP8QCH4QCHwQCHwQDGQwDAAgBgBgAwCAA4GAAecAAH4AABgAAAAAAAAA",
    source: "default",
  },
  {
    kind: "information",
    size: 24,
    bits: "AAAAAAAAAAAAADwAAcOAAwDABgBgDBgwCAAQCAAQEAAYEBgYEBgYEBgYCBgQCBgQDBgwBgBgAwDAAf+AADwAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "credential",
    size: 24,
    bits: "AAAAAAAAAAAAADwAAGYAAGYAH+f4GGYYEH4YEAAYE4f4E4f4EAAYEAAYE8eYF8AYEkAYGAAYH//4AAAAAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "service",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAAP8AAcOAAxjABgBgDAMgDAcgCA4QCBwQCBgQCAAQCAAQCAAQCAAQAAAwAAfwAAAAAAAAAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "path",
    size: 24,
    bits: "AAAAAAAAAAAAAAAADBggDBggDBggDBggDBAgDBAgDBggDBggDBggDBhgDABgDBBgDBhgDBn4DBhgDBhgAABgAAAAAAAAAAAA",
    source: "default",
  },
  {
    kind: "warning",
    size: 24,
    bits: "AAAAABgAABgAADwAAGQAAGYAAOcAAIMAAZuAAZmAARiAAhhADhhgDBggDAAwGAAYEAAYMAAcMAAMH//4D//wB//gAAAAAAAA",
    source: "default",
  },
  {
    kind: "bicycle",
    size: 24,
    bits: "AAAAAAIAAAYAAAcAAAcAAAgAAAwAAA8AAH/AAP3gAP3gCI7wP4f/f8f/4e/hBm8QDncQDHcQAGcAAGEAAIGAAIHAAwDAAAAA",
    source: "default",
  },
  {
    kind: "workstation",
    size: 24,
    bits: "AAAAAAAAAAAAAAAAH//4P//8MAAMMAAMP//8MA4MMARsMAQsMAYMMAf8MAYMMAQsMARsMAYMMAf8EAAAAAAAAAAAAAAAAAAA",
    source: "default",
  },
];

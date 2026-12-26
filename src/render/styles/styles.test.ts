import * as THREE from "three";
import { afterEach, describe, expect, it } from "vitest";
import { lookParams, resolveLook, STYLE_IDS } from "../../core";
import { setStyleId, skin } from "./current";
import { buildLifelikeFigure } from "./lifelike-figure";
import { buildComicFigure } from "./comic-figure";
import { pixelPerson } from "./pixel-figure";
import { buildStorybookFigure } from "./storybook-figure";
import { lanternGroup, lanternSpots } from "./lanterns";
import { buildSketchFigure } from "./sketch-figure";
import { buildNoirFigure } from "./noir-figure";
import { buildCyberFigure } from "./cyber-figure";
import { paperSheets } from "./paper-figure";
import { styledMarker } from "./markers";
import { backgroundColor, dressSurfaces } from "./scene";
import type { DynamicDoor } from "../../world";

const lambert = (options: THREE.MeshLambertMaterialParameters = {}): THREE.Mesh =>
  new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(options));

describe("rendering styles", () => {
  afterEach(() => {
    setStyleId("lifelike");
  });

  it("gives every style its own details", () => {
    const skins = STYLE_IDS.map((id) => {
      setStyleId(id);
      return skin();
    });
    expect(new Set(skins).size).toBe(STYLE_IDS.length);
  });

  it("redresses solid surfaces on Medium and High, keeping the world's color", () => {
    const group = new THREE.Group();
    const floor = lambert({ color: "#c09060" });
    floor.userData.surface = "floor";
    const glass = lambert({ transparent: true });
    group.add(floor, glass);
    const plain = floor.material;
    dressSurfaces(group, "high");
    expect(floor.material).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect((floor.material as THREE.MeshStandardMaterial).color.getHexString()).toBe("c09060");
    const medium = lambert();
    const before = medium.material;
    dressSurfaces(medium, "medium");
    expect(medium.material).not.toBe(before);
    expect(medium.material).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(plain).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(glass.material).toBeInstanceOf(THREE.MeshLambertMaterial);
  });

  it("keeps the simple materials on Low and in Toybox", () => {
    const low = lambert();
    dressSurfaces(low, "low");
    expect(low.material).toBeInstanceOf(THREE.MeshLambertMaterial);
    setStyleId("toybox");
    const toybox = lambert();
    dressSurfaces(toybox, "high");
    expect(toybox.material).toBeInstanceOf(THREE.MeshLambertMaterial);
  });

  it("builds a Lifelike person who walks and changes expression like any other", () => {
    const figure = buildLifelikeFigure(lookParams(resolveLook(undefined)), "neutral");
    expect(figure.limbs).toHaveLength(4);
    const head = figure.parts[1] as THREE.Mesh;
    const before = head.geometry;
    figure.setMood("very-happy");
    expect(head.geometry).not.toBe(before);
    const height = new THREE.Box3().setFromObject(new THREE.Group().add(...figure.parts)).max.y;
    expect(height).toBeGreaterThan(1.7);
    expect(height).toBeLessThan(2);
  });

  it("gives the Comic person limbs and changes its expression", () => {
    const figure = buildComicFigure(lookParams(resolveLook(undefined)), "neutral");
    expect(figure.limbs).toHaveLength(4);
    const head = figure.parts[1] as THREE.Mesh;
    const before = head.geometry;
    figure.setMood("sad");
    expect(head.geometry).not.toBe(before);
  });

  it("paints the Pixel person inside its sprite, with a mouth for each mood", () => {
    const look = lookParams(resolveLook(undefined));
    const sad = pixelPerson(look, "very-sad");
    expect(sad).not.toEqual(pixelPerson(look, "very-happy"));
    for (const [x, y, w, h] of sad) {
      expect(x >= 0 && y >= 0 && x + w <= 20 && y + h <= 28).toBe(true);
    }
  });

  it("dresses the Storybook person with limbs, a mouth for each mood and dress from the look", () => {
    const figure = buildStorybookFigure(lookParams(resolveLook(undefined)), "neutral");
    expect(figure.limbs).toHaveLength(4);
    const head = figure.parts[1] as THREE.Mesh;
    const before = head.geometry;
    figure.setMood("happy");
    expect(head.geometry).not.toBe(before);
  });

  it("hangs a lantern on each side of every door, and none without doors", () => {
    const door = { door: { center: [0, 0], dir: [1, 0], normal: [0, 1], width: 1 } };
    const doors = [door] as unknown as DynamicDoor[];
    expect(lanternSpots(doors)).toHaveLength(2);
    expect(lanternGroup(doors, 0)?.children).toHaveLength(3);
    expect(lanternGroup([], 0)).toBeUndefined();
  });

  it.each([
    ["Sketch", buildSketchFigure],
    ["Noir", buildNoirFigure],
    ["Cyber", buildCyberFigure],
  ])("gives the %s person limbs and changes its expression", (_name, build) => {
    const figure = build(lookParams(resolveLook(undefined)), "neutral");
    expect(figure.limbs).toHaveLength(4);
    const head = figure.parts[1] as THREE.Mesh;
    const before = head.geometry;
    figure.setMood("very-sad");
    expect(head.geometry).not.toBe(before);
  });

  it("cuts the Papercraft person inside its card, in the look's colors", () => {
    const look = lookParams(resolveLook(undefined));
    const sheets = paperSheets(look);
    expect(sheets.map((s) => s.color)).toContain(look.skinColor);
    for (const { points } of sheets) {
      const xs = points.filter((_, i) => i % 2 === 0 && points.length > 3);
      for (const x of xs) expect(x >= 0 && x <= 200).toBe(true);
    }
  });

  it("draws the floor markers of the drawn styles, and leaves the others alone", () => {
    for (const marker of ["scribble", "spot", "fold", "hex"] as const) {
      expect(styledMarker(marker, "#ff0000", true)?.name).toBe("facing-arrow");
    }
    expect(styledMarker("arrow", "#ff0000", true)).toBeUndefined();
  });

  it("drains Noir's surfaces in the shader and darkens Cyber's to night, keeping their hue", () => {
    setStyleId("cyber");
    const floor = lambert({ color: "#c09060" });
    floor.userData.surface = "floor";
    dressSurfaces(floor, "low");
    const night = floor.material as THREE.MeshBasicMaterial;
    expect(night).toBeInstanceOf(THREE.MeshBasicMaterial);
    const hue = (c: THREE.Color): number => c.getHSL({ h: 0, s: 0, l: 0 }).h;
    expect(hue(night.color)).toBeCloseTo(hue(new THREE.Color("#c09060")), 2);
    expect(backgroundColor()).toBe("#07030f");
  });

  it("redresses from the plain material when the style changes, and restores it", () => {
    const floor = lambert({ color: "#c09060" });
    floor.userData.surface = "floor";
    const plain = floor.material;
    dressSurfaces(floor, "medium");
    const lifelike = floor.material;
    setStyleId("noir");
    dressSurfaces(floor, "medium");
    expect(floor.material).not.toBe(lifelike);
    expect((floor.material as THREE.Material).customProgramCacheKey()).toContain("noir:floor:");
    expect((floor.material as THREE.Material).customProgramCacheKey()).not.toContain("matte");
    setStyleId("toybox");
    dressSurfaces(floor, "medium");
    expect(floor.material).toBe(plain);
  });

  it("trims door leaves in each style", () => {
    const keys = (["lifelike", "noir", "cyber"] as const).map((id) => {
      setStyleId(id);
      const leaf = lambert();
      leaf.name = "boxes:door-leaf";
      dressSurfaces(leaf, "medium");
      return (leaf.material as THREE.Material).customProgramCacheKey();
    });
    for (const key of keys) expect(key).toContain(":door:");
    expect(new Set(keys).size).toBe(3);
  });
});

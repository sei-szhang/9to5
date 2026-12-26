import * as THREE from "three";
import { afterEach, describe, expect, it } from "vitest";
import { lookParams, resolveLook, STYLE_IDS } from "../../core";
import { setStyleId, skin } from "./current";
import { buildLifelikeFigure } from "./lifelike-figure";
import { buildComicFigure } from "./comic-figure";
import { pixelPerson } from "./pixel-figure";
import { buildStorybookFigure } from "./storybook-figure";
import { lanternGroup, lanternSpots } from "./lanterns";
import type { DynamicDoor } from "../../world";
import { dressSurfaces } from "./scene";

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
});

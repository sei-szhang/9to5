/**
 * The trim of each style's doors, drawn on the leaf in its own coordinates: `p` runs 0..1 across
 * and up a face, `s` is the leaf's width and height in meters. Only whole leaves get it, not the
 * rails around a door's window.
 */

/** Distance in meters to the edge of a panel between `a` and `b` (shares of the leaf). */
const PANEL = `
float panel(vec2 p, vec2 s, vec2 a, vec2 b){
  vec2 d = max(a - p, p - b)*s;
  return max(d.x, d.y);
}`;

/** Names the shader needs before `main`. */
export const DOOR_HEADER = `varying vec3 vP; varying vec3 vFace; varying vec2 vS;${PANEL}`;

const whole = (trim: string): string => `
  if (abs(vFace.z) > 0.5 && vS.x > 0.4 && vS.y > 1.5) {
    vec2 p = vP.xy + 0.5; vec2 s = vS;
    ${trim}
  }`;

/** A line `w` meters wide along the edge of a panel. */
const edge = (a: string, b: string, w: string): string =>
  `step(abs(panel(p, s, vec2(${a}), vec2(${b}))), ${w})`;

const TWO_PANELS = `max(${edge("0.16,0.08", "0.84,0.40", "0.014")}, ${edge("0.16,0.48", "0.84,0.90", "0.014")})`;

/** Framed panels, ink boxes, planks, iron bands, pencil lines, card insets or light seams. */
export const DOOR_TRIM = {
  matte: whole(`diffuseColor.rgb *= 1.0 - 0.35*${TWO_PANELS};`),
  shine: whole(`diffuseColor.rgb *= 1.0 - 0.35*${TWO_PANELS};`),
  comic: whole(
    `diffuseColor.rgb *= 1.0 - 0.9*max(${edge("0.0,0.0", "1.0,1.0", "0.05")}, ${edge("0.18,0.5", "0.82,0.88", "0.03")});`,
  ),
  pixel: whole(`diffuseColor.rgb *= 1.0 - 0.45*step(fract(p.x*4.0), 0.1);
    diffuseColor.rgb *= 1.0 - 0.6*step(panel(p, s, vec2(0.08,0.05), vec2(0.92,0.95)), 0.0)*step(abs(p.y - 0.5), 0.03);`),
  storybook: whole(`diffuseColor.rgb *= 1.0 - 0.5*step(fract(p.x*5.0), 0.06);
    float band = max(step(abs(p.y - 0.2), 0.035), step(abs(p.y - 0.78), 0.035));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05,.045,.04), band);`),
  sketch: whole(`diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.9,.82), .4);
    vec2 q = p + vec2(sin(p.y*23.0), sin(p.x*17.0))*0.012;
    float line = step(abs(panel(q, s, vec2(0.14,0.1), vec2(0.86,0.9))), 0.012);
    diffuseColor.rgb *= 1.0 - 0.75*line;`),
  noir: whole(`diffuseColor.rgb *= 1.0 - 0.6*max(max(${edge("0.15,0.06", "0.85,0.30", "0.016")},
      ${edge("0.15,0.36", "0.85,0.60", "0.016")}), ${edge("0.15,0.66", "0.85,0.92", "0.016")});`),
  papercraft: whole(`float inset = panel(p, s, vec2(0.14,0.1), vec2(0.86,0.9));
    if (inset < 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.97,.9), 0.28);
    diffuseColor.rgb *= 1.0 - 0.3*step(abs(inset - 0.02), 0.012);`),
  cyber:
    whole(`float lit = max(step(abs(p.x - 0.5)*s.x, 0.012), ${edge("0.06,0.04", "0.94,0.96", "0.008")});
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04,0.8,1.15), lit);`),
} as const;

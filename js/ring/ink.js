// Kleister, realistische Fassung: Drucktöne auf echten Körpern.
import * as THREE from 'three';
export const uni = { uCut: { value: 0 }, uDot: { value: 5 }, uTime: { value: 0 }, uHaze: { value: new THREE.Color('#ff9a5a') }, uHazeK: { value: 0 }, uShade: { value: new THREE.Color(.60, .42, .62) } };
// Was zwischen Kamera und Kampf steht, löst sich im Druckraster auf (Boden ausgenommen)
const CUT = 'float kF = max(smoothstep(uCut - 1.4, uCut + .3, vDist), 1. - smoothstep(.15, .5, vWy)); if (kF < .999) { vec2 kq = mat2(.819,-.574,.574,.819) * (gl_FragCoord.xy / uDot * .8); if (length(fract(kq) - .5) > kF * .74) discard; }\n';
const CUTV = '#include <project_vertex>\nvDist = length(mvPosition.xyz); vWy = (modelMatrix * vec4(transformed, 1.)).y;';
const FRAG = `
  float kL = dot(outgoingLight, vec3(.3333));
  vec2 kG = mat2(.819,-.574,.574,.819) * (gl_FragCoord.xy / uDot);
  float kD = length(fract(kG) - .5);
  vec3 kA = kAlb;
  vec3 kS1 = kA * uShade, kS2 = kA * vec3(.27,.16,.40) + vec3(.012,.004,.03);
  float kSoft = smoothstep(.10, 1.05, kL);
  vec3 kLit = kA * mix(.86, 1.10, smoothstep(.45, 1.15, kL)) ;
  float r1 = (1. - smoothstep(.34, .72, kL)) * .78, r2 = (1. - smoothstep(.06, .30, kL)) * .78;
  float d1 = 1. - smoothstep(r1 - .10, r1 + .03, kD), d2 = 1. - smoothstep(r2 - .10, r2 + .03, kD);
  d1 = mix(d1, 1., step(kL, .36)); d1 *= step(kL, .72); d2 = mix(d2, 1., step(kL, .06)); d2 *= step(kL, .30);
  vec3 kC = mix(mix(kLit, kS1, d1), kS2, d2 * .8);
  float kInk = smoothstep(.34, .72, vInk);
  kC = mix(kC, mix(kC * vec3(.42,.26,.42), vec3(.016,.009,.04), .45), kInk);
  float kHz = smoothstep(9., 46., length(vViewPosition)) * uHazeK; kC = mix(kC, uHaze, kHz);
  outgoingLight = kC;
`;
// Stoffmuster direkt auf der Ruhepose, dadurch in jeder Entfernung scharf
const PAT = `
float kBand(float x, float w) { float f = abs(fract(x) - .5) * 2., e = fwidth(x) * 2.; return 1. - smoothstep(w - e, w + e, f); }
vec3 pattern(vec3 c, float id, vec3 p) {
  if (id < .5) return c;
  if (id < 1.5) { float a = kBand(p.x * 11., .42), b = kBand(p.y * 11., .42), l = max(kBand(p.x * 11. + .5, .10), kBand(p.y * 11. + .5, .10)); return mix(c * mix(1., .34, .5 * (a + b)), vec3(.80,.70,.55), l * .55); }
  if (id < 2.5) { vec2 q = vec2(atan(p.x, p.z + .001) * .19, p.y) * 15.; q.x += .5 * mod(floor(q.y), 2.); float d = length(fract(q) - .5), e = fwidth(d); return mix(vec3(.93,.88,.78), c, smoothstep(.24 - e, .24 + e, d)); }
  if (id < 3.5) return mix(c, c * .55, kBand((p.x + p.z) * 60., .30));
  if (id < 4.5) return mix(c, c * .62, kBand(p.y * 70., .35));
  if (id < 5.5) { vec3 q = floor(p * 420.); float h = fract(sin(dot(q, vec3(12.9, 78.2, 37.7))) * 43758.5); return mix(c, c * vec3(.42,.36,.42), step(.62, h) * (1. - smoothstep(.5, 1.6, fwidth(p.x) * 420.)) + .12); }
  return c;
}\n`;
export function inkMaterial({ skinned = true, side = THREE.FrontSide, map = null, near = false } = {}) {
  const m = new THREE.MeshLambertMaterial({ side, map });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uDot: uni.uDot, uHaze: uni.uHaze, uHazeK: uni.uHazeK, uShade: uni.uShade });
    sh.vertexShader = 'attribute vec4 aCol; attribute float aPat; varying float vPat; varying vec3 vObj; varying vec3 vCol; varying float vInk;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCol = aCol.rgb * aCol.rgb; vInk = aCol.a; vPat = aPat; vObj = position;');
    sh.fragmentShader = 'varying vec3 vCol; varying float vInk; varying float vPat; varying vec3 vObj; uniform float uDot; uniform vec3 uHaze; uniform vec3 uShade; uniform float uHazeK;\n' + PAT + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 kAlb = pattern(vCol, vPat, vObj) * diffuseColor.rgb; diffuseColor.rgb = vec3(1.);')
      .replace('#include <opaque_fragment>', FRAG + '\n#include <opaque_fragment>');
    if (near) { sh.uniforms.uCut = uni.uCut; sh.vertexShader = 'varying float vDist; varying float vWy;\n' + sh.vertexShader.replace('#include <project_vertex>', CUTV); sh.fragmentShader = 'varying float vDist; varying float vWy; uniform float uCut;\n' + sh.fragmentShader.replace('vec3 kAlb = pattern', CUT + 'vec3 kAlb = pattern'); }
  };
  m.customProgramCacheKey = () => 'ink5' + (map ? 'm' : '') + near; return m;
}
export function lineMaterial(w = .0042, stat = false, near = false) {
  const m = new THREE.MeshBasicMaterial({ color: '#170f2b', side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uW = { value: w };
    sh.vertexShader = (stat ? 'attribute vec3 aSm; ' : '') + 'attribute float aLine; uniform float uW;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', 'float kDist = clamp(length((modelViewMatrix * vec4(position,1.)).xyz) / 5., .35, 2.6); vec3 transformed = position + ' + (stat ? 'aSm' : 'normal') + ' * uW * aLine * kDist;');
    if (near) { sh.uniforms.uCut = uni.uCut; sh.uniforms.uDot = uni.uDot; sh.vertexShader = 'varying float vDist; varying float vWy;\n' + sh.vertexShader.replace('#include <project_vertex>', CUTV); sh.fragmentShader = 'varying float vDist; varying float vWy; uniform float uCut; uniform float uDot;\n' + sh.fragmentShader.replace('#include <color_fragment>', CUT + '#include <color_fragment>'); }
  };
  m.customProgramCacheKey = () => 'line3' + stat + near; return m;
}

const CROWD_V = `attribute vec3 pB; attribute vec3 nB; attribute vec4 iC; attribute float iSk; attribute vec4 iMove; uniform float uTime; uniform vec4 uPush; uniform float uEx;
vec3 kU(float c) { vec3 v = vec3(floor(c / 65536.), floor(mod(c, 65536.) / 256.), mod(c, 256.)) / 255.; return v * v; }
vec3 kTint(float p) { return p > 14.5 ? kU(iSk) * 2. : p > 12.5 ? kU(iC.w) : p > 11.5 ? kU(iC.z) : p > 10.5 ? kU(iC.y) : p > 9.5 ? kU(iC.x) : vec3(1.); }
float kMix() { if (iMove.w > .5) return .5 + .5 * sin(uTime * iMove.y * (.55 + uEx * .7) + iMove.x); float g = smoothstep(iMove.z - .09, iMove.z + .09, uEx + .20 * sin(uTime * .45 + iMove.x * 3.)); return g * (.88 + .12 * sin(uTime * iMove.y * 2. + iMove.x)); }
vec3 kSway(vec3 p) { float h = clamp(p.y, 0., 1.9); float s = sin(uTime * iMove.y * .5 + iMove.x * 1.7); p.x += s * .022 * h; p.y += abs(sin(uTime * iMove.y * .5 + iMove.x)) * .10 * uEx; vec3 w = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float d = distance(w.xz, uPush.xy); p.z += uPush.w * (1. - smoothstep(.5, 1.9, d)) * .30 * h; return p; }
`;
export function crowdMaterials() {
  const u = { uPush: { value: new THREE.Vector4(0, 0, 0, 0) }, uNear: { value: 4 }, uEx: { value: .3 } }, body = new THREE.MeshLambertMaterial(), line = new THREE.MeshBasicMaterial({ color: '#170f2b', side: THREE.BackSide });
  const DIS = `float kF = smoothstep(uNear - 1.1, uNear + .5, vDist); if (kF < .999) { vec2 kq = mat2(.819,-.574,.574,.819) * (gl_FragCoord.xy / uDot * .8); if (length(fract(kq) - .5) > kF * .74) discard; }\n`;
  body.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uDot: uni.uDot, uTime: uni.uTime, uHaze: uni.uHaze, uHazeK: uni.uHazeK, uShade: uni.uShade });
    sh.vertexShader = 'attribute vec4 aCol; attribute float aPat; varying vec3 vCol; varying float vInk; varying float vDist;\n' + CROWD_V + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mix(normal, nB, kMix()));')
      .replace('#include <begin_vertex>', 'vec3 transformed = kSway(mix(position, pB, kMix())); vInk = aCol.a; vec3 kc = aCol.rgb * aCol.rgb; vCol = kc * kTint(aPat);')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvDist = length(mvPosition.xyz);');
    sh.fragmentShader = 'varying vec3 vCol; varying float vInk; varying float vDist; uniform float uDot; uniform float uNear; uniform vec3 uHaze; uniform vec3 uShade; uniform float uHazeK;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', DIS + 'vec3 kAlb = vCol * diffuseColor.rgb; diffuseColor.rgb = vec3(1.);').replace('#include <opaque_fragment>', FRAG.replace('outgoingLight = kC;', 'outgoingLight = mix(kC, kC * vec3(.74,.66,.84), .55);') + '\n#include <opaque_fragment>');
  }; body.customProgramCacheKey = () => 'crowd6';
  line.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uDot: uni.uDot, uTime: uni.uTime });
    sh.vertexShader = 'varying float vDist;\n' + CROWD_V + sh.vertexShader
      .replace('#include <begin_vertex>', 'float kk = kMix(); vec3 transformed = kSway(mix(position, pB, kk)) + normalize(mix(normal, nB, kk)) * .0075;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvDist = length(mvPosition.xyz);');
    sh.fragmentShader = 'varying float vDist; uniform float uDot; uniform float uNear;\n' + sh.fragmentShader.replace('#include <color_fragment>', DIS + '#include <color_fragment>');
  }; line.customProgramCacheKey = () => 'crowdl6';
  return { body, line, u };
}

// Einzelne Menschen aus dem Publikum mit eigenem Skelett: gleiche Farben, gleicher Druck
export function guestMaterials(tint, near) {
  const u = { uT: { value: tint.map((c) => new THREE.Vector3(...c)) }, uDim: { value: .55 }, uNear: near }, body = new THREE.MeshLambertMaterial(), line = new THREE.MeshBasicMaterial({ color: '#170f2b', side: THREE.BackSide });
  const DIS = 'float kF = smoothstep(uNear - 1.1, uNear + .5, vDist); if (kF < .999) { vec2 kq = mat2(.819,-.574,.574,.819) * (gl_FragCoord.xy / uDot * .8); if (length(fract(kq) - .5) > kF * .74) discard; }\n', far = ['#include <project_vertex>', '#include <project_vertex>\nvDist = length(mvPosition.xyz);'];
  body.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uDot: uni.uDot, uHaze: uni.uHaze, uHazeK: uni.uHazeK, uShade: uni.uShade });
    sh.vertexShader = 'attribute vec4 aCol; attribute float aPat; uniform vec3 uT[5]; varying vec3 vCol; varying float vInk; varying float vDist;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvInk = aCol.a; vCol = aCol.rgb * aCol.rgb * (aPat > 14.5 ? uT[4] : aPat > 12.5 ? uT[3] : aPat > 11.5 ? uT[2] : aPat > 10.5 ? uT[1] : aPat > 9.5 ? uT[0] : vec3(1.));').replace(...far);
    sh.fragmentShader = 'varying vec3 vCol; varying float vInk; varying float vDist; uniform float uDot; uniform float uNear; uniform float uDim; uniform vec3 uHaze; uniform vec3 uShade; uniform float uHazeK;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', DIS + 'vec3 kAlb = vCol * diffuseColor.rgb; diffuseColor.rgb = vec3(1.);').replace('#include <opaque_fragment>', FRAG.replace('outgoingLight = kC;', 'outgoingLight = mix(kC, kC * vec3(.74,.66,.84), uDim);') + '\n#include <opaque_fragment>');
  }; body.customProgramCacheKey = () => 'gast1';
  line.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uDot: uni.uDot }); sh.vertexShader = 'varying float vDist;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * .0075;').replace(...far);
    sh.fragmentShader = 'varying float vDist; uniform float uDot; uniform float uNear;\n' + sh.fragmentShader.replace('#include <color_fragment>', DIS + '#include <color_fragment>');
  }; line.customProgramCacheKey = () => 'gastl1';
  return { body, line, u };
}

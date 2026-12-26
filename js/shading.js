// Materialien pro Stil. Pro Stil genau ein Körpermaterial (plus Kontur bei Kleister),
// austauschbar für Figuren und Arenen.
import * as THREE from 'three';

export const shared = { uDot: { value: 7 }, uTime: { value: 0 } };
const cache = new Map();

const VERT_HEAD = `attribute float aGlow; varying float vGlow; varying vec3 vObj;\n`;
function patchCommon(sh, headFrag) {
  sh.uniforms.uDot = shared.uDot;
  sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow; vObj = position;');
  sh.fragmentShader = 'varying float vGlow; varying vec3 vObj; uniform float uDot;\n' + headFrag + sh.fragmentShader;
}

const makers = {
  // Siebdruck: zwei Farbtöne, dazwischen Raster in Bildschirmkoordinaten
  kleister() {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true });
    m.onBeforeCompile = (sh) => {
      patchCommon(sh, '');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 kAlb = diffuseColor.rgb; diffuseColor.rgb = vec3(1.0);')
        .replace('#include <opaque_fragment>', `
          float kL = dot(outgoingLight, vec3(.3333));
          float kMid = smoothstep(.30, .78, kL);
          vec2 kG = mat2(.819,-.574,.574,.819) * (gl_FragCoord.xy / uDot);
          float kD = length(fract(kG) - .5), kR = (1. - kMid) * .74;
          float kS = 1. - smoothstep(kR - .08, kR + .02, kD);
          kS = mix(kS, 0., step(.985, kMid));
          vec3 kShade = kAlb * vec3(.66,.42,.72);
          outgoingLight = mix(mix(kAlb, kShade, kS), kAlb, clamp(vGlow,0.,1.));
          #include <opaque_fragment>`);
    };
    return m;
  },
  // Harte Facetten mit echtem Licht
  sperrstunde() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .62, metalness: .05 });
    m.onBeforeCompile = (sh) => {
      patchCommon(sh, '');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 kAlb = diffuseColor.rgb;')
        .replace('#include <opaque_fragment>', 'outgoingLight += kAlb * vGlow * 1.6;\n#include <opaque_fragment>');
    };
    return m;
  },
  // Knete: Fingerabdrücke als prozedurale Unebenheit, weiches Streulicht
  knete() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      patchCommon(sh, `
        float kH(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float kN(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
          return mix(mix(mix(kH(i),kH(i+vec3(1,0,0)),f.x),mix(kH(i+vec3(0,1,0)),kH(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(kH(i+vec3(0,0,1)),kH(i+vec3(1,0,1)),f.x),mix(kH(i+vec3(0,1,1)),kH(i+vec3(1,1,1)),f.x),f.y),f.z); }
        float kP(vec3 p){ return length(p.xy*vec2(1.,1.4)+kN(p*7.)*.08)*170.; }
        float kClay(vec3 p){ float a=kN(p*7.), patchy=smoothstep(.55,.8,kN(p*3.3+4.));
          return a*.020 + kN(p*24.)*.004 + patchy*.0016*sin(kP(p))*(1.-smoothstep(.5,1.6,fwidth(kP(p)))); }
      `);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 kAlb = diffuseColor.rgb;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float h = kClay(vObj);
            float hx = dFdx(h), hy = dFdy(h); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
            vec3 gr = sign(det) * (hx * r1 + hy * r2); normal = normalize(abs(det) * normal - gr * .9); }`)
        .replace('#include <opaque_fragment>', 'outgoingLight += kAlb * (.05 + vGlow * .7);\n#include <opaque_fragment>');
    };
    return m;
  },
};

export function bodyMaterial(styleId) {
  if (!cache.has(styleId)) { const m = makers[styleId](); m.customProgramCacheKey = () => 'body-' + styleId; cache.set(styleId, m); }
  return cache.get(styleId);
}

export function outlineMaterial(style, width = style.outline) {
  const key = `line-${style.id}-${width}`;
  if (!cache.has(key)) {
    const m = new THREE.MeshBasicMaterial({ color: '#1d1433', side: THREE.BackSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uW = { value: width };
      sh.vertexShader = 'attribute vec3 aOut; uniform float uW;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', 'vec3 transformed = position + aOut * uW;')
        // leicht versetzte Druckplatte
        .replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.xy += vec2(.0016, -.0022) * gl_Position.w;');
    };
    m.customProgramCacheKey = () => key; cache.set(key, m);
  }
  return cache.get(key);
}

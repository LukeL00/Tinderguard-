// The finishing touches: water and lava, cloud shadows, weather, broken shells and wreckage, and the glow over the whole picture.
import * as T from 'three';
import { Kit, clock } from './models.js';
// Simplex noise by Ian McEwan, Ashima Arts (webgl-noise, MIT licence)
const SNOISE = `vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}vec2 mod289(vec2 x){return x-floor(x*(1./289.))*289.;}vec3 permute(vec3 x){return mod289(((x*34.)+10.)*x);}
float snoise(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);vec2 i=floor(v+dot(v,C.yy)),x0=v-i+dot(i,C.xx),i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=mod289(i);vec3 p=permute(permute(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.)),m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);m=m*m;m=m*m;vec3 x=2.*fract(p*C.www)-1.,h=abs(x)-.5,ox=floor(x+.5),a0=x-ox;m*=1.79284291400159-.85373472095314*(a0*a0+h*h);vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;return 130.*dot(m,g);}`;
const patchMat = (m, key, frag) => { m.customProgramCacheKey = () => key; m.onBeforeCompile = s => { s.uniforms.uT = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;'); s.fragmentShader = frag(s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT;\n' + SNOISE)) }; return m };
// shadows of clouds drifting over the ground
export const clouds = (m, on) => on ? patchMat(m, 'clouds', f => f.replace('#include <color_fragment>', '#include <color_fragment>\nfloat cl = snoise(vW.xz * .085 + vec2(uT * .03, uT * .012)) + .45 * snoise(vW.xz * .23 + vec2(uT * .04, 0.)); diffuseColor.rgb *= 1. - .3 * smoothstep(.1, .95, cl);')) : m;
export function fluid(kind) {
  if (kind === 'lava') return patchMat(new T.MeshStandardMaterial({ color: '#2a1410', roughness: .9 }), 'lava', f => f.replace('#include <emissivemap_fragment>', 'vec2 q = vW.xz * .55; float a = snoise(q + vec2(uT * .05, uT * .03)), b = snoise(q * 2.1 + a * .7 - vec2(uT * .08, 0.)); float k = smoothstep(.55, .0, abs(a * .7 + b * .35)); totalEmissiveRadiance += mix(vec3(.5, .05, .0), vec3(2.2, .75, .12), k * k) * (.35 + k);'));
  const night = kind === 'night'; return patchMat(new T.MeshStandardMaterial({ color: night ? '#16304a' : '#2b86a0', roughness: .13, metalness: .3 }), 'water' + kind, f => f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec2 q = vW.xz * 1.6; float n1 = snoise(q + vec2(uT * .22, uT * .1)), n2 = snoise(q * 1.9 - vec2(uT * .17, uT * .26)); normal = normalize(normal + vec3(n1 * .13 + n2 * .09, n2 * .12 - n1 * .07, 0.));')
    .replace('#include <emissivemap_fragment>', `float w1 = snoise(vW.xz * vec2(1.1, 2.2) + vec2(uT * .15, 0.)), w2 = snoise(vW.xz * 3.1 + vec2(-uT * .2, uT * .1)); float foam = smoothstep(.62, .95, w1 * .7 + w2 * .45); totalEmissiveRadiance += vec3(${night ? '.10,.16,.24' : '.5,.6,.62'}) * foam * .5;`));
}
// things in the air: snow, embers, dust, pollen, ash
const AIR = { snow: ['#ffffff', 420, .05, -1.1, .5], ember: ['#ff8a3a', 170, .035, .9, .5], dust: ['#f4dcae', 110, .035, .06, 1.6], pollen: ['#fff6c0', 110, .03, .1, .35], ash: ['#b8b0a8', 150, .035, -.35, .5], mist: ['#a8c4ff', 90, .04, .05, .4] };
export class Weather {
  constructor(s) { this.s = s }
  set(kind) {
    if (this.m) { this.s.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); this.m = null } const a = AIR[kind]; if (!a) return; const [col, n, size, vy, vx] = a, g = new T.BufferGeometry, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: kind === 'ember' ? T.AdditiveBlending : T.NormalBlending, uniforms: { uT: clock, c: { value: new T.Color(col).multiplyScalar(kind === 'ember' ? 2.5 : 1) }, k: { value: 600 }, z: { value: size }, v: { value: new T.Vector2(vx, vy) } }, vertexShader: 'uniform float uT,k,z;uniform vec2 v;varying float a;void main(){vec3 p=position;float h=7.;p.y=fract(p.y+uT*v.y/h*(.6+p.x*.8));p.x=fract(p.x+uT*v.x/24.*(.5+p.z)+sin(uT*.7+p.z*40.)*.008);a=smoothstep(0.,.1,p.y)*smoothstep(1.,.75,p.y);vec3 w=vec3(p.x*24.-12.,p.y*h,p.z*24.-12.);vec4 q=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*q;gl_PointSize=max(1.5,z*k/-q.z*(.6+.8*fract(p.z*91.)));}', fragmentShader: 'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,a*.8*smoothstep(.5,.2,d));\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.s.add(this.m);
  }
  step(t, cam) { if (this.m) this.m.material.uniforms.k.value = this.h || 900 }
}
// Bits of shell fly off by simple rules. Wrecked vehicles come apart with real physics (cannon-es).
const O = new T.Object3D, C = new T.Color, V = new T.Vector3, R = Math.random;
export class Debris {
  constructor(view) {
    this.v = view; this.bits = []; const half = new T.SphereGeometry(1, 9, 5, 0, Math.PI, 0, Math.PI * .5); this.m = new T.InstancedMesh(half, new T.MeshStandardMaterial({ roughness: .3, metalness: .15, side: T.DoubleSide }), 220); this.m.castShadow = true; this.m.frustumCulled = false; this.m.count = 0; this.m.setColorAt(0, C.set('#fff')); view.s.add(this.m);
    const W = this.w = new T.PhysWorld({ gravity: new T.PhysVec3(0, -11, 0) }); W.allowSleep = true; W.defaultContactMaterial.friction = .5; W.defaultContactMaterial.restitution = .32; W.solver.iterations = 5; const g = new T.PhysBody({ mass: 0, shape: new T.PhysPlane }); g.quaternion.setFromEuler(-Math.PI / 2, 0, 0); W.addBody(g); this.parts = []; this.posts = [];
    const G = f => { const k = new Kit; f(k); return k.build() }; this.kinds = [['plate', G(k => k.box(0, 0, 0, .42, .06, .3, '#8a4422', { m: .4, ro: .5 }).sph(.14, .04, .08, .03, '#d8c0a0', { m: .8, n: 6 }).sph(-.14, .04, -.08, .03, '#d8c0a0', { m: .8, n: 6 })), [.21, .03, .15]], ['wheel', G(k => k.cyl(0, 0, 0, .16, .12, '#26272c', { rx: 1.571, n: 16 }).cyl(0, 0, 0, .08, .14, '#b5561f', { rx: 1.571, m: .5 })), [.15, .15, .06]], ['pipe', G(k => k.rod(0, 0, 0, .05, .5, '#4a4f58', { m: .6 }).rod(.24, 0, 0, .07, .06, '#2a2b2f', { m: .6 })), [.26, .05, .05]], ['block', G(k => k.box(0, 0, 0, .24, .2, .22, '#5a4436', { m: .4, r: .08 }).box(0, .06, 0, .26, .04, .24, '#e8a02c')), [.12, .1, .11]]].map(([n, g, h]) => { const m = new T.InstancedMesh(g, view.mat, 24); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; view.s.add(m); return { m, h } });
  }
  crack(x, y, h, col, size, crowd) { // two halves of a shell, thrown apart
    if (this.bits.length > (crowd ? 90 : 200)) return; this.v.w(x, y, h, V); for (let i = 0; i < (crowd ? 1 : 2); i++) { const a = R() * 6.28 + i * 3.14, s = 1.1 + R() * 1.3; this.bits.push({ x: V.x, y: V.y, z: V.z, vx: Math.cos(a) * s, vy: 2.6 + R() * 1.6, vz: Math.sin(a) * s, r: R() * 6, w: 8 + R() * 10, t: 0, s: size * .72, col }) }
  }
  wreck(x, y, k, G) {
    if (this.v.q < 1) return; const n = FOES[k].boss ? 16 : k === 'buggy' ? 5 : k === 'crusher' ? 8 : 12; this.v.w(x, y, .5, V); for (const p of this.posts) this.w.removeBody(p); this.posts = []; for (const t of G.tw) if (Math.hypot(t.x - x, t.y - y) < 2.6) { const b = new T.PhysBody({ mass: 0, shape: new T.PhysBox(new T.PhysVec3(.28, .35, .28)) }), q = this.v.w(t.x, t.y, .35); b.position.set(q.x, q.y, q.z); this.w.addBody(b); this.posts.push(b) }
    for (let i = 0; i < n; i++) { while (this.parts.length > 60) this.w.removeBody(this.parts.shift().b); const kind = i % 4, K = this.kinds[kind], b = new T.PhysBody({ mass: 1, shape: new T.PhysBox(new T.PhysVec3(...K.h)), angularDamping: .25, linearDamping: .05 }), a = R() * 6.28, s = 1 + R() * 2.6; b.allowSleep = true; b.sleepSpeedLimit = .25; b.position.set(V.x + Math.cos(a) * .2, .45 + R() * .5, V.z + Math.sin(a) * .2); b.velocity.set(Math.cos(a) * s, 3 + R() * 3.4, Math.sin(a) * s); b.angularVelocity.set((R() - .5) * 18, (R() - .5) * 18, (R() - .5) * 18); this.w.addBody(b); this.parts.push({ b, kind, t: 0 }) }
  }
  step(dt) {
    let n = 0; for (const b of this.bits) { b.t += dt; b.vy -= 11 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.w * dt; if (b.y < .04) { b.y = .04; if (b.vy < -.6) { b.vy *= -.35; b.vx *= .5; b.vz *= .5; b.w *= .4 } else { b.vy = b.vx = b.vz = b.w = 0 } } if (n < 220) { const s = b.s * Math.min(1, (1.1 - b.t) * 4); O.position.set(b.x, b.y, b.z); O.rotation.set(b.r, b.r * .7, b.r * 1.3); O.scale.setScalar(Math.max(.001, s)); O.updateMatrix(); this.m.setMatrixAt(n, O.matrix); this.m.setColorAt(n++, C.set(b.col)) } } this.bits = this.bits.filter(b => b.t < 1.1);
    this.m.count = n; this.m.visible = n > 0; if (n) { this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true }
    if (this.parts.length && dt > 0) this.w.step(1 / 60, dt, 3); for (const K of this.kinds) K.n = 0; for (const p of this.parts) { p.t += dt; const K = this.kinds[p.kind]; if (K.n >= 24) continue; O.position.copy(p.b.position); O.quaternion.copy(p.b.quaternion); O.scale.setScalar(Math.max(.001, Math.min(1, (5 - p.t) * 2))); O.updateMatrix(); K.m.setMatrixAt(K.n++, O.matrix) } while (this.parts.length && this.parts[0].t > 5) this.w.removeBody(this.parts.shift().b); for (const K of this.kinds) { K.m.count = K.n; K.m.visible = K.n > 0; if (K.n) K.m.instanceMatrix.needsUpdate = true }
  }
  clear() { this.bits = []; for (const p of this.parts) this.w.removeBody(p.b); this.parts = [] }
}
// Glow, richer colour and darker edges, by the "postprocessing" library. Soft corner shade by N8AO.
export class Finish {
  constructor(view) { this.v = view }
  use(q) {
    const v = this.v; if (this.c) { this.c.dispose(); this.c = null } if (q < 2) { v.r.toneMapping = T.ACESFilmicToneMapping; v.r.toneMappingExposure = 1; v.recompile(); return }
    try {
      v.r.toneMapping = T.NoToneMapping; const c = this.c = new T.EffectComposer(v.r, { frameBufferType: T.HalfFloatType, multisampling: q > 2 ? 0 : Math.min(devicePixelRatio > 2.4 ? 2 : 4, v.r.capabilities.maxSamples) /* dense screens need less smoothing, and memory is tight there */ }); c.addPass(new T.RenderPass(v.s, v.cam)); if (q > 2) { const a = new T.N8AOPostPass(v.s, v.cam, v.W || 100, v.H || 100); Object.assign(a.configuration, { aoRadius: .7, distanceFalloff: .6, intensity: 2.6, halfRes: true, gammaCorrection: false }); a.setQualityMode('Low'); c.addPass(a) }
      this.bloom = new T.BloomEffect({ mipmapBlur: true, luminanceThreshold: 1, luminanceSmoothing: .25, intensity: 1.05, radius: .72 }); const fx = [this.bloom, new T.ToneMappingEffect({ mode: T.ToneMappingMode.ACES_FILMIC }), new T.HueSaturationEffect({ saturation: .1 }), new T.VignetteEffect({ offset: .28, darkness: .42 })]; if (q > 2) fx.unshift(new T.SMAAEffect({ preset: T.SMAAPreset.MEDIUM })); c.addPass(new T.EffectPass(v.cam, ...fx)); if (v.W) c.setSize(v.W, v.H, false); v.recompile();
    } catch (e) { console.warn(e); this.c = null; v.r.toneMapping = T.ACESFilmicToneMapping; v.recompile() }
  }
  size(W, H) { this.v.weather && (this.v.weather.h = H * this.v.r.getPixelRatio()); if (this.c) this.c.setSize(W, H, false) }
  draw(dt) { const v = this.v; if (this.c) this.c.render(dt); else { v.r.setRenderTarget(null); v.r.render(v.s, v.cam) } }
}

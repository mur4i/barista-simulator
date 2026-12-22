// Surface of the drink: incompressible flow on the GPU, where poured milk pushes the crema aside.
import * as THREE from 'three';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HEAD = `varying vec2 v;uniform sampler2D uV,uP,uD;uniform float dt;uniform vec4 jet,ink;uniform vec2 push;
#define PI 3.14159265
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}
float disc(vec2 q){return 1.-smoothstep(.93,.99,length(q));}
float spot(vec2 q){vec2 d=q-jet.xy;return exp(-dot(d,d)/(jet.z*jet.z));}`;
const N = 256, M = 1024;
export function createLatte(renderer) {
  const rt = (n, f = THREE.LinearFilter) => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, minFilter: f, magFilter: f, depthBuffer: false });
  let v0 = rt(N), v1 = rt(N), p0 = rt(N), p1 = rt(N), d0 = rt(M), d1 = rt(M); const dv = rt(N), small = rt(64);
  const U = { uV: { value: null }, uP: { value: null }, uD: { value: null }, uS: { value: null }, dt: { value: 0 }, jet: { value: new THREE.Vector4(0, 0, 0.1, 0) }, ink: { value: new THREE.Vector4() }, push: { value: new THREE.Vector2() }, seed: { value: 1 } };
  const mk = (body, extra = '') => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: HEAD + extra + body, depthTest: false, depthWrite: false });
  const T = (1 / N).toFixed(8);
  const mVel = mk(`void main(){vec2 q=v*2.-1.;vec2 u=texture2D(uV,v-texture2D(uV,v).xy*dt*.5).xy;u*=exp(-dt*2.1);u+=push*spot(q)*dt;gl_FragColor=vec4(u*disc(q),0,1);}`);
  const mDiv = mk(`void main(){vec2 q=v*2.-1.;const float h=${T};float L=texture2D(uV,v-vec2(h,0)).x,R=texture2D(uV,v+vec2(h,0)).x,B=texture2D(uV,v-vec2(0,h)).y,A=texture2D(uV,v+vec2(0,h)).y;
    float s=jet.w*(spot(q)/(PI*jet.z*jet.z)-1./PI);gl_FragColor=vec4(((R-L+A-B)*.5/(2.*h)-s)*disc(q),0,0,1);}`);
  const mPre = mk(`uniform sampler2D uS;float at(vec2 o){vec2 w=v+o;return length(w*2.-1.)>.98?texture2D(uP,v).x:texture2D(uP,w).x;}
    void main(){const float h=${T};gl_FragColor=vec4((at(vec2(h,0))+at(vec2(-h,0))+at(vec2(0,h))+at(vec2(0,-h))-texture2D(uS,v).x*4.*h*h)*.25,0,0,1);}`);
  const mSub = mk(`float at(vec2 o){vec2 w=v+o;return length(w*2.-1.)>.98?texture2D(uP,v).x:texture2D(uP,w).x;}
    void main(){const float h=${T};vec2 g=vec2(at(vec2(h,0))-at(vec2(-h,0)),at(vec2(0,h))-at(vec2(0,-h)))/(4.*h);gl_FragColor=vec4((texture2D(uV,v).xy-g)*disc(v*2.-1.),0,1);}`);
  // Dye: x white foam, y crema tone (streaks), z how much milk went under the surface.
  const mDye = mk(`void main(){vec2 q=v*2.-1.;vec2 b=v-texture2D(uV,v).xy*dt*.5;vec2 c=b-texture2D(uV,b).xy*0.;vec3 d=texture2D(uD,c).xyz;
    float k=d.x;d.x+=k*(1.-k)*(k-.5)*min(dt*14.,.5);float s=spot(q);float core=smoothstep(.36,.62,s);
    d.x=mix(d.x,ink.x,core*ink.w);d.y=mix(d.y,ink.y,smoothstep(.12,.7,s)*ink.w*.55);d.z=mix(d.z,ink.z,smoothstep(.02,.6,s)*ink.w*.12);gl_FragColor=vec4(clamp(d,0.,1.),1);}`);
  const mInit = mk(`uniform float seed;void main(){vec2 q=v*2.-1.+seed;float w=fbm(q*2.2);gl_FragColor=vec4(0.,clamp(.2+.75*fbm(q*3.+w*2.4),0.,1.),0.,1.);}`);
  const mCopy = mk(`void main(){vec4 s=vec4(0);for(int i=0;i<16;i++)s+=texture2D(uD,v+(vec2(i%4,i/4)-1.5)/256.);gl_FragColor=vec4(s.xyz/16.,1);}`);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mInit); quad.frustumCulled = false; scene.add(quad);
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  const S = {
    get tex() { return d0.texture; }, busy: 0,
    reset(seed = 1) { const o = renderer.getRenderTarget(); U.seed.value = seed; run(mInit, d0); for (const t of [v0, p0]) { renderer.setRenderTarget(t); renderer.setClearColor(0, 1); renderer.clear(); } renderer.setRenderTarget(o); S.busy = 0; },
    // x,y in -1..1 of the surface; rate is the area pushed per second; foam 0..1 is what floats.
    step(dt, j) {
      if (j) S.busy = 1.6; else if ((S.busy -= dt) < 0) return; const o = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false; U.dt.value = dt;
      if (j) { U.jet.value.set(j.x, j.y, j.r, j.rate); U.push.value.set(j.px || 0, j.py || 0); U.ink.value.set(j.foam, j.tone, j.under ?? 0, Math.min(1, dt * (j.k || 22))); } else { U.jet.value.w = 0; U.push.value.set(0, 0); U.ink.value.w = 0; }
      U.uV.value = v0.texture; run(mVel, v1); [v0, v1] = [v1, v0]; U.uV.value = v0.texture; run(mDiv, dv); U.uS.value = dv.texture;
      for (let i = 0; i < 36; i++) { U.uP.value = p0.texture; run(mPre, p1); [p0, p1] = [p1, p0]; } U.uP.value = p0.texture; run(mSub, v1); [v0, v1] = [v1, v0];
      U.uV.value = v0.texture; U.uD.value = d0.texture; run(mDye, d1); [d0, d1] = [d1, d0]; renderer.setRenderTarget(o); renderer.autoClear = auto;
    },
    // Reads a 64x64 copy: coverage, left-right balance around the pour axis and edge sharpness.
    judge() {
      const o = renderer.getRenderTarget(); U.uD.value = d0.texture; run(mCopy, small); const b = new Uint16Array(64 * 64 * 4); renderer.readRenderTargetPixels(small, 0, 0, 64, 64, b); renderer.setRenderTarget(o);
      const at = (x, y) => THREE.DataUtils.fromHalfFloat(b[(y * 64 + x) * 4]); let n = 0, w = 0, mir = 0, tot = 0, edge = 0, cy = 0;
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { if (Math.hypot(x - 31.5, y - 31.5) > 29) continue; const a = at(x, y); n++; w += a; cy += a * (y - 31.5); mir += Math.min(a, at(x, 63 - y)); tot += a; if (a > 0.25 && a < 0.75) edge++; }
      return { white: w / n, sym: tot ? mir / tot : 0, blur: edge / n, off: tot ? cy / tot / 30 : 0 };
    },
  }; S.reset(); return S;
}
// Shared look of coffee and milk surfaces, patched into a physical material.
export function drinkMaterial(latte) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.28, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.12, envMapIntensity: 0.9 }); m.u = { tD: { value: null }, uCrema: { value: 0 }, uMilk: { value: 0 } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, m.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vS;uniform sampler2D tD;uniform float uCrema,uMilk;
    float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
    vec2 bub(vec2 p){vec2 i=floor(p),f=fract(p);float d=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h2(i+g),h2(i+g+7.7));float r=length(g+o-f)-.34*h2(i+g+3.1);if(r<d){d=r;id=h2(i+g+1.3);}}return vec2(d,id);}`)
    .replace('#include <color_fragment>', `vec3 dy=texture2D(tD,vS).xyz;vec2 q=vS*2.-1.;float rr=length(q);
    vec3 cre=mix(vec3(.105,.035,.010),vec3(.42,.185,.055),smoothstep(.12,.85,dy.y));cre=mix(vec3(.018,.006,.002),cre,uCrema);
    cre=mix(cre,mix(vec3(.36,.155,.052),vec3(.56,.29,.12),dy.y),dy.z*.85*uMilk);
    vec2 b1=bub(vS*78.),b2=bub(vS*31.+9.);float rim=smoothstep(.62,.99,rr);float hole=smoothstep(.05,-.06,b1.x)*step(.62-rim*.35,b1.y)*(1.-dy.x)*uCrema;float big=smoothstep(.04,-.08,b2.x)*step(.93-rim*.12,b2.y)*(1.-dy.x)*uCrema;
    cre*=1.-.42*hole-.4*big;vec3 wh=vec3(.90,.835,.735)-.03*h2(floor(vS*900.));wh*=mix(vec3(.93,.88,.80),vec3(1.),smoothstep(.55,.97,dy.x));
    diffuseColor.rgb=mix(cre,wh,smoothstep(.22,.78,dy.x));diffuseColor.rgb*=1.-.35*smoothstep(.955,1.,rr);float gHole=hole+big;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.2,.36,max(dy.x,uCrema*.7));')
    .replace('#include <normal_fragment_maps>', `vec3 wp=-vViewPosition;float hh=gHole*-.00022+dy.x*.00012;vec3 dx=dFdx(wp),dyy=dFdy(wp);vec3 r1=cross(dyy,normal),r2=cross(normal,dx);float det=dot(dx,r1);normal=normalize(abs(det)*normal-sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2));`); };
  m.onBeforeRender = () => { m.u.tD.value = latte.tex; }; return m;
}

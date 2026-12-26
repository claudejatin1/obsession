// The lens. One full-screen pass does grain, vignette, aberration, film styles, sanity distortion and grading;
// bloom, motion blur and depth of field are added on stronger machines.
import * as THREE from 'three';

const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COMPOSITE = `
uniform sampler2D a,bl,prev,dep;uniform vec2 res;uniform float t,grain,ca,vig,bloom,expo,sane,hurt,flash,fade,style,mixS,burn,bright,trail,dof,focus,neg,shake;uniform vec3 tint;varying vec2 u;
float h(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 smp(vec2 v){return texture2D(a,v).rgb;}
void main(){
  vec2 v=u,c=u-.5;float r2=dot(c,c);float sil=style==1.?mixS:0.,gia=style==2.?mixS:0.,vhs=style==3.?mixS:0.;
  float s=1.-sane;                                   // 0 calm, 1 gone
  v+=vec2(sin(v.y*9.+t*1.3),cos(v.x*7.+t))*s*s*.012; v=.5+(v-.5)*(1.-s*.05*sin(t*.9));
  v+=(vec2(h(vec2(floor(t*14.),1.)),h(vec2(floor(t*14.),2.)))-.5)*vec2(.002,.005)*(sil+shake*3.);
  if(vhs>0.){float l=floor(v.y*240.);v.x+=(h(vec2(l,floor(t*30.)))-.5)*.0022*vhs;float w=fract(t*.07);float q=smoothstep(.05,0.,abs(v.y-w));v.x+=q*.03*vhs*(h(vec2(l,t))-.3);if(v.y<.03)v.x+=.05*h(vec2(l,floor(t*20.)))*vhs;}
  float k=(ca+s*1.8+hurt*3.+vhs*1.5)*.0032;vec2 o=c*k*(.4+r2*4.);vec3 col;
  if(k>.0004){col=vec3(smp(v+o).r,smp(v).g,smp(v-o).b);}else col=smp(v);
  if(dof>0.){float z=texture2D(dep,v).r;z=.1*90./(90.-z*(90.-.1));float q=clamp(abs(z-focus)/focus,0.,1.)*dof;vec3 b=vec3(0.);for(int i=0;i<10;i++){float an=float(i)*2.4;b+=smp(v+vec2(cos(an),sin(an)*res.x/res.y)*sqrt(float(i)+.5)*.0042*q);}col=mix(col,b/10.,step(.02,q));}
  col+=texture2D(bl,v).rgb*bloom;
  col*=expo*bright*tint;col=mix(col,texture2D(prev,u).rgb,trail);
  vec3 raw=col;col=aces(col*1.3);
  float l=dot(col,vec3(.27,.66,.07));
  if(sil>0.){float g=smoothstep(.02,.72,pow(l,.8))*1.12;vec3 b=g*vec3(1.,.95,.84);float x=floor(u.x*420.);b+=step(.9975,h(vec2(x,floor(t*7.))))*.35*h(vec2(x,3.));b*=.88+.12*h(vec2(floor(t*16.),5.));float d=step(.9994,h(floor(u*vec2(190.,110.))+floor(t*12.)));b=mix(b,vec3(.05),d);b*=smoothstep(.72,.42,length(c*vec2(1.15,1.)));col=mix(col,b,sil);}
  if(gia>0.){vec3 g=mix(vec3(l),col,1.75);g=pow(max(g,0.),vec3(1.12));col=mix(col,g,gia);}
  if(vhs>0.){vec3 g=col;float bl2=dot(smp(v+vec2(.006,0.)),vec3(.3,.6,.1));g=mix(vec3(l),g,.82)+vec3(.004,.002,.009);g.r+=bl2*.05;g*=.9+.1*sin(u.y*res.y*1.6);g*=1.+(h(vec2(floor(u.y*220.),floor(t*30.)))-.5)*.22;col=mix(col,g,vhs);}
  if(neg>0.){vec3 g=1.-pow(max(col,0.),vec3(.36));g=pow(g*.86,vec3(2.4));g=mix(vec3(dot(g,vec3(.33))),g,.35)*vec3(.86,.97,1.05);col=mix(col,g,neg);}
  float sat=1.-s*.55;col=mix(vec3(dot(col,vec3(.3,.6,.1))),col,sat);
  col*=1.-vig*smoothstep(.12,.62,r2*(1.35+s*.9));
  col=mix(col,vec3(.32,.0,.01)*(.5+l),hurt*smoothstep(.06,.4,r2)*.85);
  if(burn>0.){float q=n2(u*4.+t*.2)*.6+n2(u*13.)*.3;float e=smoothstep(burn-.12,burn,q+.12);col=mix(vec3(1.4,.75,.25)*smoothstep(burn-.2,burn-.02,q+.12)*(1.-e)+vec3(1.,.96,.86)*(1.-step(burn-.1,q+.12)),col,e);}
  col=mix(col,vec3(1.,.97,.9),flash);col*=1.-fade;
  col=pow(max(col,0.),vec3(1./2.2));                  // grain sits on the finished print, so blacks stay black
  float gr=h(floor(u*res)+fract(t*7.13)*91.7)-.5;col+=gr*(grain+s*.03+sil*.04)*(.45+.9*sqrt(l))*(1.-fade);
  gl_FragColor=vec4(col,1.);
}`;
const BLUR = 'uniform sampler2D a;uniform vec2 d;uniform float th;varying vec2 u;void main(){vec3 c=vec3(0.);float w[5];w[0]=.227;w[1]=.194;w[2]=.121;w[3]=.054;w[4]=.016;for(int i=-4;i<=4;i++){int j=i<0?-i:i;float k=j==0?w[0]:j==1?w[1]:j==2?w[2]:j==3?w[3]:w[4];vec3 s=texture2D(a,u+d*float(i)).rgb;if(th>0.)s=max(s-th,0.)*min(1.,2./(1.+max(s.r,max(s.g,s.b))));c+=s*k;}gl_FragColor=vec4(c,1.);}';
const COPY = 'uniform sampler2D a;varying vec2 u;void main(){gl_FragColor=vec4(min(texture2D(a,u).rgb,vec3(8.)),1.);}';

export class Lens {
  constructor(renderer, q) {
    this.r = renderer; this.q = q; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const f = (v) => ({ value: v }); this.u = { a: f(null), bl: f(null), prev: f(null), dep: f(null), res: f(new THREE.Vector2()), t: f(0), grain: f(0.055), ca: f(1), vig: f(0.95), bloom: f(q.bloom ? 0.55 : 0), expo: f(1), sane: f(1), hurt: f(0), flash: f(0), fade: f(0), style: f(0), mixS: f(0), burn: f(0), bright: f(1), trail: f(0), dof: f(0), focus: f(4), neg: f(0), shake: f(0), tint: f(new THREE.Vector3(1, 1, 1)) };
    const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false }); this.comp = mk(COMPOSITE, this.u); this.bu = { a: f(null), d: f(new THREE.Vector2()), th: f(0) }; this.blur = mk(BLUR, this.bu); this.cu = { a: f(null) }; this.copy = mk(COPY, this.cu);
    this.black = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.black.needsUpdate = true;
  }
  resize(w, h) {
    this.free(); this.w = w; this.h = h; const o = { type: THREE.HalfFloatType, samples: this.q.msaa }; this.main = new THREE.WebGLRenderTarget(w, h, o); if (this.q.dof) { this.main.depthTexture = new THREE.DepthTexture(w, h); }
    if (this.q.bloom) { const s = [w >> 2, h >> 2]; this.b1 = new THREE.WebGLRenderTarget(...s, { type: THREE.HalfFloatType, depthBuffer: false }); this.b2 = this.b1.clone(); } if (this.q.motion) this.hist = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { type: THREE.HalfFloatType, depthBuffer: false }); this.u.res.value.set(w, h); this.first = true;
  }
  free() { for (const k of ['main', 'b1', 'b2', 'hist']) { this[k]?.depthTexture?.dispose(); this[k]?.dispose(); this[k] = null; } }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    const r = this.r, u = this.u; r.setRenderTarget(this.main); r.clear(); r.render(scene, camera); u.a.value = this.main.texture; u.dep.value = this.main.depthTexture ?? this.black; if (!this.main.depthTexture) u.dof.value = 0;
    if (this.b1) { this.bu.a.value = this.main.texture; this.bu.d.value.set(1.6 / this.b1.width, 0); this.bu.th.value = 0.75; this.pass(this.blur, this.b1); this.bu.a.value = this.b1.texture; this.bu.d.value.set(0, 1.6 / this.b1.height); this.bu.th.value = 0; this.pass(this.blur, this.b2); this.bu.a.value = this.b2.texture; this.bu.d.value.set(3.4 / this.b1.width, 0); this.pass(this.blur, this.b1); this.bu.a.value = this.b1.texture; this.bu.d.value.set(0, 3.4 / this.b1.height); this.pass(this.blur, this.b2); u.bl.value = this.b2.texture; } else u.bl.value = this.black;
    u.prev.value = this.hist && !this.first ? this.hist.texture : this.black; const tr = u.trail.value; if (!this.hist || this.first) u.trail.value = 0; this.pass(this.comp, null); u.trail.value = tr; if (this.hist) { this.cu.a.value = this.main.texture; this.pass(this.copy, this.hist); this.first = false; }
  }
}

// Quality presets. Nothing in the game depends on an effect that a lower preset removes.
export const QUALITY = {
  low: { level: 0, scale: 0.7, tex: 256, aniso: 1, lights: 3, shadow: 0, teamLights: 1, bloom: false, motion: false, dof: false, msaa: 0, mirrors: 0, dust: 120, rain: 250, view: 26, screen: 256, screenFps: 4 },
  medium: { level: 1, scale: 0.85, tex: 512, aniso: 4, lights: 5, shadow: 512, teamLights: 2, bloom: true, motion: false, dof: false, msaa: 0, mirrors: 256, dust: 320, rain: 700, view: 34, screen: 384, screenFps: 8 },
  high: { level: 2, scale: 1, tex: 512, aniso: 8, lights: 7, shadow: 1024, teamLights: 3, bloom: true, motion: true, dof: true, msaa: 0, mirrors: 512, dust: 700, rain: 1400, view: 42, screen: 512, screenFps: 14 },
  ultra: { level: 3, scale: 1, tex: 1024, aniso: 16, lights: 9, shadow: 2048, teamLights: 3, bloom: true, motion: true, dof: true, msaa: 4, mirrors: 1024, dust: 1200, rain: 2400, view: 52, screen: 768, screenFps: 24 },
};

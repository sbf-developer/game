// Rain, snow and blown sand in the air, all moved on the graphics card. A drop is a clear bead that
// shows the light behind and above it, so it is drawn in the colour of the sky, thin and smeared by
// the shutter along its own path past the eye. What lies overhead is drawn once from above into a
// small height map, so nothing falls through a roof, a bridge or a deck, and eaves can drip.
const downfall = (() => {
  const SPAN = 48, SIDE = 160, LAP = 64, DRIPS = 420, DROPS_ = 11000, MARKS_ = 900, blowRun = new T.Vector3(), eye = new T.Vector3(), was = new T.Vector3(), sweep = new T.Vector3();
  // ---- The land and roofs, seen from the clouds ----
  const roof = new T.WebGLRenderTarget(SIDE, SIDE, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false });
  const above = new T.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 1, 260), stage = new T.Scene(), twins = [], ball = new T.Sphere(), base = { value: 0 };
  above.up.set(0, 0, -1); stage.matrixWorldAutoUpdate = false;
  const tall = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { base }, vertexShader: "attribute float flex;varying float h,l;void main(){vec4 w=modelMatrix*vec4(position,1.);h=w.y;l=flex;gl_Position=projectionMatrix*viewMatrix*w;}", fragmentShader: "uniform float base;varying float h,l;void main(){gl_FragColor=vec4(h-base,l,0.,1.);}" });
  const roofAt = { value: new T.Vector4(0, 0, 0, 0) }; // x, z, base height, known
  let mapped = -99, count_ = 0;
  function lookDown() {
    count_ = 0; const reach = SPAN * .71;
    const walk = o => { if (!o.visible || o === shower || o.isLight || o.isSkinnedMesh) return; const g = o.geometry, m = o.material;
      if (o.isMesh && !o.isInstancedMesh && o.castShadow && g && !(Array.isArray(m) ? m.every(q => q.transparent) : m.transparent)) { if (!g.boundingSphere) g.computeBoundingSphere(); ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (ball.radius > 1.4 && hypot(ball.center.x - x, ball.center.z - z) < reach + ball.radius) { const w = twins[count_] || (twins[count_] = new T.Mesh(g, tall), stage.add(twins[count_]), twins[count_]); w.matrixAutoUpdate = false; w.frustumCulled = true; w.visible = true; w.geometry = g; w.matrixWorld.copy(o.matrixWorld); count_++; } }
      for (const c of o.children) walk(c); };
    walk(scene); for (let i = count_; i < twins.length; i++) { twins[i].visible = false; twins[i].geometry = quad; }
    base.value = y; above.position.set(x, y + 120, z); above.lookAt(x, y, z); above.updateMatrixWorld(); const target = renderer.getRenderTarget(), auto = renderer.autoClear, shade = renderer.shadowMap.needsUpdate, col = renderer.getClearColor(new T.Color()), al = renderer.getClearAlpha();
    renderer.autoClear = true; renderer.shadowMap.needsUpdate = false; renderer.setClearColor(0, 0); renderer.setRenderTarget(roof); renderer.render(stage, above); renderer.setRenderTarget(target); renderer.setClearColor(col, al); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = shade;
    roofAt.value.set(x, z, y, 1); mapped = t;
  }
  // ---- Shared words ----
  const lampAt = lamps.pool.map(() => new T.Vector4()), lampHue = lamps.pool.map(() => new T.Vector3());
  const U = { roofMap: { value: roof.texture }, roofAt, run: { value: blowRun }, way: { value: new T.Vector3() }, sweep: { value: sweep }, laps: { value: 0 }, clock: time, amount: { value: 0 }, big: { value: .5 }, snow: { value: 0 }, sand: { value: 0 }, gale: { value: 0 }, pix: { value: .001 }, sky: { value: scene.fog.color }, tint: { value: new T.Color(0xd9b27c) }, glow: boltGlow, daylight: sunLevel, lampAt: { value: lampAt }, lampHue: { value: lampHue }, dry: { value: 0 }, drip: { value: 0 }, eye: { value: eye }, grain: { value: grain }, wide: { value: 26 } };
  const words = `uniform sampler2D roofMap;uniform vec4 roofAt,glow;uniform vec3 run,way,sweep,sky,tint;uniform float laps,clock,amount,big,snow,sand,gale,pix,daylight,dry,drip;uniform vec4 lampAt[4];uniform vec3 lampHue[4];
 vec2 over(vec2 p){vec2 u=(p-roofAt.xy)/${SPAN}.;if(roofAt.w<.5||max(abs(u.x),abs(u.y))>.49)return vec2(-900.,0.);vec4 r=texture2D(roofMap,vec2(u.x,-u.y)+.5);return r.a<.5?vec2(0.,0.):vec2(r.r+roofAt.z,r.g);}
 vec3 lit(vec3 p){vec3 c=vec3(0.),v=normalize(p-cameraPosition);for(int i=0;i<4;i++){vec3 l=lampAt[i].xyz-p;float d2=dot(l,l),r=lampAt[i].w;if(r<=0.||d2>r*r)continue;c+=lampHue[i]*(.35+2.4*pow(max(0.,dot(v,l/sqrt(d2+.001))),5.))*(1.-d2/(r*r))/(.5+d2);}return c*.32+vec3(.75,.82,1.)*glow.w*.7;}
 float h1(float a){return fract(sin(a*12.9898)*43758.5453);}`;
  const quad = new T.PlaneGeometry(2, 2);
  const many = (n, put) => { const g = new T.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute("position", quad.attributes.position); const a = new Float32Array(n * 4), b = new Float32Array(n * 4); for (let i = 0; i < n; i++) put(i, a, b, i * 4); g.setAttribute("seed", new T.InstancedBufferAttribute(a, 4)); g.setAttribute("more", new T.InstancedBufferAttribute(b, 4)); g.instanceCount = n; return g; };
  const add = (g, m, order) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = order; o.castShadow = o.receiveShadow = false; o.visible = false; scene.add(o); return o; };

  // ---- Drops and flakes ----
  // Three rooms of air wrap round the eye: a few drops close by, more beyond, and a crowd far off.
  const drops = many(DROPS_ + DRIPS, (i, a, b, k) => { const c = i < DRIPS ? 3 : i % 15 < 3 ? 0 : i % 15 < 9 ? 1 : 2; a.set([hash(i, 118), hash(i, 119), hash(i, 120), c], k); b.set([hash(i, 121), hash(i, 122), hash(i, 123), hash(i, 124)], k); });
  const shower = add(drops, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: U,
    vertexShader: `attribute vec4 seed,more;${words}
 varying vec2 q;varying vec3 tone;varying vec4 look;
 void out_(){gl_Position=vec4(2.,2.,2.,1.);}
 void main(){q=position.xy;tone=vec3(0.);look=vec4(0.);float k=more.x;vec3 p,vel;float thick,gain=1.,flake=0.,shut=.021;
 if(seed.w>2.5){ // A bead that swells on an edge, lets go and falls.
   if(drip<.05||more.w>drip||roofAt.w<.5){out_();return;}
   vec2 c=mod(seed.xz*26.-cameraPosition.xz,26.)-13.+cameraPosition.xz,s=(more.y<.5?vec2(1.,0.):vec2(0.,1.))*(more.z<.5?.30:-.30),e=c;float hi=over(c).x,lo=hi;bool got=false;
   for(int i=0;i<9;i++){e+=s;lo=over(e).x;if(hi-lo>1.3&&lo>-800.){got=true;break;}hi=lo;}
   float T_=.9+1.6*k,a=fract(clock/T_+seed.y)*T_;p=vec3(e.x,hi-.05-4.9*a*a,e.y)-s.xyy*vec3(.35,0.,0.)-vec3(0.,0.,s.y*.35);
   if(!got||p.y<lo||hi>cameraPosition.y+14.){out_();return;}vel=vec3(0.,-9.8*a-.4,0.);thick=.0034;gain=1.7;p-=cameraPosition;
 }else{
   float B=seed.w<.5?7.:seed.w<1.5?13.:28.;vec3 box=vec3(B,min(B,18.),B);flake=step(more.w,snow)*(1.-step(more.w,sand));bool dust=more.w<sand;
   float D=.6+(.4+3.8*pow(k,1.5))*big,v=dust?.35:flake>.5?.85+.75*more.y+.5*more.y*k:9.65-10.3*exp(-.6*D);
   v=max(1.,floor(v*${LAP}./box.y+.5))*box.y/${LAP}.;
   vec3 sway=vec3(0.),swing=vec3(0.);if(flake>.5){float r=.05+.24*more.z,w=.7+2.3*more.y,f=w*clock+k*40.,g=w*.81*clock+more.z*30.;sway=r*vec3(sin(f)+.4*sin(2.3*g),.30*sin(2.*f),cos(g)+.4*cos(1.9*f));swing=r*w*vec3(cos(f),.6*cos(2.*f),-.81*sin(g));}
   p=mod(seed.xyz*box+run+sway-vec3(0.,v*laps,0.)-cameraPosition,box)-.5*box;vel=vec3(way.x,-v,way.z)+swing;
   vec3 at=p+cameraPosition;vec2 H=over(at.xz);if(at.y<H.x&&(H.y<.02||more.y>.34||at.y<H.x-7.)||at.y<0.){out_();return;}
   if(dry>.5&&length(p.xz)<2.6){out_();return;}
   float edge=1.-smoothstep(.36,.49,max(abs(p.x)/box.x,max(abs(p.y)/box.y*.96,abs(p.z)/box.z)));gain=edge;
   // The farther rooms start where the nearer ones thin out.
   if(seed.w>.5)gain*=smoothstep(B*.12,B*.24,length(p));
   thick=dust?.0022:flake>.5?.0055+.0145*k*k:.0006*D;
 }
 float d=length(p);vec3 e_=p/max(d,.01),vr=vel-sweep,al=vr-e_*dot(vr,e_);float sp=length(al);vec3 along=sp>.05?al/sp:normalize(cross(e_,vec3(1.,0.,.01))),side_=normalize(cross(along,e_));
 float blur=.0042*max(0.,1.5/max(d,.25)-1.),min_=d*pix*(flake>.5?.95:.62),w=max(thick+blur*(flake>.5?1.8:.45),min_);
 float cover_=thick/w,len=min(.62,sp*shut)*.5;
 if(flake>.5){float a=more.z*6.28+clock*(more.y-.5)*1.6,tum=.80+.20*sin(clock*(1.+2.*more.y)+k*20.);len=min(.30,max(0.,sp-1.5)*.009)*.5;if(len<w){vec3 u=along*cos(a)+side_*sin(a);side_=normalize(cross(u,e_));along=u;}p+=side_*q.x*w*tum+along*q.y*(w+len);look=vec4(1.,min(1.,.30+blur/thick*.6+min_/thick*.25),more.z*6.28,len/w);gain*=min(1.,1.7*pow(cover_,.75))*(.70+.30*more.z);}
 else{len=max(len,w);p+=side_*q.x*w+along*q.y*len;look=vec4(0.,0.,k,0.);gain*=min(.50,2.1*pow(cover_,.85))*(.30+.90*more.z);}
 gain*=smoothstep(.28,.85,d);vec3 at=p+cameraPosition;
 // Against the sky a drop is a shade darker than what is behind it; against wood and stone, brighter.
 float up=smoothstep(-.06,.34,e_.y);tone=sky*(flake>.5?mix(1.75,.84,up):mix(1.62,.68,up));tone=mix(tone,tint.rgb*(.12+.88*daylight),more.w<sand&&seed.w<2.5?1.:0.)+lit(at)*(flake>.5?1.6:1.);
 float haze=exp(-d*d*.0004);look.w=gain*haze;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
    fragmentShader: `varying vec2 q;varying vec3 tone;varying vec4 look;void main(){float a;
 if(look.x>.5){float g=atan(q.y,q.x),r=length(q)/(.76+.13*sin(3.*g+look.z)+.10*sin(5.*g+look.z*2.7));a=(1.-smoothstep(1.-look.y,1.,r))*(.86+.14*sin(q.x*5.+look.z)*sin(q.y*6.));}
 else{float c=1.-q.x*q.x,l=1.-abs(q.y);a=c*smoothstep(0.,.45,l)*(.82+.18*sin(q.y*(9.+9.*look.z)+look.z*30.));}
 a*=look.w;if(a<.004)discard;gl_FragColor=vec4(tone,a);}` }), 6);

  // ---- Where they land: beads thrown up, fine spray in a downpour, and snow blown along the ground ----
  const landing = add(many(MARKS_, (i, a, b, k) => { a.set([hash(i, 218), hash(i, 219), hash(i, 220), i % 9 < 5 ? 0 : i % 9 < 7 ? 1 : 2], k); b.set([hash(i, 221), hash(i, 222), hash(i, 223), hash(i, 224)], k); }), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: U,
    vertexShader: `attribute vec4 seed,more;${words}
 varying vec2 q;varying vec4 look;varying vec3 tone;void main(){q=position.xy;look=vec4(0.);tone=sky;gl_Position=vec4(2.,2.,2.,1.);if(roofAt.w<.5)return;bool white=more.w<snow;
 vec3 fwd=-vec3(viewMatrix[0][2],0.,viewMatrix[2][2]);float T_=white?1.7+1.3*more.x:seed.w>1.5?.7+.5*more.x:.13+.05*big+.07*more.x,c=clock/T_+more.y,id=floor(c),a=c-id,B=white?26.:seed.w<.5?7.:20.;
 vec2 s=vec2(h1(id*.713+seed.x*91.),h1(id*.377+seed.z*57.))*B+(white?run.xz*.8:vec2(0.)),mid=cameraPosition.xz+fwd.xz*B*.34,P=mod(s-mid,B)-.5*B+mid;vec2 H=over(P);if(H.x<-800.||(H.y>.02&&!white))return;
 vec3 at=vec3(P.x,max(0.,H.x),P.y);float d=distance(at,cameraPosition);if(abs(H.x-cameraPosition.y)>9.||d<.5)return;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);float al,edge=1.-smoothstep(.36,.49,max(abs(P.x-mid.x),abs(P.y-mid.y))/B);
 if(white){float blow=clamp((gale-5.)*.16,0.,1.);if(blow<.02||more.z>.75)return;vec3 w=normalize(vec3(way.x,0.,way.z)+1e-4);at+=w*q.x*(.7+.8*more.x);at.y+=.02+(q.y*.5+.5)*(.10+.22*more.z);if(abs(dot(normalize(at-cameraPosition),w))>.93)return;look=vec4(2.,a,more.x*50.,.20*blow*sin(3.14*a)*edge);tone=sky*1.10;}
 else if(seed.w>1.5){float k=amount*big;if(k<.45)return;at+=r*q.x*(.16+.30*a);at.y+=.02+(q.y*.5+.5)*(.07+.10*a);look=vec4(2.,a,more.x*50.,.13*(k-.4)*sin(3.14*a)*edge);tone=sky*1.12;}
 else{float z=(.020+.040*more.z*more.z)*(.5+.9*big),px=max(z,d*pix*1.6);if(more.w>amount*1.05)return;at+=r*q.x*px*1.5;at.y+=(q.y*.5+.5)*px*1.7;look=vec4(1.,a,more.x*50.,min(.62,pow(z/px,1.4)*.8)*edge);tone=sky*1.35;}
 tone+=lit(at);gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
    fragmentShader: `varying vec2 q;varying vec4 look;varying vec3 tone;uniform sampler2D grain;void main(){float v=0.,a=look.y;vec2 p=vec2(q.x,q.y*.5+.5);
 if(look.x>1.5){float n=texture2D(grain,(p*vec2(5.,2.)+vec2(look.z-a*2.,look.z))/256.).r;v=(1.-q.x*q.x)*(1.-p.y)*smoothstep(0.,.12,p.y+.04)*smoothstep(.25,.75,n);}
 else{for(int i=0;i<5;i++){float f=float(i),s=(f-2.)*.42+.16*sin(look.z+f*2.),h=.75+.25*sin(look.z*1.7+f*4.);vec2 b=vec2(s*a,h*3.3*a*(1.-a)*.9);v+=1.-smoothstep(.04,.17,length((p-b)*vec2(1.,1.1)));}v+=.8*(1.-smoothstep(.0,.16,length(p*vec2(.7,2.6)-vec2(0.,.1))))*(1.-a);v*=1.-a*a;}
 v=min(1.,v)*look.w;if(v<.004)discard;gl_FragColor=vec4(tone,v);}` }), 5);

  // ---- Curtains: the crowd of drops too far off to tell apart, thicker and thinner as gusts pass ----
  const veil = add(new T.CylinderGeometry(1, 1, 2.4, 40, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, uniforms: U,
    vertexShader: "uniform float wide;varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position*wide,1.);}",
    fragmentShader: `uniform sampler2D grain;uniform vec3 way,sky;uniform vec4 glow;uniform float laps,clock,amount,big,snow,sand,wide;varying vec3 r;float n(vec2 q){return texture2D(grain,q/256.).r;}
 void main(){float a=atan(r.z,r.x),h=r.y*wide,fall=max(.6,-way.y),lean=clamp(dot(way.xz,vec2(-sin(a),cos(a)))/fall,-5.,5.),u=(a+lean*r.y)*40.7437;
 float gust=.5+.5*sin(3.*a+clock*.21+1.3*sin(2.*a-clock*.13)+h*.06*lean),part=.5+.5*sin(7.*a-clock*.34+gust*3.);
 float s=n(vec2(u*15.,h*1.1+laps*9.*1.1))*.55+n(vec2(u*9.+71.,h*.7+laps*9.*.7))*.45,f=smoothstep(.70,.92,n(vec2(u*6.,h*5.+laps*fall*5.)))+.7*smoothstep(.72,.92,n(vec2(u*4.+31.,h*3.4+laps*fall*3.4)));
 float shut_=smoothstep(1.15,.45,abs(r.y)),rain_=(1.-snow)*pow(amount,1.4)*(.04+.13*gust*part+.08*big*gust)*(.60+.75*smoothstep(.35,.75,s)),snow_=snow*amount*(.06+.10*gust+.42*f);
 float v=(rain_+snow_)*shut_*(1.-sand);if(v<.004)discard;gl_FragColor=vec4(sky*mix(1.10,.97,smoothstep(0.,.5,r.y))*(1.+.35*snow)+glow.w*vec3(.4,.45,.6),min(.7,v));}` }), 4);

  // dt, how much falls, drop size, share of snow, share of sand, down and sideways speed, whether anything may fall here
  function frame(dt, o) {
    cam.getWorldPosition(eye); if (dt) { const q = hypot(eye.x - was.x, eye.y - was.y, eye.z - was.z); if (q < 6) sweep.lerp(was.subVectors(eye, was).divideScalar(dt), 1 - Math.exp(-dt * 14)); else sweep.set(0, 0, 0); was.copy(eye); } else sweep.multiplyScalar(.8);
    const f = U, on = o.on && realm === "home" && !inside, level = qualityIndex; f.way.value.set(o.wx, -(o.down), o.wz); blowRun.set((blowRun.x + o.wx * dt) % 360, 0, (blowRun.z + o.wz * dt) % 360); f.laps.value = (f.laps.value + dt) % LAP;
    f.amount.value = min(1, o.amount); f.big.value = o.big; f.snow.value = o.snow; f.sand.value = o.sand; f.gale.value = weather.gale; f.dry.value = o.roofed ? 1 : 0; f.wide.value = max(26, roofRadius + 3); f.pix.value = 2 * Math.tan(cam.fov * PI / 360) / max(1, renderer.domElement.height);
    f.drip.value = level && o.snow < .5 ? max(0, min(1, weather.rain * 1.2 + (weather.wet - .25) * .8)) : 0;
    lamps.pool.forEach((l, i) => { lampAt[i].set(l.position.x, l.position.y, l.position.z, l.intensity > .01 ? l.distance || 14 : 0); lampHue[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity); });
    const D = max(f.amount.value, o.sand), falls = D > .01, wet = f.drip.value > .05;
    shower.visible = on && !o.hall && (falls || wet); landing.visible = on && !o.hall && level > 0 && o.amount > .02; veil.visible = on && o.amount > .05 && o.sand < .5;
    if (shower.visible) drops.instanceCount = falls ? DRIPS + floor(DROPS_ * [.30, .62, 1][level] * min(1, o.snow > .5 ? .50 + .50 * D : D * .65)) : DRIPS;
    if (landing.visible) landing.geometry.instanceCount = floor(MARKS_ * [0, .55, 1][level]);
    const far_ = hypot(x - roofAt.value.x, z - roofAt.value.y) > 7 || abs(y - roofAt.value.z) > 20 || t < mapped;
    if (level && (shower.visible || landing.visible) && (far_ && t - mapped > .2 || t - mapped > (passageDeck || railway.aboard ? .7 : 3) || t < mapped)) lookDown(); if (!level) roofAt.value.w = 0;
  }
  return { frame, shower, landing, veil, roof, roofAt: roofAt.value, uniforms: U, lookDown, get casters() { return count_; } };
})();
const shower = downfall.shower;

// A small circular history lets flattened grass spring back after contact.
// Reserve slots for the player so a herd cannot erase the player's trail.
const meadowMarks=Array.from({length:12},()=>new T.Vector4(0,0,0,-10));
const playerTrack={};
let footMark=0,hoofMark=0;
function meadowTouch(o,r){
  const player=o===playerTrack;
  const u=player?x:o.x,h=player?y:o.y,v=player?z:o.z;
  if(!player&&hypot(u-x,v-z)>23)return;
  if(t-o.lastPress<.105||abs(h-ground(u,v))>.22)return;
  o.lastPress=t;
  const i=player?footMark++%5:5+hoofMark++%7;
  meadowMarks[i].set(u,h,v,t);
  if((player&&hypot(travelX,travelZ)<.18)||t-brushPoint.value.w<.24)return;
  for(let a=floor((u-3)/32);a<=floor((u+3)/32);a++)
    for(let b=floor((v-3)/32);b<=floor((v+3)/32);b++){
      const tree=chunks.get(a+","+b)?.objects.find(p=>p.h&&!p.gone&&
        !(p.shakenUntil>t)&&hypot(p.x-u,p.z-v)<p.r+r+.56&&abs(h-p.y)<1.5);
      if(!tree)continue;
      brushPoint.value.set(u,h,v,t);
      tree.shakenUntil=t+1.2;arbor.tremble(tree);
      return;
    }
}

// One instanced draw per nearby tile. Preserve world RNG and harvest IDs.
const leavesMaterial = new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: {
    atlas: { value: woodland },
    clock: time,
    haze: { value: scene.fog.color },
    gloom: { value: 0 },
    daylight: sunLevel,
    season: seasonTint,
    wind: gust,
    brushPoint,
    prints:{value:meadowMarks},
    windPower,
    reach: { value: 30 },
  },
  vertexShader:
    windField +
    `
 uniform float clock,daylight,gloom,season,reach;
 uniform vec4 prints[12],brushPoint;
 uniform vec4 wind;uniform float windPower;
 attribute vec4 anchor,shape;
 varying vec2 sampleAt;
 varying vec3 tint;
 varying float depth,opacity;
 varying vec3 blade;
 void main(){
 float species=shape.z;
 blade=vec3(uv,species<.5?1.+fract(anchor.x*7.31+anchor.z*3.17):0.);
 bool crown=species>1.5;
 vec2 dir=vec2(cos(shape.y),sin(shape.y));
 vec3 p=anchor.xyz;
 depth=distance(p,cameraPosition);
 float range=crown?reach*1.65:reach;
 if(depth>range){gl_Position=vec4(2.,2.,2.,1.);return;}
 float fade=1.-smoothstep(range*.71,range,depth);
 vec2 corner=uv-vec2(.5,0.);
 float w=anchor.w;
 p.xz+=dir*corner.x*w*fade;
 p.y+=corner.y*shape.x*(crown?1.:fade);
 vec2 delta=p.xz-wind.xz;
 float push=wind.w*(1.-smoothstep(0.,6.,distance(wind.xyz,p)));
 float breeze=.73+.34*sin(clock*.81+anchor.x*.15+anchor.z*.08);
 float flutter=sin(clock*1.9+p.x*.66+p.z*.34)+.27*sin(clock*4.2+p.z);
 p.xz+=uv.y*(vec2(.09,.044)*flutter*windPower*breeze+delta*push*.16)*(crown?1.:.52);
 p.xz+=windPower*woodlandWind(anchor.xyz,clock)*(crown?1.:.56*uv.y);
 float contact=0.;
 if(!crown&&depth<29.){
   vec2 bend=vec2(0.);
   for(int i=0;i<12;i++){
     vec3 gap=anchor.xyz-prints[i].xyz;
     float strength=(1.-smoothstep(.07,.88,clock-prints[i].w))*
       (1.-smoothstep(.04,.44,dot(gap,gap)));
     if(strength>contact){contact=strength;bend=gap.xz;}
   }
   p.xz+=bend*contact*uv.y*.73;
   p.y-=contact*shape.x*.65*uv.y;
 }else if(crown){
   float age=clock-brushPoint.w;
   vec2 gap=p.xz-brushPoint.xz;
   float brush=(1.-smoothstep(.06,1.19,age))*(1.-smoothstep(.12,2.25,dot(gap,gap)));
   p.xz+=gap*brush*.31*sin(age*12.)*uv.y;
 }
 p.y-=push*uv.y*.27;
 p.y+=flutter*windPower*.031*uv.x*uv.y;

 sampleAt=(vec2(mod(species,2.),1.-floor(species*.5))+.008+.984*uv)*.5;
 opacity=fade;
 float dapple=.93+.107*sin(anchor.x*2.7+anchor.z*1.84+flutter*.45);
 dapple*=.95+.12*sin(dot(anchor.xz,vec2(.83,1.31))+clock*.36);
 if(crown){
   dapple*=.71+.31*uv.y+.09*sin(anchor.y*4.+anchor.z);
 }else{
   float clusterTone=sin(anchor.x*.78+sin(anchor.z))*cos(anchor.z*.51);
   dapple*=(.73+.39*uv.y+.13*clusterTone)*(1.-.24*contact);
 }
 tint=mix(vec3(.69,.85,.77),vec3(1.04,1.04,.78),uv.y)*dapple*shape.w*(.63+.42*uv.y)*(.24+.76*daylight);
 if(species==6.) sampleAt.y=(.008+.984*uv.y)*.5;
 if(species==1.)tint*=vec3(.70,.76,.62);
 tint*=1.-.30*gloom;
 if(species==2.||species==6.)tint*=mix(vec3(.76,1.,.84),vec3(1.95,.59,.22),smoothstep(.23,.72,season));
 if(species==6. && season<.1)tint=-tint;
 if(species==4.){
 sampleAt.y=(.008+.984*uv.y)*.5;
 tint*=vec3(1.72,.59,.26);
 }
 if(crown)tint=mix(tint,vec3(1.44),smoothstep(.78,1.,season)*.61);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
  fragmentShader: `
 uniform sampler2D atlas;
 uniform vec3 haze;
 varying vec2 sampleAt;
 varying vec3 tint;
 varying float depth,opacity;
 varying vec3 blade;
 float chance(float a,float b){return fract(sin(a*12.9898+b*78.233)*43758.5453);}
 // Each card carries separate tapering blades with their own height, curve and
 // tone. Edges use screen derivatives so tufts stay fine instead of matting.
 vec4 grassBlades(vec2 uv,float seed){
   uv.x=.5+(uv.x-.5)/(.34+.66*smoothstep(0.,.85,uv.y));
   if(abs(uv.x-.5)>.5)return vec4(0.);
   vec4 best=vec4(0.);float soft=min(.02,fwidth(uv.x)*1.1);
   for(int k=0;k<3;k++){
     float layer=float(k),n=11.+layer*3.,q=uv.x*n+layer*.37;
     for(int j=-1;j<2;j++){
       float id=floor(q)+float(j),r=chance(id,seed*9.+layer),s=chance(id+31.,seed*5.+layer);
       float rim=(id+.5-layer*.37)/n*2.-1.;
       if(abs(rim)>1.)continue;
       float tall=(.38+.60*r)*(1.-.42*rim*rim),v=uv.y/tall;
       if(v>1.)continue;
       float x=(q-id-.5-(s-.5)*1.9*v*v-rim*.8*v*v)/n,w=(.30+.16*s)/n*(1.-v*v);
       float cover=smoothstep(w+soft,w-soft,abs(x));
       if(cover>best.a)best=vec4(mix(.42,1.28,uv.y)*(.80+.42*s),mix(0.,1.,step(.86,r)),x/max(w,.0001),cover);
     }
   }
   return best;
 }
 void main(){
 if(blade.z>.5){
   vec4 b=grassBlades(blade.xy,blade.z);
   if(b.a*opacity<.38||depth<.48)discard;
   vec3 c=mix(vec3(.40,.56,.17),vec3(.80,.72,.36),b.y*.75)*tint*b.x*(1.-.16*b.z*sign(b.z)*.5);
   gl_FragColor=vec4(mix(c,pow(haze,vec3(.455)),smoothstep(9.,92.,depth)*.45),1.);
   return;
 }
 vec4 tex=texture2D(atlas,sampleAt);
 float pigment=1.-min(tex.r,min(tex.g,tex.b));
 if(tex.a*opacity<.29||pigment<.51||depth<.48)discard;
 vec3 c=max(vec3(.015),tex.rgb-.42*(1.-pigment))*tint;
 if(tint.r<0.)c=vec3(1.,.65,.76)*(-tint.r)*1.48;
 gl_FragColor=vec4(mix(c,pow(haze,vec3(.455)),smoothstep(9.,92.,depth)*.45),1.);
 }`,
});
function understory(c) {
  const g = new T.InstancedBufferGeometry();
  const plane = new T.PlaneGeometry(1, 1);
  g.index = plane.index;
  g.setAttribute("position", plane.attributes.position);
  g.setAttribute("uv", plane.attributes.uv);
  const roots = [],
    forms = [];
  function add(u, w, v, width, height, angle, kind, value) {
    roots.push(u, w, v, width);
    forms.push(height, angle, kind, value);
  }
  for (const o of c.objects) {
    if (o.gone) continue;
    const start = roots.length;
    if (o.h && o.name !== "Date palm" && !arbor.treeLike(o)) {
      const fir = o.name === "Silver fir",
        h = o.h;
      for (let j = 0; j < (fir ? 30 : 66); j++) {
        const a = j * 2.4 + h,
          t = j / (fir ? 30 : 66);
        const width = fir
          ? 0.77 + 0.46 * hash(floor(o.x * 4), floor(o.z * 7))
          : 0.77 + 0.45 * hash(floor(o.x * 5) + j, floor(o.z * 3));
        const r = h * width * (fir ? 0.215 - 0.159 * t : 0.36 - 0.17 * t);
        const w = h * (fir ? 0.36 - 0.21 * t : 0.39);
        const level = fir ? 0.155 + 0.814 * t : 0.38 + 0.51 * t;
        add(
          o.x + sin(a) * r,
          o.y + h * level,
          o.z + cos(a) * r,
          w,
          w * 0.87,
          -a,
          fir ? 3 : o.cherry ? 6 : o.name === "Amber maple" ? 4 : 2,
          0.91 + 0.27 * t,
        );
      }
    } else if (["Wild iris", "Sunbell", "Snowdrop"].includes(o.name)) {
      for (let i = 0; i < 2; i++)
        add(o.x, o.y - 0.065, o.z, 0.69, 0.66, i * 1.57 + o.x, 1, 1.02);
    }
    if (roots.length > start) o.sprays = { start, end: roots.length };
  }
  c.treetopCount = roots.length / 4;
  for (let i = 0; i < c.meadow.length; i += 3) {
    const u = c.meadow[i],
      w = c.meadow[i + 1],
      v = c.meadow[i + 2];
    const seed = hash(i + c.a, c.b),
      angle = seed * tau;
    const h = 0.27 + seed * 0.31;
    for (let j = 0; j < 3; j++) {
      if (typeof sward !== "undefined" && !(j === 1 && seed > 0.94)) continue;
      const a = angle + j * 1.047;
      add(
        u + 0.16 * sin(a),
        w - 0.075,
        v + 0.16 * cos(a),
        h * 1.75,
        h * 1.18,
        a,
        j === 1 && seed > 0.94 ? 1 : 0,
        0.91 + 0.24 * seed,
      );
    }
  }
  g.setAttribute(
    "anchor",
    new T.InstancedBufferAttribute(new Float32Array(roots), 4),
  );
  g.setAttribute(
    "shape",
    new T.InstancedBufferAttribute(new Float32Array(forms), 4),
  );
  g.instanceCount = roots.length / 4;
  for (const o of c.objects)
    if (o.sprays) o.sprays.buffer = g.attributes.anchor;
  const m = new T.Mesh(g, leavesMaterial);
  // Cover uses world coordinates. Expand terrain bounds for overhanging branches.
  if (!c.land.geometry.boundingSphere) c.land.geometry.computeBoundingSphere();
  g.boundingSphere = c.land.geometry.boundingSphere.clone();
  g.boundingSphere.radius += 6;
  c.land.add(m);
  c.cover = m;
}
function woodlandFrame(c, d) {
  const range = [17, 31, 43][qualityIndex];
  leavesMaterial.uniforms.reach.value = range;
  const show = d < range * 1.65 + 24 && y < 66 && y > -2;
  if (show && !c.cover) understory(c);
  if (c.cover) {
    const g = c.cover.geometry;
    g.instanceCount =
      d > range + 24 ? c.treetopCount : g.attributes.anchor.count;
    c.cover.visible = show && g.instanceCount > 0;
  }
}

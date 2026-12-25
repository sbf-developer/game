// Mipmapped noise shared by the sky, water and landscape.
const grain = new T.DataTexture(
  Uint8Array.from({ length: 65536 }, (_, i) => hash(i, 29) * 256),
  256,
  256,
  T.RedFormat,
);
grain.wrapS = grain.wrapT = T.RepeatWrapping;
grain.generateMipmaps = true;
grain.magFilter = T.LinearFilter;
grain.minFilter = T.LinearMipMapLinearFilter;
grain.needsUpdate = true;
const field = `uniform sampler2D grain;
float n(vec2 q){return texture2D(grain,q/256.).r;}
float fb(vec2 q){return n(q)*.52+n(q*2.08)*.26+n(q*4.25)*.14+n(q*8.15)*.08;}`;
// What scars.js presses into the ground near the traveller, read by the land's shader.
const groundMarks = { map: { value: null }, mid: { value: new T.Vector3() }, count: { value: 0 }, ice: { value: 0 }, damp: { value: 0 }, bowls: { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, -1, 0)) }, rings: { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, -99, 0)) } };
const rainAmount = { value: 0 },
  dampGround = { value: 0 };
sky.material.uniforms = { rain: rainAmount, grain: { value: grain }, t: time };
sky.material.fragmentShader =
  field +
  "uniform float t,rain;" +
  sky.material.fragmentShader.replace(
    "gl_FragColor",
    `
 vec2 q=d.xz/max(.01,d.y+.06)*2.1+vec2(.014*t,0.);
 float cloud=fb(q);
 float lace=fb(q*4.6-.027*t);
 cloud+=.24*(lace-.5);
 c*=mix(vec3(1.),vec3(.62,.80,.98),smoothstep(.06,.68,d.y));
 c+=vec3(.47,.27,.11)*exp(-9.*r);

 c=mix(c,mix(vec3(.53,.626,.735)+.19*lace,vec3(1.,.972,.90),smoothstep(.42,.74,cloud)),smoothstep(.48,.69,cloud)*smoothstep(.005,.15,d.y)*smoothstep(.04,.16,r));
 float silver=pow(max(0.,1.-r*.87),6.)*smoothstep(.3,.55,cloud);
 vec2 axis=d.xy-normalize(solar).xy;
 float theta=atan(axis.y,axis.x);
 float rays=.5+.24*sin(theta*17.+t*.09)+.15*cos(theta*27.-t*.07)+.11*sin(theta*41.);
 float shafts=pow(max(0.,rays),3.)*exp(-3.9*r)*smoothstep(.0,.13,r)*smoothstep(.0,.2,solar.y)*(1.-rain)*(1.-smoothstep(.54,.76,cloud));
 c+=vec3(.56,.41,.25)*silver+vec3(1.,.79,.46)*shafts*.56;
 float sunset=1.-smoothstep(.03,.34,abs(solar.y));
 c=mix(c,vec3(1.,.51,.25)+.29*cloud,sunset*.64*(1.-smoothstep(.01,.56,d.y)));
 vec3 storm=mix(vec3(.18,.24,.31),vec3(.68,.735,.77),clamp(.24+cloud*.62+lace*.25-d.y*.45,0.,1.));
 c=mix(c,storm,rain*.94);
 gl_FragColor`,
  );
sea.material.uniforms.rain = rainAmount;
sea.material.uniforms.grain = { value: grain };
const wake = { value: new T.Vector4(0, 0, 0, 0) };
sea.material.uniforms.wake = wake;
const keelWake = { value: new T.Vector4(0, 0, 0, 0) };
sea.material.uniforms.keelWake = keelWake;
sea.material.fragmentShader =
  field +
  `uniform sampler2D depthGrid;
 float depthAt(vec2 cell){return texture2D(depthGrid,(cell+.5)/256.).r*15.9375-2.;}
 float sounding(vec2 coord){
 vec2 cell=floor(.5*coord),uv=fract(.5*coord);
 float stepDir=1.;
 if(uv.x+uv.y>1.){cell+=1.;uv=1.-uv;stepDir=-1.;}
 return dot(vec3(1.-uv.x-uv.y,uv),vec3(depthAt(cell),depthAt(cell+vec2(stepDir,0.)),depthAt(cell+vec2(0.,stepDir))));
 }
 varying float exposure; uniform float amplitude;uniform float rain,snowAtSea;uniform vec4 wake,keelWake;uniform float t;varying vec3 p;
void main(){
 vec3 d=normalize(p-cameraPosition);
 vec2 q=p.xz*vec2(1.2,4.7);
 float drift=.19*t;
 float wave=fb(q+vec2(.4*drift,drift));
 // Blend fields, not time, so shallow ripples stay coherent on long journeys.
 wave=mix(wave*1.14,wave+.38*fb(q.yx*.5-vec2(t,.15*t)),exposure);
 float glint=pow(max(0.,dot(normalize(d.xz),normalize(vec2(.48,-1.)))),28.);
 vec3 c=mix(vec3(.06,.38,.48),vec3(.18,.76,.71),smoothstep(.0,.86,-d.y+wave*.42));
 c=mix(c,vec3(.74,.87,.91),.54*pow(1.-abs(d.y),4.));
 c+=vec3(1.,.84,.56)*(.16+glint)*smoothstep(.85-glint*.14,1.1,wave);
 float rangeXZ=length(p.xz-cameraPosition.xz);
 float depth=mix(max(0.,sounding(p.xz)),9.,smoothstep(70.,106.,rangeXZ));
 float swell=sin(p.x*.85+p.z*.61+drift*1.6+wave+2.6*n(p.xz*.19+drift*.03))+.5*sin(p.z*1.47-drift*.87);
 vec3 ripple=normalize(vec3(.13*(wave-.65),1.,.049*swell+.18*(wave-.71)));
 ripple.xz-=exposure*amplitude*(vec2(.211,.32)*cos(.31*p.x+.47*p.z-t*1.63)+vec2(.189,-.093)*cos(.59*p.x-.29*p.z+t*1.97));
 vec2 chop=vec2(n(q*.78+drift*.32),n(q.yx*1.7-drift*.59))-.5;
 ripple=normalize(ripple+vec3(chop.x,0.,chop.y)*(.105+.17*rain));
 ripple=normalize(vec3(ripple.x*mix(.26,1.,exposure),1.,ripple.z*mix(.26,1.,exposure)));
 vec3 skyRay=reflect(d,ripple);
 float spark=pow(max(0.,dot(reflect(d,ripple),normalize(solar))),92.);
 c=mix(c,vec3(.016,.145,.263)+.08*wave,.83*smoothstep(.35,11.,depth));
 c=mix(c,vec3(.24,.77,.68)+.14*wave,.59*(1.-smoothstep(.05,1.9,depth)));
 float breaker=abs(depth-.29-.16*swell-.25*(wave-.56));
 float froth=(1.-smoothstep(.018,.19,breaker))*smoothstep(.38,.86,wave);
 c=mix(c,vec3(.87,.98,.93),.86*froth*clamp(amplitude*2.,.04,1.)*smoothstep(.0,.04,exposure));
 vec3 skyLight=mix(vec3(.76,.85,.93),vec3(.12,.38,.59),smoothstep(.02,.84,skyRay.y));
 c=mix(c,skyLight,.08+.65*pow(1.-clamp(dot(-d,ripple),0.,1.),4.));
 c=mix(c,vec3(.29,.39,.45)+wave*.09,rain*.76);
 c+=vec3(1.,.82,.52)*spark*1.65*(1.-rain);
 if(keelWake.w>.01 && distance(p.xz,keelWake.xy)<36.){
 vec2 heading=vec2(sin(keelWake.z),cos(keelWake.z)),rel=p.xz-keelWake.xy;
 float along=dot(rel,heading),across=abs(dot(rel,vec2(heading.y,-heading.x)));
 float rim=abs(across-2.65-.26*along+.73*(wave-.57));
 float frothBand=(1.-smoothstep(.07,.67+max(along,0.)*.065,rim))*smoothstep(-8.,-1.,along);
 float churn=smoothstep(4.,8.,along)*(1.-smoothstep(.3,2.7,across))*.53;
 float foam=(frothBand+churn)*(1.-smoothstep(7.,32.,along))*smoothstep(.18,.92,wave);
 c=mix(c,vec3(.81,.95,.98),foam*keelWake.w);
 }
 if(rain>.04 && snowAtSea<.5 && rangeXZ<16.){
 vec2 cell=p.xz*1.72;
 float seed=n(floor(cell)*3.1);
 float age=fract(t*1.88+seed*19.);
 float radius=length(fract(cell)-.5);
 float ring=(1.-smoothstep(.008,.04,abs(radius-.43*age)))*(1.-age);
 c+=vec3(.22,.28,.31)*ring*rain*(1.-smoothstep(6.,16.,rangeXZ));
 }
 if(wake.w>0.){
 vec2 f=vec2(sin(wake.z),cos(wake.z)), offset=p.xz-wake.xy;
 float aft=dot(offset,f), side=abs(dot(offset,vec2(f.y,-f.x)));
 float rim=abs(side-.32*aft-.32+.36*(wave-.66));
 float foam=(1.-smoothstep(.05,.46+.044*max(aft,0.),rim))*smoothstep(-.4,.7,aft)*(1.-smoothstep(2.,14.,aft));
 c=mix(c,vec3(.85,1.,1.),clamp(foam*wave*wake.w,0.,1.));
 }
 if(cameraPosition.y<0.){
   float incidence=clamp(dot(d,ripple),0.,1.);
   float windowLight=smoothstep(.57,.74,incidence);
   float radiance=pow(max(0.,dot(normalize(d+.45*ripple),normalize(solar))),38.);
   vec3 lagoon=mix(vec3(.024,.23,.31),vec3(.11,.56,.63),incidence*wave);
   vec3 skylight=vec3(.54,.91,.94)+vec3(1.,.92,.68)*radiance;
   c=mix(lagoon,skylight,windowLight*.83);
   c+=vec3(.17,.28,.28)*smoothstep(.76,1.09,wave)*incidence;
   c=mix(vec3(.025,.25,.32),c,exp(-.037*length(p-cameraPosition)));
 }
 // Water under the jungle is brown with leaves and dark with shade.
 float shadeW=1.-smoothstep(48.,80.,length(p.xz-vec2(120.,345.)));
 if(shadeW>0.)c=mix(c,vec3(.020,.033,.017)*(.7+.8*wave)+c*vec3(.075,.105,.080)*(.35+1.1*pow(1.-clamp(abs(d.y),0.,1.),3.)),shadeW*.96);
 gl_FragColor=vec4(mix(c,cameraPosition.y<0.?vec3(.025,.25,.32):vec3(.71,.84,.91),smoothstep(25.,cameraPosition.y<0.?46.:mix(195.,115.,smoothstep(15.,60.,cameraPosition.y)),length(p.xz-cameraPosition.xz))),1.);
}`;
const treeFade = { value: new T.Vector2(1e8, 1e8) };
const windPower = { value: 1 };
// One travelling pressure front for solid branches and instanced leaf sprays.
const windField = `
// Where the wind blows from turns slowly. weather.js reads the same angle.
vec2 windWay(float clock){float a=.447+.9*sin(clock*.0071)+.5*sin(clock*.0163);return vec2(cos(a),sin(a));}
vec2 woodlandWind(vec3 p,float clock){
 float front=sin(dot(p.xz,vec2(.132,.065))-clock*1.29);
 float rush=.45+.55*smoothstep(-.8,.91,front);
 float bend=.087*sin(clock*1.7-p.x*.28-p.z*.14)+.087*rush;
 vec2 way=windWay(clock);
 return (way*bend*1.109+vec2(-way.y,way.x)*.028*sin(2.42*clock+p.x*.18))*rush;
}`;
const gust = { value: new T.Vector4(0, 0, 0, 0) };
// Tag tree vertices at chunk creation. Ground and architecture stay stationary.
function windWeights(m, trees) {
  const position = m.geometry.attributes.position;
  const stone = new Int8Array(position.count);
  for (const o of trees)
    if (
      o.h &&
      o.begin !== undefined &&
      ["Amber maple", "Green ash"].includes(o.name)
    ) {
      o.cherry =
        o.name === "Green ash" &&
        o.z > 85 &&
        hash(floor(o.x), floor(o.z)) < 0.55;
      stone.fill(o.cherry ? -2 : -1, o.begin / 3, o.end / 3);
    } else if (o.masonry) stone.fill(1, o.masonry[0] / 3, o.masonry[1] / 3);
  m.geometry.setAttribute("built", new T.BufferAttribute(stone, 1));
  const weight = new Uint8Array(position.count);
  for (const o of trees)
    if (o.h && o.begin !== undefined)
      for (let i = o.begin / 3; i < o.end / 3; i++)
        weight[i] =
          255 * smooth(min(1, max(0, (position.getY(i) - o.y) / o.h)));
  m.geometry.setAttribute("flex", new T.BufferAttribute(weight, 1, true));
}
const doorFinish = mat.clone();
doorFinish.onBeforeCompile = (s) => {
  s.uniforms.sunVector = solar;
  s.uniforms.surfaces = { value: surfaces };
  s.vertexShader =
    "varying vec2 board;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n board=position.xy;",
    );
  s.fragmentShader =
    "varying vec2 board;uniform vec3 sunVector; uniform sampler2D surfaces;\n" +
    s.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
 if(diffuseColor.r>1.8*diffuseColor.g&&diffuseColor.r<.48)
 diffuseColor.rgb*=.22+texture2D(surfaces,.51+.48*board/vec2(2.1,3.2)).rgb*1.87;
 `,
    );
};
const underSun = { value: 1 };
const railPortals = { value: railPath.bores.flatMap(([a, b]) => [[a, 0], [b, PI]].map(([s, turn]) => { const p = railPath.at(s); return new T.Vector4(p.x, p.z, p.a + turn, p.y); })) };
const landscape = new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.89});
const brushPoint = {value:new T.Vector4(0,0,0,-10)};
landscape.onBeforeCompile = (s) => {
  s.uniforms.brushPoint = brushPoint;
  Object.assign(s.uniforms, { scarMap: groundMarks.map, scarMid: groundMarks.mid, bowlCount: groundMarks.count, bowls: groundMarks.bowls, rings: groundMarks.rings, frozen: groundMarks.ice, dampSoil: groundMarks.damp });
  s.uniforms.wetness = dampGround; s.uniforms.pools = poolLevel; s.uniforms.falling = rainAmount; s.uniforms.poolSky = { value: scene.fog.color };
  s.uniforms.sunUnder = underSun;
  s.uniforms.portals = railPortals;
  s.uniforms.grain = { value: grain };
  s.uniforms.sunVector = solar;
  s.uniforms.surfaces = { value: surfaces };
  s.uniforms.clock = time;
  s.uniforms.trunk = treeFade;
  s.uniforms.gust = gust;
  s.uniforms.windPower = windPower;
  s.uniforms.season = seasonTint;
  s.vertexShader =
    windField +
    "uniform vec4 brushPoint;uniform float windPower;uniform vec4 gust;uniform float clock;attribute float flex;attribute float built;attribute float hollow;varying float well; varying vec2 kind; varying vec3 slope;varying vec3 loc;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
 well=hollow;kind=vec2(flex,built); slope=abs(normal); loc=(modelMatrix*vec4(position,1.)).xyz;
 if(flex>.001){
 vec3 delta=loc-gust.xyz;
 float push=gust.w*(1.-smoothstep(1.,8.,length(delta)));
 transformed.xz+=flex*((woodlandWind(loc,clock)+vec2(.016*sin(clock*4.+loc.y*2.)))*windPower+delta.xz*push*.17);
 transformed.y-=flex*push*.39;
 float age=clock-brushPoint.w;
 float touch=(1.-smoothstep(.15,1.3,age))*(1.-smoothstep(.5,2.4,length(loc.xz-brushPoint.xz)));
 transformed.xz+=flex*touch*vec2(.17*sin(age*12.),.11*sin(age*17.));
 }`,
    );
  s.vertexShader = s.vertexShader.replace(
    "#include <fog_vertex>",
    "#include <fog_vertex>\n#ifdef USE_FOG\n vFogDepth=mix(vFogDepth,length(position.xz-cameraPosition.xz)*1.1,smoothstep(12.,50.,cameraPosition.y));\n#endif",
  );
  s.fragmentShader =
    field +
    `uniform float sunUnder;uniform vec4 portals[2];
    float seaWeb(vec2 p,float k){vec2 q=p*.62;float a=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.7+k*.9+float(i)*2.1),cos(q.x*1.5-k*.8+float(i)))*.55;a+=1./(1.+abs(sin(q.x+q.y*.4)+cos(q.y-q.x*.3))*9.);}return a*.62;}
    uniform sampler2D scarMap;uniform vec3 scarMid;uniform float bowlCount,frozen,dampSoil;uniform vec4 bowls[6],rings[6];varying float well;
    float dentAt(vec2 p){return (texture2D(scarMap,p/25.6).r-.50196)*2.;}
    uniform float wetness,pools,falling;uniform vec3 poolSky;uniform vec3 sunVector; uniform sampler2D surfaces;
    // Mirrored coordinates retain mip gradients and avoid bleeding across tiles.
    float n3(vec3 p){float k=floor(p.z),f=p.z-k;f=f*f*(3.-2.*f);return mix(n(p.xy+k*vec2(37.,17.)),n(p.xy+(k+1.)*vec2(37.,17.)),f);}
    float reliefMap(vec2 uv,vec2 cell){
      vec2 p=abs(fract(.5*uv)*2.-1.);
      vec3 rgb=texture2D(surfaces,.5*(cell+.012+.976*p)).rgb;
      return dot(rgb,vec3(.27,.58,.15));
    }
    ` +
    "uniform float season;uniform float clock; uniform vec2 trunk; varying vec2 kind; varying vec3 slope; varying vec3 loc;\n" +
    s.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
 for(int i=0;i<2;i++){vec2 d=loc.xz-portals[i].xy;vec2 into=vec2(cos(portals[i].z),sin(portals[i].z));float along=dot(d,into),across=abs(d.x*into.y-d.y*into.x);if(along>-2.6&&along<9.&&across<5.15&&loc.y<portals[i].w+7.3-max(0.,across-3.6)*1.2&&loc.y>portals[i].w+.35)discard;}
 if(distance(loc.xz,trunk)<4. && distance(cameraPosition,loc)<2.7 && distance(loc.xz,trunk)>.38)discard;
 if(bowlCount>.5&&kind.y<.5&&kind.x<.08)for(int i=0;i<6;i++){vec2 e_=loc.xz-bowls[i].xy;if(bowls[i].z>0.&&dot(e_,e_)<bowls[i].z*bowls[i].z)discard;}
 vec2 q=loc.xz+loc.y*vec2(.62,.95);
 float scarNear=0.,press=0.,torn=0.;
 float pat=fb(q*2.),cragH=0.;
 if(kind.y>.5 && slope.y<.96){
 vec2 wall=vec2(slope.x>slope.z?loc.z:loc.x,loc.y);
 bool beam=diffuseColor.r>diffuseColor.g*1.76;
 bool roof=slope.y>.22;
 float value=reliefMap(wall/(beam?2.45:3.72),vec2(beam?1.:0.,1.));
 float contrast=clamp(.97+2.25*(value-.447),.24,1.62);
 if(roof){
   vec2 shingle=wall*vec2(2.86,5.);
   shingle.x+=.5*mod(floor(shingle.y),2.);
   contrast=(.67+.34*fract(shingle.y)+.24*n(floor(shingle)))*(.77+.3*contrast);
 }
 if(diffuseColor.r<.92)diffuseColor.rgb*=mix(1.,contrast,1.-smoothstep(24.,73.,length(cameraPosition-loc)));
 }else if(kind.x>.08){
 float leaf=n(q*6.2)+.55*n(q*13.);
 if(kind.x>.36&&leaf<.43)discard;
 diffuseColor.rgb*=mix(vec3(.48,.62,.75),vec3(1.55,1.35,.96),smoothstep(.36,1.16,leaf+.19*kind.x));
 if(diffuseColor.g>diffuseColor.r||diffuseColor.r>.3)diffuseColor.rgb*=mix(vec3(.30,.27,.18),vec3(1.),smoothstep(20.,42.,length(cameraPosition-loc)));
 }else if(kind.y<.5 && loc.y>.38){
 float crag=smoothstep(.15,.56,1.-slope.y+.31*(pat-.4));
 // Turf creeps up a rock face in ragged tongues, not along the edges of the mesh.
 float creep=1.+1.1*(fb(loc.xz*.23+loc.y*vec2(.19,.11))-.5)+.45*(n(loc.xz*1.7+loc.y)-.5);
 bool meadow=diffuseColor.g*creep>diffuseColor.b*1.5 && diffuseColor.g*creep>.8*diffuseColor.r;
 if(meadow&&crag<.45){
   float grass=reliefMap((loc.xz+.38*pat)/2.95,vec2(0.));
   diffuseColor.rgb*=mix(vec3(.64,.74,.62),vec3(1.13,1.11,.96),fb(loc.xz*.19+.35*pat))*(.21+1.93*grass);
 }else{

 vec2 fault=vec2(loc.x+.37*loc.z,loc.y+.32*loc.z-.22*loc.x);
 fault+=vec2(fb(fault*.24),fb(fault*.31+17.))*1.41;
 // Each face is seen from its own side, so the grain never smears along a cliff.
 float side_=smoothstep(.45,.55,slope.x/(slope.x+slope.z+.0001)+.22*(n3(loc.xyz*.55)-.5));
 vec2 facA=vec2(loc.x+.12*loc.z,loc.y+.30*loc.z-.18*loc.x)+(fault-vec2(loc.x+.37*loc.z,loc.y+.32*loc.z-.22*loc.x)),facB=vec2(loc.z-.12*loc.x+41.,loc.y+.30*loc.z-.18*loc.x)+(fault-vec2(loc.x+.37*loc.z,loc.y+.32*loc.z-.22*loc.x));
 float granite=mix(reliefMap(facA/7.8,vec2(1.,0.)),reliefMap(facB/7.8,vec2(1.,0.)),side_);
 // Far off the grain gives way to the shape of the rock: buttresses, gullies and ledges.
 float afar=smoothstep(26.,90.,length(cameraPosition-loc));
 if(afar>.01){float big=mix(reliefMap(facA/31.+.13,vec2(1.,0.)),reliefMap(facB/31.+.13,vec2(1.,0.)),side_);granite=mix(granite,.10+.78*big,afar*.9);}
 vec2 fall=vec2(loc.x*.8-loc.z*.6,loc.y*.21);float gully=fb(fall*.085+vec2(fb(fall*.05+3.)*2.1,0.))+.5*fb(fall*vec2(.27,.16)+9.);
 float ledge=fb(vec2(fault.x*.05,fault.y*.33));
 vec3 stone=vec3(.29,.262,.245)*clamp(2.6*granite-.34,.17,1.7)*mix(1.,mix(.52,1.30,smoothstep(.45,1.0,gully))*mix(.84,1.12,ledge),smoothstep(7.,16.,loc.y));stone*=mix(vec3(.94,.98,1.06),vec3(1.07,1.,.92),ledge);
 // Buttresses, gullies and broken ledges with real depth, for the light to rake across.
 vec3 rp=vec3(loc.x,loc.y*.42,loc.z);float wob=n3(rp*.043+9.);rp+=vec3(9.,4.,-7.)*(wob-.5);
 float rib=1.-abs(2.*n3(rp.xzy*.082)-1.),rib2=1.-abs(2.*n3(rp.xzy*vec3(.23,.23,.31)+7.)-1.),shelf=fract(loc.y*.15+wob*1.6);
 float steps_=smoothstep(0.,.8,shelf)*(1.-smoothstep(.86,1.,shelf)),fine_=1.-smoothstep(30.,80.,length(cameraPosition-loc));
 float mid_=1.-smoothstep(50.,150.,length(cameraPosition-loc)),broken_=rib*rib*3.4+rib2*rib2*1.25*mid_+steps_*.85*fine_+(granite-.45)*1.1*fine_;float high_=smoothstep(3.,9.,loc.y);
 stone*=mix(1.,clamp(.50+.40*rib+.30*rib2+.16*steps_,.42,1.22),high_);
 float snow=diffuseColor.b>.58?1.:0.;
 float ridge=smoothstep(.57,.81,fb(fault*.28)+.34*(1.-slope.y)) *smoothstep(14.,25.,loc.y);
 float rock=max(ridge,max(crag,(1.-snow)*smoothstep(10.,19.,loc.y)*.65));
 diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.42*granite),stone,rock);
 cragH=broken_*high_*mix(.30,1.,smoothstep(.10,.45,1.-slope.y))*mix(1.,.62,1.-mid_);
 float frost=smoothstep(27.,36.,loc.y+6.*(granite-.5)+3.*pat)*smoothstep(.42,.79,slope.y+.13*pat);
 frost=max(frost,snow*(1.-rock)*smoothstep(.50,.86,slope.y+.22*(pat-.5)+.18*(granite-.5))*.88);
 // Wind combs snow into ripples. Exposed rock follows tilted bedding planes.
 float strata=abs(fract(.67*fault.y+.21*granite)-.5);
 float fracture=(1.-smoothstep(.012,.06,strata))*(1.-smoothstep(20.,74.,length(cameraPosition-loc)));
 diffuseColor.rgb*=1.-rock*fracture*.34;
 if(frost>.01){
   vec2 driftUV=loc.xz*vec2(.31,1.18);
   float drift=n(driftUV+vec2(pat,granite))-.5;
   float comb=sin(loc.z*13.+loc.x*2.7+5.*pat+drift*4.);
   float nearSnow=1.-smoothstep(6.,34.,length(cameraPosition-loc));
   float sparkle=smoothstep(.86,.99,n(loc.xz*59.))*nearSnow;
   float cold=clamp(.24+.44*(1.-slope.y)+.27*slope.x-.35*drift,0.,1.);
   vec3 powder=mix(vec3(.92,.948,.99),vec3(.46,.648,.92),cold);
   powder*=.93+.13*granite+.11*drift+.028*nearSnow*comb;
   diffuseColor.rgb=mix(diffuseColor.rgb,powder+vec3(.23,.27,.34)*sparkle,frost);
 }

 }
 }
 if(diffuseColor.g>diffuseColor.b*1.6&&diffuseColor.g>diffuseColor.r*.9&&loc.y>1.){
 if(kind.y<-.5 || (kind.y==0. && kind.x==0. && slope.y>.65))
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.59,.22,.038),smoothstep(.2,.8,season)*.76);
 if(kind.y < -1.5 && season<.1) diffuseColor.rgb=mix(vec3(.56,.16,.28),vec3(1.,.72,.79),pat);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.9,1.),smoothstep(.81,1.,season)*smoothstep(.19,.62,pat));
 }
 // In winter the snow lies on every slope that will hold it, short of the desert and the shore.
 if(season>.98&&length(loc.xz-vec2(120.,345.))>70.&&kind.y<.5&&kind.x<.08&&loc.y>.4&&loc.y<27.){
   float land_=mod(floor((loc.x+144.+24.*sin(loc.z/70.))/288.),4.);
   float lie=smoothstep(.52,.80,slope.y+.20*(pat-.5))*smoothstep(.45,.95,loc.y+.4*(pat-.5))*(land_>2.5?0.:1.);
   vec3 powder_=mix(vec3(.90,.93,.985),vec3(.60,.74,.95),clamp(1.6*(1.-slope.y),0.,1.))*(.95+.10*n(loc.xz*1.7));
   diffuseColor.rgb=mix(diffuseColor.rgb,powder_,lie*.94);
 }
 // The jungle floor: dead leaves lying every way, moss between them, always damp.
 if(kind.y<.5&&kind.x<.08&&loc.y>.02){
   float wood_=length(loc.xz-vec2(120.,345.));
   if(wood_<96.){
     wood_=1.-smoothstep(54.,80.,wood_+11.*(n(loc.xz*.11)-.5)+5.*(n(loc.xz*.7)-.5));
     wood_*=smoothstep(.02,.5,loc.y)*smoothstep(.55,.80,slope.y+.14*(pat-.5));
     if(wood_>.01){
       float near_=1.-smoothstep(14.,34.,length(cameraPosition-loc));vec3 litter=mix(vec3(.055,.036,.018),vec3(.12,.078,.036),pat);
       for(int L_=0;L_<3;L_++){
         vec2 g_=loc.xz*(5.2+float(L_)*1.7)+float(L_)*vec2(17.3,9.1),c_=floor(g_),f_=fract(g_)-.5;
         float r1=n(c_*7.13+3.),r2=n(c_*5.31+11.),r3=n(c_*9.7+29.),a_=r1*21.;
         f_+=vec2(r2-.5,r3-.5)*.45;f_=mat2(cos(a_),-sin(a_),sin(a_),cos(a_))*f_;
         float w_=.17*(1.-pow(abs(f_.y)*2.15,2.)),leaf_=smoothstep(.0,.05,w_-abs(f_.x))*step(abs(f_.y),.46)*near_;
         vec3 tone_=mix(mix(vec3(.17,.095,.038),vec3(.27,.17,.065),r2),vec3(.13,.15,.045),step(.78,r3));
         tone_*=(.72+.55*smoothstep(-.5,.5,f_.x*4.))*(1.-.45*(1.-smoothstep(.0,.022,abs(f_.x))));
         litter=mix(litter,tone_,leaf_*.92);
         cragH+=leaf_*(.012+.020*(f_.x+.2))*wood_;
       }
       litter=mix(litter,vec3(.17,.105,.045)*(.6+.8*pat),(1.-near_)*.6);
       float moss_=smoothstep(.52,.72,fb(loc.xz*.55+7.)+.12*(pat-.5));
       litter=mix(litter,vec3(.060,.105,.022)*(.55+1.1*n(loc.xz*23.)),moss_*.85);
       diffuseColor.rgb=mix(diffuseColor.rgb,litter,wood_);
     }
   }
 // Clean sand on the bathing beach, rippled when dry and dark where the swell reaches.
   vec2 bay_=abs(loc.xz-vec2(163.,-53.))-vec2(16.5,15.);float shore_=max(bay_.x,bay_.y);
   if(shore_<10.){
     float k_=(1.-smoothstep(-1.,6.,shore_+5.*(n(loc.xz*.33)-.5)+2.*(n(loc.xz*1.9)-.5)))*smoothstep(-1.4,-.1,loc.y);
     float grain_=n(loc.xz*46.),comb_=.5+.5*sin(loc.z*7.+2.6*n(loc.xz*.9)+loc.x*.8);
     vec3 sand_=mix(vec3(.66,.53,.33),vec3(.88,.75,.52),.45*pat+.35*grain_+.2*comb_);
     sand_*=mix(.60,1.,smoothstep(.08,.50,loc.y+.12*(n(loc.xz*.6)-.5)));
     diffuseColor.rgb=mix(diffuseColor.rgb,sand_,k_);
   }
 }
 // Pressed and broken ground: turf gone, bare soil below, the hole darker than its rim.
 if(kind.y<.5&&kind.x<.08&&scarMid.z>.5&&loc.y>0.){
   vec2 out_=abs(loc.xz-scarMid.xy);scarNear=(1.-smoothstep(9.6,11.8,max(out_.x,out_.y)))*(1.-smoothstep(8.,12.,length(cameraPosition-loc)));
   if(scarNear>.01){
     vec2 m_=texture2D(scarMap,loc.xz/25.6).rg;press=(m_.r-.50196)*2.*scarNear;torn=m_.g*scarNear;
     float sandy=smoothstep(1.35,1.7,diffuseColor.r/max(.01,diffuseColor.b))*smoothstep(.22,.40,diffuseColor.r);
     vec3 soil_=mix(vec3(.175,.118,.066)*(.55+.9*n(loc.xz*21.)),diffuseColor.rgb*.86,sandy);
     diffuseColor.rgb=mix(diffuseColor.rgb,soil_,smoothstep(.12,.62,torn));
     diffuseColor.rgb*=1.-.52*max(0.,press)*max(0.,press)-.16*max(0.,press)+.24*max(0.,-press);
   }
 }
 // Moving cloud shadow and wet sand along the tide line.
 float shade=smoothstep(.31,.63,n(loc.xz*.037+clock*.027)+.19*n(loc.xz*.082));
 diffuseColor.rgb*=mix(vec3(.53,.64,.78),vec3(1.11,1.055,.99),shade);
 if(kind.y<.5 && loc.y<.63)diffuseColor.rgb*=mix(vec3(.49,.58,.64),vec3(1.),smoothstep(.03,.54,loc.y+.105*pat));
 diffuseColor.rgb*=.64+.52*pat+.27*n(q*47.);
 if(diffuseColor.r>.68&&diffuseColor.g>.46&&diffuseColor.b<.28&&loc.y>1.){
   totalEmissiveRadiance+=vec3(.49,.19,.035);
 }
 if(loc.y<0.) {
 // Pale rippled sand on the flats, bare rock on the drop-offs, and moving sunlight over both.
 float near_=1.-smoothstep(16.,44.,length(cameraPosition-loc));
 if(kind.x<.08&&kind.y<.5){
   float sandy=smoothstep(.70,.93,slope.y+.10*(pat-.5));
   float comb=.5+.5*sin(loc.z*5.2+loc.x*1.7+5.*fb(loc.xz*.5));
   vec3 bed=mix(vec3(.17,.185,.17)*(.45+1.1*pat),vec3(.47,.41,.30)*(.80+near_*(.17*comb+.10*(n(q*31.)-.5))),sandy);
   bed=mix(bed,vec3(.13,.21,.12),(1.-sandy)*.45*smoothstep(.45,.75,fb(loc.xz*.8)));
   diffuseColor.rgb=mix(diffuseColor.rgb,bed,smoothstep(.0,-.8,loc.y));
 }
 float net=seaWeb(loc.xz,clock)*near_*clamp(slope.y*1.3-.2,0.,1.);
 totalEmissiveRadiance+=diffuseColor.rgb*sunUnder*exp(loc.y*.075)*smoothstep(.0,-.4,loc.y)*(vec3(.30,.58,.56)*.42+vec3(.95,1.,.84)*net*1.35);
 diffuseColor.rgb*=vec3(.62,.93,1.);
 }`,
    );
  s.fragmentShader = s.fragmentShader
    .replace(
      "#include <normal_fragment_begin>",
      `#include <normal_fragment_begin>
 // Screen derivatives of the material colour reveal mortar, shingles and stone.
 vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
 float relief=dot(diffuseColor.rgb,vec3(.29,.57,.14));
 vec3 a=cross(dy,normal),b=cross(normal,dx);
 float det=dot(dx,a);
 vec3 shift=sign(det)*(dFdx(relief)*a+dFdy(relief)*b)/max(abs(det),.0000001);
 normal=normalize(normal+.052*shift/(1.+.094*length(shift))*(1.-smoothstep(12.,39.,length(vViewPosition))));
 if(scarNear>.01){vec2 e_=vec2(.055,0.);vec2 g_=vec2(dentAt(loc.xz+e_)-dentAt(loc.xz-e_),dentAt(loc.xz+e_.yx)-dentAt(loc.xz-e_.yx))*scarNear;normal=normalize(normal+(viewMatrix*vec4(g_.x,0.,g_.y,0.)).xyz*.62);}
 if(kind.y<.5&&kind.x<.08){vec3 lift_=sign(det)*(dFdx(cragH)*a+dFdy(cragH)*b)/max(abs(det),.0000001);normal=normalize(normal-.9*lift_/(1.+.55*length(lift_)));}
 `,
    )
    .replace(
      "#include <opaque_fragment>",
      `
 float wet=wetness*smoothstep(.04,.7,slope.y)*smoothstep(.04,.48,loc.y)*(1.-smoothstep(24.,36.,loc.y));
 vec3 eye=normalize(vViewPosition);
 vec3 lightView=normalize(mat3(viewMatrix)*sunVector);
 if(diffuseColor.g>diffuseColor.b*1.6)wet*=.27;
 float sheen=pow(max(0.,dot(normal,normalize(lightView+eye))),32.);
 outgoingLight=outgoingLight*(1.-.33*wet)+vec3(.29,.36,.44)*wet*(sheen+.41*pow(1.-abs(dot(normal,eye)),3.));
 if((pools>.02||dampSoil>.02)&&kind.y<.5&&kind.x<.08&&slope.y>.984&&loc.y>.5&&loc.y<26.){
   // Rain gathers in the hollows of level ground and gives back the sky, broken by rings while it falls.
   float far_=length(cameraPosition-loc),dip=.62*n(loc.xz*.33+5.)+.27*n(loc.xz*1.05)+.11*n(loc.xz*4.1)+well+.10*max(0.,press),edge=mix(.90,.58,pools);
   // Ground that lately stood under water stays dark, and dries inwards from its edges.
   float soak=smoothstep(.0,.10,dip-mix(.92,.52,dampSoil))*smoothstep(0.,.25,dampSoil)*(1.-smoothstep(26.,60.,far_));outgoingLight*=1.-.40*soak;
   float pool=step(.02,pools)*smoothstep(edge,edge+.035,dip)*smoothstep(.985,.993,slope.y)*(1.-smoothstep(26.,60.,far_));
   if(pool>.01){vec3 v_=normalize(cameraPosition-loc);vec2 wob=vec2(0.);
     if(falling>.02&&far_<14.)for(int i=0;i<2;i++){vec2 g=loc.xz*(2.6+float(i)*1.3),id=floor(g);float s_=n(id*3.1+float(i)*9.),age=fract(clock*(1.1+s_)+s_*17.);vec2 r_=fract(g)-.5;float l_=length(r_);wob+=r_/max(l_,.02)*(1.-smoothstep(.0,.07,abs(l_-.45*age)))*(1.-age)*falling;}
     for(int i=0;i<6;i++){vec2 e_=loc.xz-rings[i].xy;float a_=clock-rings[i].z,l_=length(e_);if(a_<1.6&&l_<2.2)wob+=e_/max(l_,.03)*sin((l_-a_*1.15)*34.)*(1.-smoothstep(.0,.20,abs(l_-a_*1.15)))*(1.-a_/1.6)*rings[i].w;}
     float gust_=.5+.5*n(loc.xz*.4+clock*.8);wob+=gust_*.10*vec2(n(loc.xz*6.+vec2(clock*2.2,0.))-.5,n(loc.xz*6.+vec2(9.,clock*2.))-.5);wob*=1.-frozen;
     vec3 nn=normalize(vec3(wob.x*.55+.03*(n(loc.xz*3.+clock*.9*(1.-frozen))-.5),1.,wob.y*.55));float fres=.06+.94*pow(1.-max(0.,dot(v_,nn)),4.);vec3 r=reflect(-v_,nn);
     vec3 sky_=poolSky*mix(1.05,.72,max(0.,r.y))+vec3(1.,.86,.62)*pow(max(0.,dot(r,normalize(sunVector))),180.)*.9;
     outgoingLight=mix(outgoingLight,mix(outgoingLight*.38,sky_, min(1.,fres*1.15)),pool);
     if(frozen>.01){ // Thin ice: milky at the rim, a few long cracks, stars where a foot went through.
       float vein=1.-smoothstep(.0,.030,abs(fb(loc.xz*.9+4.)-.5)),bub=smoothstep(.70,.9,n(loc.xz*13.)),rim_=1.-smoothstep(edge,edge+.10,dip),hit_=max(0.,press),star=hit_*(1.-smoothstep(.0,.10,abs(fract(atan(n(loc.xz*3.)-.5,n(loc.xz*3.+7.)-.5)*2.6+n(loc.xz*9.)*2.)-.5)));
       vec3 ice_=poolSky*(.34+.22*rim_+.08*bub+.26*vein+.45*star)+vec3(1.,.9,.75)*pow(max(0.,dot(r,normalize(sunVector))),40.)*.25;
       outgoingLight=mix(outgoingLight,mix(ice_,outgoingLight*.55,smoothstep(.55,.95,hit_)*.75),pool*frozen*(.50+.30*rim_));}}
 }
 float backlight=max(0.,dot(normalize(loc-cameraPosition),normalize(sunVector)));
 outgoingLight+=vec3(.25,.135,.054)*pow(backlight,5.)*smoothstep(.02,.4,sunVector.y)*(smoothstep(8.,95.,length(vViewPosition))+.65*kind.x);
 #include <opaque_fragment>`,
    );
};
// Round volumes with tapered ends, suitable for bodies, leaf clusters and stone.
function round(x, y, z, r, h, d, c, n = 8) {
  let a = r * 0.73;
  ring(x, y - h, z, 0, h * 0.36, a, c, n, d / r);
  ring(x, y - h * 0.64, z, a, h * 0.69, r, c, n, d / r);
  ring(x, y + 0.05 * h, z, r, h * 0.68, a, c, n, d / r);
  ring(x, y + 0.73 * h, z, a, 0.27 * h, 0, c, n, d / r);
}
// Weathered rock: a sphere cut by fracture planes, then worn at the edges.
// The footprint and crown height match the walking and collision radii.
function boulder(x, y, z, r) {
  const c = [0x747578, 0x897d74, 0x616673][floor(hash(floor(x), floor(z)) * 3)];
  const seed = hash(floor(x * 3), floor(z * 3)) * 90, planes = [];
  for (let i = 0; i < 13; i++) {
    const v = 1 - (2 * (i + 0.5)) / 13, a = i * 2.4 + seed, w = Math.sqrt(1 - v * v);
    planes.push([w * cos(a), v, w * sin(a), 0.74 + 0.27 * hash(i + seed, 5)]);
  }
  const rows = r > 0.7 ? 8 : 6, cols = r > 0.7 ? 14 : 10, rock = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const p = (j / rows) * PI, a = ((i % cols) / cols) * tau + (j % 2) * 0.2, n = [sin(p) * cos(a), cos(p), sin(p) * sin(a)];
      let d = 1.06;
      for (const q of planes) {
        const f = n[0] * q[0] + n[1] * q[1] + n[2] * q[2];
        if (f > 0.25) d = min(d, q[3] / f);
      }
      d *= 0.97 + 0.06 * hash(i % cols + seed, j * 7);
      rock.push([x + n[0] * d * r, y + (n[1] * d * (n[1] > 0 ? 0.80 : 0.62)) * r, z + n[2] * d * r * 0.84]);
    }
  const shadeOf = (p) => {
    const lift = min(1, max(0, (p[1] - y + 0.28 * r) / (0.9 * r)));
    const top = y < 12 && p[1] - y > 0.52 * r && hash(floor(p[0] * 5), floor(p[2] * 5)) > 0.35;
    tint2.set(top ? 0x788049 : c).multiplyScalar(0.5 + 0.62 * lift + 0.12 * hash(p[0] * 9, p[2] * 9));
    return tint2.getHex();
  };
  const w = cols + 1;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const p = rock[j * w + i], q = rock[j * w + i + 1], u = rock[(j + 1) * w + i], v = rock[(j + 1) * w + i + 1];
      const shade = shadeOf([(p[0] + v[0]) / 2, (p[1] + v[1]) / 2, (p[2] + v[2]) / 2]);
      if (j) tri(p, q, v, shade);
      if (j < rows - 1) tri(p, v, u, shade);
    }
  // Broken pieces settle around the larger ones.
  if (r > 1.18 && !boulder.nested) {
    boulder.nested = true;
    for (let j = 0; j < 2; j++) {
      const a = j * 2.19 + x;
      boulder(x + r * 0.86 * sin(a), y - 0.06 * r, z + r * 0.76 * cos(a), r * (0.28 + j * 0.06));
    }
    boulder.nested = false;
  }
}
function pine(x, y, z, h, c) {
  const spread = 0.77 + 0.46 * hash(floor(x * 4), floor(z * 7));
  ring(x, y - 0.5, z, 0.29, h, 0.06, 0x604238);
  for (let n = 0; n < 5; n++) {
    const a = spread + n * 2.4;
    ring(
      x + 0.52 * cos(a),
      y - 0.23,
      z + 0.52 * sin(a),
      0.136,
      0.83,
      0.07,
      0x563925,
      5,
      1,
      -0.38 * cos(a),
      -0.38 * sin(a),
    );
  }
  for (let j = 0; j < 7; j++) {
    let r =
      h *
      spread *
      (0.2 - j * 0.0205) *
      (0.89 + 0.21 * hash(j + floor(x * 4), floor(z)));
    for (let i = 0; i < 10; i++) {
      let a = (i * tau) / 10 + j * 2.4 + spread * 6,
        b = a + tau / 10,
        w = y + h * (0.2 + j * 0.106);
      let tip = [
          x + cos((a + b) / 2) * r * 1.1,
          w - h * 0.052,
          z + sin((a + b) / 2) * r * 1.1,
        ],
        peak = [x, w + h * 0.237, z];
      let color = c + j * 0x050804 + (i % 3) * 0x040502;
      tri([x + r * cos(a), w, z + r * sin(a)], peak, tip, color);
      tri(tip, peak, [x + r * cos(b), w, z + r * sin(b)], color);
    }
  }
}
function maple(x, y, z, h, c) {
  ring(x, y - 0.5, z, 0.32, h * 0.82, 0.095, 0x57382b);
  for (let i = 0; i < 10; i++) {
    let a = i * 2.4 + h,
      r =
        h *
        (0.255 - 0.014 * i) *
        (0.7 + 0.59 * hash(floor(x * 5) + i, floor(z * 3))),
      u = sin(a) * r,
      v = cos(a) * r,
      w = h * (0.55 + i * 0.047);
    ring(x, y + h * 0.32, z, 0.125, w - h * 0.32, 0.042, 0x62402c, 5, 1, u, v);
    round(
      x + u * .68,
      y + w - h*.064,
      z + v * .68,
      h * 0.108,
      h * 0.105,
      h * 0.112,
      c + i * 0x020401,
      6,
    );
  }
}
function makeAnimal(name) {
  if(name==="Bear")return brownBear();
  let dark = 0x251e22,
    ivory = 0xffe6bc;
  if (name === "Gull" || name === "Butterfly") {
    let bird = name === "Gull",
      r = bird ? 0.81 : 0.137;
    round(0, 0, 0, r * 0.105, r * 0.1, r * 0.37, bird ? 0xf9f6ec : dark);
    if (bird) {
      round(0, 0.068, 0.25, 0.085, 0.081, 0.099, 0xffffff);
      oval(0, 0.045, 0.36, 0.038, 0.038, 0.084, 0xffaf39);
    }
    for (const side of [-1, 1]) {
      if (bird) {
        round(0.072 * side, 0.088, 0.29, 0.012, 0.014, 0.014, 0x151920);
        const root = [0, 0.03, -0.16],
          wrist = [side * 0.49, 0.14, 0.18];
        tri(root, [0, 0.02, 0.15], wrist, 0xe3e6ee);
        tri(root, wrist, [side * 0.47, 0.11, -0.14], 0xc2cbd8);
        for (let i = 0; i < 6; i++) {
          const f = i / 6;
          tri(
            [side * 0.42, 0.112, 0.18 - 0.31 * f],
            [side * 0.54, 0.141, 0.15 - 0.3 * f],
            [side * (0.91 - 0.17 * f * f), 0.052, -0.14 - 0.21 * f],
            i < 3 ? 0x343b51 : 0x9ca8b7,
          );
        }
        tri(
          [0, 0, -0.17],
          [side * 0.17, 0.026, -0.46],
          [0, 0.04, -0.42],
          0xf3f2eb,
        );
      } else {
        // Paired forewings, hindwings, dark veins and pearl spots.
        for (const lobe of [-1, 1]) {
          const root = [0, 0, 0.01 * lobe];
          const rim = (a, scale) => [
            side * (0.069 + scale * 0.068 * cos(a)) * (lobe < 0 ? 0.84 : 1),
            0.01,
            0.047 * lobe + scale * 0.047 * sin(a) + lobe * 0.024 * cos(a),
          ];
          for (let j = 0; j < 14; j++) {
            const a = (tau * j) / 14,
              b = (tau * (j + 1)) / 14;
            const p = rim(a, 1),
              q = rim(b, 1),
              m = rim(a, 0.78),
              n = rim(b, 0.78);
            tri(root, m, n, j % 4 ? 0xff9827 : 0xcd5019);
            tri(m, p, q, 0x34212a);
            tri(m, n, q, 0x34212a);
            if (j % 2 === 0)
              tri(
                rim(a, 0.89),
                rim(a + 0.16, 0.93),
                rim(a + 0.31, 0.86),
                0xfff0cc,
              );
          }
        }
      }
    }
    return;
  }
  if (name === "Reef fish") {
    round(0, 0, 0, 0.095, 0.16, 0.34, 0x42c7c9);
    tri([0, 0, -0.2], [0, 0.16, -0.48], [0, -0.16, -0.48], 0xffad43);
    for (let s of [-1, 1])
      oval(0.067 * s, 0.045, 0.23, 0.022, 0.022, 0.022, dark);
    return;
  }
  let stag = name === "Stag" || uplandGame.includes(name),
    wolf = name === "Wolf",
    c =
      name === "Dune oryx"
        ? 0xd4b185
        : name === "Alpine ibex"
          ? 0x755b49
          : stag
            ? 0x9d613a
            : wolf
              ? 0x6a6561
              : 0xdd7826,
    h = stag ? 1.06 : 0.71,
    head = h + (stag ? 0.67 : 0.27);
  torso(h, c, stag, wolf);
  ring(0, h, 0.43, 0.245, head - h, 0.166, c, 9, 1, 0, 0.29);
  if (!stag && !wolf) tigerFace(head, c);
  else {
    round(0, head, 0.78, 0.178, 0.192, 0.225, c, 12);
    round(
      0,
      head - 0.054,
      0.976,
      0.125,
      0.11,
      0.182,
      stag ? 0xc68a5f : ivory,
      12,
    );
    round(0, head - 0.02, 1.119, 0.077, 0.057, 0.058, dark, 10);
  }
  ring(0, h - 0.23, -0.88, 0.047, 0.32, 0.106, stag ? ivory : c, 6, 1, 0, 0.23);
  if (!stag)
    ring(
      0,
      h - 0.43,
      -1.16,
      0.025,
      0.22,
      0.064,
      wolf ? dark : c,
      6,
      1,
      0,
      0.31,
    );
  for (let s of [-1, 1]) {
    if (stag || wolf) {
      round(s * 0.142, head + 0.054, 0.926, 0.009, 0.009, 0.008, ivory, 6);
      if (stag)
        for (let j = 0; j < 6; j++)
          round(
            s * 0.261,
            h + 0.085 + 0.038 * sin(j * 4),
            -0.32 + j * 0.108,
            0.018,
            0.024,
            0.021,
            0xecc393,
            5,
          );
      round(s * 0.13, head + 0.046, 0.91, 0.031, 0.034, 0.031, dark, 5);
      ring(
        s * 0.128,
        head + 0.11,
        0.732,
        0.094,
        stag ? 0.206 : 0.135,
        0.015,
        c,
        6,
        0.56,
        s * 0.12,
        -0.05,
      );
    }
    for (let k of [-1, 1]) paws(s, k, h, c, stag, wolf);
    if (uplandGame.includes(name)) {
      const ibex = name === "Alpine ibex";
      let u = s * 0.097,
        w = head + 0.117,
        v = 0.79;
      for (let j = 0; j < 9; j++) {
        const angle = ibex ? 0.22 + j * 0.21 : 0.45;
        const dh = cos(angle) * 0.095,
          dz = -sin(angle) * 0.095;
        ring(
          u,
          w,
          v,
          (9 - j) * (ibex ? 0.009 : 0.004),
          dh,
          (8 - j) * (ibex ? 0.009 : 0.004),
          j % 2 ? 0x463b32 : 0x625043,
          7,
          1,
          s * 0.016,
          dz,
        );
        u += s * 0.016;
        w += dh;
        v += dz;
      }
      round(s * 0.106, head - 0.012, 0.992, 0.024, 0.048, 0.12, 0x403229);
    } else if (stag) {
      for (let j = 0; j < 3; j++) {
        ring(
          s * (0.116 + j * 0.097),
          head + 0.16 + j * 0.166,
          0.74 - j * 0.079,
          0.032 - j * 0.006,
          0.17,
          0.027 - j * 0.008,
          ivory,
          5,
          1,
          s * 0.097,
          -0.079,
        );
        ring(
          s * (0.116 + j * 0.097),
          head + 0.16 + j * 0.166,
          0.74 - j * 0.079,
          0.022,
          0.184,
          0,
          ivory,
          5,
          1,
          -s * 0.028,
          0.048,
        );
      }
    }
  }
}
function animatedMaterial(name, pose) {
  if(name==="Snow tiger")name="SnowTiger";
  if (uplandGame.includes(name)) name = "Stag";
  let m = mat.clone();
  let motion =
    name === "Butterfly"
      ? `float hinge=.39+.83*sin(beat*20.+modelMatrix[3].x);
         transformed.x=position.x*cos(hinge);
         transformed.y+=abs(position.x)*sin(hinge);`
      : oceanLife.includes(name)
        ? "transformed.y+=sin(beat*2.7+position.z*2.)*abs(position.x)*.18;"
        : name === "Reef fish"
          ? "transformed.x+=sin(beat*9.+position.z*5.)*max(.0,-position.z)*.35;"
          : "transformed.z+=sin(beat*4.8)*sign(position.x)*sign(position.z+.01)*max(0.," +
            (name === "Stag" ? ".71" : ".49") +
            "-position.y)*.27;";
  if (["Stag", "Wolf", "Tiger","SnowTiger","Bear"].includes(name)) {
    motion = `
    float cycle=animalPose.x;
    float gallop=smoothstep(.86,1.42,animalPose.y);
    float foot=cycle+(position.z<0.?mix(1.68,3.04,gallop):0.)+(position.x<0.?mix(3.14159,.82,gallop):0.);
    float flex=sin(cycle+.72)*gallop;
    transformed.z+=flex*.048*position.z;
    transformed.y+=flex*.036*smoothstep(.27,.75,position.y);
    transformed.x+=.028*sin(beat*1.25+cycle)*smoothstep(.42,.88,position.z)*(1.-gallop);
    float limb=(1.-smoothstep(.07,${name === "Stag" ? ".87" : ".55"},position.y))*smoothstep(-.86,-.57,position.z);
    transformed.z+=sin(foot)*limb*.184*animalPose.y;
    transformed.y+=.078*max(0.,cos(foot))*limb*animalPose.y+.016*sin(cycle*2.)*animalPose.y;
    transformed.y+=.039*sin(beat*1.72)*smoothstep(.49,1.07,position.z);
    float haunch=1.-smoothstep(-.36,.41,position.z);
 float fold=animalPose.z*${name === "Wolf" ? "haunch" : "1."};
 float legHeight=${name === "Stag" ? ".78" : ".50"};
 transformed.y-=fold*min(max(0.,position.y),legHeight)*.86;
 transformed.z+=fold*limb*sign(position.z)*.21;
 // Horns and antlers follow the skull rigidly when the head goes down.
 float skull=mix(position.z,.84,${name === "Stag" ? "smoothstep(1.76,1.84,position.y)" : "0."});
 float head=smoothstep(.35,.99,skull)*animalPose.w;
 float nod=head*${name === "Stag" ? "1.22" : ".58"};
 vec2 neck=transformed.yz-vec2(legHeight+.19,.39);
 transformed.yz=vec2(legHeight+.19,.39)+mat2(cos(nod),sin(nod),-sin(nod),cos(nod))*neck;
 transformed.y+=.009*sin(beat*2.7+cycle)*smoothstep(.42,.89,position.y);
    transformed.x+=.21*sin(beat*2.35+position.z*2.)*(1.-smoothstep(-1.16,-.71,position.z));
    `;
  }
  if (gaits.kinds[name]) motion = gaits.glsl(name);
  if (name === "Pack camel")
    motion = `
    float nod=sin(beat*1.1+modelMatrix[3].x);
    transformed.y+=.024*nod*smoothstep(.7,1.3,position.y);
    transformed.y-=.23*(1.+nod)*smoothstep(.64,1.55,-position.z);
    transformed.x+=.12*sin(beat*.78)*smoothstep(1.7,2.4,position.y);`;
  if (name === "Frost seal")
    motion = `
    transformed.y+=.13*sin(beat*4.3+position.z*2.)*(1.-smoothstep(-.86,-.1,position.z));
    transformed.z+=sin(beat*4.)*.14*smoothstep(.23,.48,abs(position.x));`;
  if (pelagic.includes(name)) motion = deepMotion(name);
  if (name === "Gull" || raptors.includes(name))
    motion = `
 float beatPhase=beat*5.9-abs(position.x)*1.3+modelMatrix[3].z*.18;
 float flap=smoothstep(-.4,.42,sin(beat*.89+modelMatrix[3].x*.12));
 transformed.y+=abs(position.x)*(.13+.52*sin(beatPhase)*flap);
 transformed.z+=.076*abs(position.x)*cos(beatPhase)*flap;`;
  if (name === "Wayfarer")
    motion =
      "float gait=animalPose.y>.5?animalPose.x:beat*5.45+modelMatrix[3].x; float side=sign(position.x); transformed.z+=side*sin(gait)*(.36*max(0.,.75-position.y)-smoothstep(.24,.28,abs(position.x))*.39*max(0.,1.3-position.y));transformed.y+=.057*max(0.,cos(gait)*side)*(1.-smoothstep(.0,.35,position.y))+.019*abs(sin(gait))+.009*smoothstep(.72,1.45,position.y)*cos(gait*2.); transformed.x+=.027*sin(gait)*smoothstep(.31,1.2,position.y);";
  if (name === "Sky rider")
    motion = `
    float air=beat*2.23+modelMatrix[3].x*.16;
    float arm=smoothstep(.22,.31,abs(position.x))*(1.-smoothstep(1.24,1.45,position.y));
    transformed.y+=arm*(1.32-position.y)*(1.56+.2*sin(air)*sign(position.x));
    transformed.z+=arm*.24;
    transformed.z-=max(0.,.78-position.y)*(.36+.2*sin(air+position.x*11.));
  `;
  if (name === "Resting")
    motion = `
  float breath=sin(beat*2.35+modelMatrix[3].x);
  transformed.y+=.006*breath*smoothstep(.82,1.31,position.y);
  transformed.x+=.008*sin(beat*1.5+modelMatrix[3].z)*smoothstep(.42,1.66,position.y);
  transformed.z+=.012*breath*smoothstep(.21,.32,abs(position.x));
  `;
  m.userData.motion = name;
  m.customProgramCacheKey = () => name + motion;
  const drive = (s) => {
    s.uniforms.beat = time;
    s.uniforms.animalPose = { value: pose || new T.Vector4(0, 0, 0, 0) };
    s.uniforms.animalGait = { value: pose ? (pose.gait ??= new T.Vector4(1, 0.6, 0, 0)) : new T.Vector4(1, 0.6, 0, 0) };
    s.uniforms.animalHurt = { value: pose ? (pose.hurt ??= new T.Vector4(0, 0, 0, 0)) : new T.Vector4(0, 0, 0, 0) };
    s.vertexShader =
      "uniform vec4 animalPose,animalGait,animalHurt;uniform float beat;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + motion,
      );
  };
  if (gaits.kinds[name]) {
    // The shadow has to run too.
    const shade = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    shade.customProgramCacheKey = () => name + "shade";
    shade.onBeforeCompile = (s) => {
      drive(s);
      s.vertexShader = "#define SHADE\n" + s.vertexShader;
    };
    m.userData.shade = shade;
  }
  m.onBeforeCompile = (s) => {
    drive(s);
    if (["Stag", "Wolf", "Tiger","SnowTiger","Bear","Lion","Tapir","Gazelle"].includes(name)) peltShader(s, name);
  };
  return m;
}

// Local coordinates keep the stone courses aligned across the hall and its wings.
const hallMaterial = mat.clone();
hallMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.grain = { value: grain };
  const vary = "varying vec3 surfacePoint,faceAxis;\n";
  shader.vertexShader =
    vary +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
 surfacePoint=position;faceAxis=abs(normal);`,
    );
  shader.fragmentShader =
    field +
    vary +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
 vec2 uvWall=faceAxis.y>.8?surfacePoint.xz:vec2(faceAxis.x>faceAxis.z?surfacePoint.z:surfacePoint.x,surfacePoint.y);
 vec3 dye=diffuseColor.rgb;
 float grit=fb(uvWall*17.);
 if(abs(dye.r-dye.g)<.06 && faceAxis.y<.8){
 vec2 bricks=uvWall*vec2(1.11,2.38)+.028*grit;
 bricks.x+=.5*mod(floor(bricks.y),2.);
 vec2 gap=abs(fract(bricks)-.5);
 float seam=max(gap.x*2.,gap.y*2.);
 diffuseColor.rgb*=(.59+.42*grit+.29*n(floor(bricks)+.5))*(1.+.14*smoothstep(.78,.93,seam)-.48*smoothstep(.92,.99,seam));
 }else{
 float wood=fb(uvWall*vec2(2.,39.)+.35*grit);
 diffuseColor.rgb*=.66+.36*wood+.31*grit;
 }
 diffuseColor.rgb*=.62+.38*smoothstep(0.,.61,surfacePoint.y);
 if(dye.r>.91&&dye.g>.39)totalEmissiveRadiance+=vec3(.62,.35,.13);
 `,
    );
};

// A woven surface for the glider and ships. Vertex weights keep cloth
// attached to the yards while the centre of each panel catches gusts.
function rigCanvas(m, kind) {
  const geo = m.geometry,
    p = geo.attributes.position,
    weight = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i),
      z = p.getZ(i);
    if (kind === "brig" && v > 4.4) {
      const billow = (z < -2 ? -3.83 : 1.27) - z;
      if (billow > 0.01 && billow < 1.17) weight[i] = billow;
    } else if(kind==="escort"&&v>2&&v<6.86)weight[i]=max(0,min(1.15,-z));
    else if (kind === "silk")
      weight[i] = max(0, sin(((v - 4.5) * PI) / 8.15)) * 0.36;
    else if (kind === "skiff" && v > 1.2)
      weight[i] = max(0, abs(u) - 0.09) * 0.59;
    else if (kind === "wing" && v > 1.7) weight[i] = 0.24 * abs(u);
  }
  geo.setAttribute("clothWeight", new T.BufferAttribute(weight, 1));
  const fabric = mat.clone();
  fabric.customProgramCacheKey = () => "canvas-" + kind;
  fabric.onBeforeCompile = (s) => {
    s.uniforms.clock = time;
    s.uniforms.pressure = windPower;
    s.uniforms.grain = { value: grain };
    const vary = "varying vec3 canvasPoint;\n";
    s.vertexShader =
      vary +
      "attribute float clothWeight;uniform float clock,pressure;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 canvasPoint=position;
 float gust=pressure*clothWeight*(.075*sin(clock*2.7+position.y*1.61)+.026*sin(7.*clock+position.x*5.));
 transformed.${kind === "wing" ? "y" : "z"}-=gust;`,
      );
    s.fragmentShader =
      field +
      vary +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec2 clothUV=canvasPoint.xy+vec2(.17,.76)*canvasPoint.z;
 float fiber=n(clothUV*vec2(31.,121.));
 diffuseColor.rgb*=.71+.29*fiber+.27*fb(7.*clothUV);
 `,
      );
  };
  m.material = fabric;
  return m;
}

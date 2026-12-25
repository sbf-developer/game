// Tiled scan atlas with world-space projection. Each quadrant is one material.
// Keep the original day cycle, sky, tree motion and underwater shader.
const finish=(()=>{
  const wet=dampGround,amount={value:0},light={value:.25};
  let loaded=false;
  const architecture=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83});
  const sample=name=>new Promise((resolve,reject)=>{
    const map=new T.TextureLoader().load(scannedMaps[name],resolve,undefined,reject);
    map.flipY=false;map.anisotropy=min(renderer.capabilities.getMaxAnisotropy(),4);
    if(name==="color")map.colorSpace=T.SRGBColorSpace;
  });
  const scans={};
  function environment(){
    const bytes=atob(scannedMaps.sky),w=512,h=256,data=new Uint16Array(w*h*4);
    for(let i=0;i<w*h;i++){
      const offset=4*((255-floor(i/w))*2048+(i%w)*2);
      const power=2**(bytes.charCodeAt(offset+3)-136);
      for(let j=0;j<3;j++)data[i*4+j]=T.DataUtils.toHalfFloat(min(64,bytes.charCodeAt(offset+j)*power));
      data[i*4+3]=T.DataUtils.toHalfFloat(1);
    }
    const hdr=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
    hdr.mapping=T.EquirectangularReflectionMapping;hdr.needsUpdate=true;
    const pm=new T.PMREMGenerator(renderer);
    const result=pm.fromEquirectangular(hdr);
    hdr.dispose();pm.dispose();
    return result.texture;
  }
  function shader(s,terrain){
    Object.assign(s.uniforms,scans,{detailMix:amount,surfaceWet:wet,skyGain:light});
    s.vertexShader="attribute float veil;varying vec3 scanWorld;varying vec3 scanAxis;\n"+s.vertexShader.replace(
      "#include <project_vertex>",`scanWorld=(modelMatrix*vec4(transformed,1.)).xyz;
       scanAxis=mat3(modelMatrix)*normal;
       #include <project_vertex>
       if(veil>.5)gl_Position=vec4(2.,2.,2.,1.);`);
    s.fragmentShader=`
      varying vec3 scanWorld; varying vec3 scanAxis;
      uniform sampler2D scanBase,scanNormal,scanSurface;
      uniform float detailMix,surfaceWet,skyGain;
      vec2 tileUV(vec2 uv,vec2 cell){return .5*(cell+.002+.996*fract(uv));}
      `+s.fragmentShader.replace("#include <roughnessmap_fragment>",`
      #include <roughnessmap_fragment>
      vec3 axis=abs(normalize(scanAxis));
      bool flatFace=axis.y>max(axis.x,axis.z);
      vec2 coord=flatFace?scanWorld.xz:vec2(axis.x>axis.z?scanWorld.z:scanWorld.x,-scanWorld.y);
      vec3 paint=diffuseColor.rgb;
      float lum=dot(paint,vec3(.25,.65,.1));
      bool timber=paint.r>paint.g*1.56 && paint.g>paint.b*1.15;
      bool green=paint.g>paint.r*1.09&&paint.g>paint.b*1.25;
      bool groundFace=${terrain?'kind.y<.5&&kind.x<.001':'false'};
      vec2 cell=groundFace?vec2(flatFace?1.:0.,1.):vec2(timber?1.:0.,0.);
      float blend=detailMix*(1.-smoothstep(38.,102.,length(vViewPosition)));
      if(!groundFace&&(green||lum>.74||paint.b>paint.r*1.45))blend*=.12;
      if(groundFace&&scanWorld.y>27.)blend*=.35;
      coord/=groundFace?3.7:timber?2.45:3.85;
      vec2 uv=tileUV(coord,cell);
      vec3 packedScan=texture2D(scanSurface,uv).rgb;
      vec3 scanEye=normalize(cameraPosition-scanWorld);
      vec2 along=flatFace?scanEye.xz:vec2(axis.x>axis.z?scanEye.z:scanEye.x,-scanEye.y);
      uv=tileUV(coord+along*(packedScan.b-.5)*.021*blend,cell);
      vec3 albedo=texture2D(scanBase,uv).rgb;
      vec3 normalDetail=texture2D(scanNormal,uv).xyz*2.-1.;
      float moisture=surfaceWet*(.16+.84*axis.y)*(1.-smoothstep(25.,34.,scanWorld.y));
      float ao=clamp(packedScan.r,.33,1.);
      float grainLight=clamp(dot(albedo,vec3(.25,.65,.1))*3.9,.27,1.9);
      vec3 worn=mix(paint*grainLight,albedo*clamp(lum*4.,.23,1.35),groundFace?.19:.36);
      diffuseColor.rgb=mix(paint,worn*mix(.58,1.13,ao),blend*.85)*(1.-.16*moisture);
      if(groundFace&&green)diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.80,.66)*(.86+.28*sin(scanWorld.x*.19+sin(scanWorld.z*.13)*2.2)*cos(scanWorld.z*.17)),smoothstep(26.,16.,scanWorld.y));
      roughnessFactor=clamp(mix(roughnessFactor,packedScan.g,blend)-.44*moisture,.21,1.);
      `).replace("#include <normal_fragment_maps>",`
      #include <normal_fragment_maps>
      vec3 basisX=flatFace||axis.z>=axis.x?vec3(1.,0.,0.):vec3(0.,0.,1.);
      vec3 basisY=flatFace?vec3(0.,0.,1.):vec3(0.,-1.,0.);
      vec3 bump=mat3(viewMatrix)*(normalDetail.x*basisX+normalDetail.y*basisY);
      normal=normalize(normal+blend*.66*(bump-normal*dot(bump,normal)));
      `).replace("#include <aomap_fragment>",`
      #include <aomap_fragment>
      reflectedLight.indirectDiffuse*=mix(1.,ao,blend);
      reflectedLight.indirectSpecular*=mix(1.,ao,blend);
      `);
  }
  const decorate=landscape.onBeforeCompile;
  let detailed=true;
  function configure(){
    landscape.onBeforeCompile=(s,r)=>{decorate(s,r);if(detailed)shader(s,true);};
    architecture.onBeforeCompile=s=>{if(detailed)shader(s,false);};
    landscape.customProgramCacheKey=()=>"terrain-scans"+detailed;
    architecture.customProgramCacheKey=()=>"stone-scans"+detailed;
    landscape.needsUpdate=architecture.needsUpdate=true;
  }
  const ready=Promise.all(["color","normal","surface"].map(sample)).then(([color,normal,surface])=>{
    scans.scanBase={value:color};scans.scanNormal={value:normal};scans.scanSurface={value:surface};
    configure();
    loaded=true;window.addEventListener("load",()=>{redraw=true;},{once:true});
    if(renderer.capabilities.isWebGL2&&renderer.extensions.has("EXT_color_buffer_float")){
      const env=environment();
      architecture.envMap=landscape.envMap=env;
    }
  }).catch(e=>console.warn("Local materials unavailable",e));
  function update(){
    if(loaded&&detailed!==(qualityIndex>0)){detailed=!detailed;configure();}
    amount.value=loaded?[0,.81,1][qualityIndex]:0;
    light.value=(.035+.49*sunLevel.value)*(1-.22*weather.cover-.23*weather.gloom);
    architecture.envMapIntensity=landscape.envMapIntensity=light.value;
    renderer.toneMappingExposure=(1.03+.13*(1-sunLevel.value))*prefs.bright/100;
  }
  return {architecture,ready,update,get loaded(){return loaded;}};
})();

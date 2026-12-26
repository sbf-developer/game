// High setting only. Keep UI in DOM and never accumulate menus or interior passes.
const filmPass=(()=>{
  let frame=0,sceneTarget,history,write;
  const make=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  const quad=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const u={};
  for(const name of ["image","zbuf","memory","current","inverseVP","lastVP","pixel","planes","eyeAt","sunward","historyMix","wet","rays","clockNow","riderAt","riderShift"])u[name]={value:null};
  u.current.value=new T.Matrix4();u.inverseVP.value=new T.Matrix4();u.lastVP.value=new T.Matrix4();
  u.riderAt.value=new T.Vector4();u.riderShift.value=new T.Vector3();const riderLast=new T.Vector3();
  u.pixel.value=new T.Vector2();u.planes.value=new T.Vector2();
  const vertexShader="varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}";
  const composite=new T.ShaderMaterial({uniforms:u,vertexShader,depthTest:false,depthWrite:false,toneMapped:false,
    fragmentShader:`
    varying vec2 tex;
    uniform sampler2D image,zbuf,memory;
    uniform mat4 inverseVP,current,lastVP;
    uniform vec2 pixel,planes;
    uniform vec3 eyeAt,sunward;
    uniform float historyMix,wet,rays,clockNow;
    uniform vec4 riderAt;uniform vec3 riderShift;
    float depthAt(vec2 uv){
      float z=texture2D(zbuf,uv).r;
      return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));
    }
    vec2 screen(vec4 q){return q.xy/q.w*.5+.5;}
    float border(vec2 uv){vec2 a=min(uv,1.-uv);return smoothstep(.0,.08,min(a.x,a.y));}
    void main(){
      float z=texture2D(zbuf,tex).r,d=depthAt(tex);
      vec4 world=inverseVP*vec4(tex*2.-1.,z*2.-1.,1.);
      vec3 p=world.xyz/world.w;
      vec3 view=normalize(p-eyeAt);
      vec3 col=texture2D(image,tex).rgb;
      vec3 low=col,high=col,blur=vec3(0.);
      float occ=0.;
      for(int i=0;i<8;i++){
        float a=float(i)*2.39996;vec2 dir=vec2(cos(a),sin(a));
        vec3 c=texture2D(image,tex+pixel*dir*1.35).rgb;
        high=max(high,c);low=min(low,c);
        float radius=clamp(.24/max(.1,d),.002,.021)*(.4+.075*float(i));
        vec2 tap=tex+dir*radius*vec2(pixel.x/pixel.y,1.);
        float dz=d-depthAt(tap);
        occ+=smoothstep(.032,.21,dz)*(1.-smoothstep(.24,1.3,dz));
        blur+=texture2D(image,tex+pixel*dir*2.15).rgb;
      }
      float focus=depthAt(vec2(.5));
      float coc=smoothstep(.15,.55,abs(1./max(focus,1.)-1./max(d,.4)));
      col=mix(col,blur*.125,coc*.34);
      col*=1.-.055*occ*(1.-smoothstep(8.,34.,d));
      // Short reflection rays on the water plane and rain-soaked level ground.
      vec3 norm=normalize(cross(dFdx(p),dFdy(p)));
      bool sea=abs(p.y)<.27&&eyeAt.y>.32&&view.y<-.01;
      if(d<58.&&(sea||(wet>.46&&norm.y>.92))){
        vec3 n=sea?normalize(vec3(.026*sin(p.x*3.+clockNow),1.,.04*cos(p.z*2.+clockNow))):norm;
        vec3 ray=reflect(view,n);
        float stride=.15;
        for(int i=0;i<14;i++){
          stride*=1.43;
          vec4 clip=current*vec4(p+n*.09+ray*stride,1.);
          vec2 uv=screen(clip);
          if(clip.w<=0.||border(uv)==0.)break;
          float gap=clip.w-depthAt(uv);
          if(gap>0.&&gap<.24+.32*stride){
            float gloss=pow(1.-clamp(-dot(view,n),0.,1.),3.);
            col=mix(col,texture2D(image,uv).rgb,border(uv)*(sea?.18+.51*gloss:wet*(.06+.19*gloss)));
            break;
          }
        }
      }
      // Integrate low-lying haze, shading sun shafts with samples of sky visibility.
      vec4 sunClip=current*vec4(eyeAt+normalize(sunward)*400.,1.);
      float mist=0.,openSky=0.;
      for(int i=0;i<6;i++){
        float f=(float(i)+.5)/6.;
        float height=eyeAt.y+view.y*min(130.,d)*f;
        mist+=exp(-max(0.,height)*.063);
        if(sunClip.w>0.){
          vec2 s=mix(tex,screen(sunClip),f*.35);
          openSky+=border(s)*smoothstep(85.,180.,depthAt(s));
        }
      }
      float haze=(1.-exp(-.00024*mist*min(d,125.)))*smoothstep(.1,2.,eyeAt.y);
      col=mix(col,vec3(.58,.68,.78)*(.21+.79*rays),haze);
      col+=vec3(1.,.85,.61)*rays*pow(max(0.,dot(view,normalize(sunward))),9.)*openSky*.024*smoothstep(3.,56.,d);
      // Reproject only valid history. Clamp it to the current neighbourhood.
      // The traveller moves with the camera, so follow that motion, not the ground.
      bool own=distance(p,riderAt.xyz)<riderAt.w;
      vec4 previous=lastVP*vec4(own?p-riderShift:p,1.);
      vec2 uv=screen(previous);
      vec4 old=texture2D(memory,uv);
      float valid=historyMix*border(uv)*step(.01,previous.w)*(1.-smoothstep(.01,.05,abs(old.a-previous.w)/max(d,.1)));
      vec2 motion=clamp(uv-tex,-pixel*5.,pixel*5.);
      vec3 smear=texture2D(image,tex+motion*.5).rgb;
      if(!own)col=mix(col,smear,.11*valid*smoothstep(.001,.006,length(motion)));
      col=mix(col,clamp(old.rgb,low*.93,high*1.08+.012),valid*(own?.4:.66));
      gl_FragColor=vec4(col,min(d,2000.));
    }`});
  const display=new T.ShaderMaterial({uniforms:u,vertexShader,depthTest:false,depthWrite:false,
    fragmentShader:`varying vec2 tex;uniform sampler2D image;uniform vec2 pixel;
    // Catmull-Rom in five taps keeps edges crisp when the picture is smaller than the screen;
    // then a little sharpening, never beyond what the neighbours hold, so nothing gets a halo.
    vec3 at(vec2 p){return texture2D(image,p).rgb;}
    void main(){
      vec2 q=tex/pixel,c0=floor(q-.5)+.5,f=q-c0;
      vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;
      vec2 a=(c0-1.)*pixel,b=(c0+w2/w12)*pixel,d=(c0+2.)*pixel;
      vec4 s=vec4(at(vec2(b.x,a.y)),1.)*w12.x*w0.y+vec4(at(vec2(a.x,b.y)),1.)*w0.x*w12.y+vec4(at(b),1.)*w12.x*w12.y+vec4(at(vec2(d.x,b.y)),1.)*w3.x*w12.y+vec4(at(vec2(b.x,d.y)),1.)*w12.x*w3.y;
      vec3 c=s.rgb/s.a,n=at(tex+vec2(0.,pixel.y)),e=at(tex+vec2(pixel.x,0.)),o=at(tex-vec2(0.,pixel.y)),v=at(tex-vec2(pixel.x,0.)),m=at(tex);
      vec3 lo=min(m,min(min(n,e),min(o,v))),hi=max(m,max(max(n,e),max(o,v)));
      c=clamp(c+(c-(n+e+o+v)*.25)*.32,lo,hi);
      c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.92);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),display);
  screen.frustumCulled=false;quad.add(screen);
  function render(){
    if(qualityIndex!==2||!renderer.capabilities.isWebGL2||!renderer.extensions.has("EXT_color_buffer_float")){
      frame=0;
      if(sceneTarget){sceneTarget.dispose();write.dispose();history.dispose();sceneTarget=null;}
      renderer.render(scene,cam);return;
    }
    if(!sceneTarget){
      sceneTarget=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)});
      history=make();write=make();
    }
    const w=Math.max(16,Math.round(canvas.width*resolutionFactor)),h=Math.max(16,Math.round(canvas.height*resolutionFactor));
    if(sceneTarget.width!==w||sceneTarget.height!==h){
      for(const rt of [sceneTarget,history,write])rt.setSize(w,h);
      frame=0;
    }
    const proj=cam.projectionMatrix.clone();
    try{
      const jitter=[[.25,-.33],[-.25,.33],[.375,.11],[-.375,-.11]][frame%4];
      cam.projectionMatrix.elements[8]+=2*jitter[0]/w;cam.projectionMatrix.elements[9]+=2*jitter[1]/h;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      renderer.setRenderTarget(sceneTarget);renderer.render(scene,cam);
      u.current.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
      u.inverseVP.value.copy(u.current.value).invert();
      if(!frame)u.lastVP.value.copy(u.current.value);
      u.image.value=sceneTarget.texture;u.zbuf.value=sceneTarget.depthTexture;
      u.memory.value=history.texture;u.pixel.value.set(1/w,1/h);u.planes.value.set(cam.near,cam.far);
      u.riderShift.value.subVectors(hero.position,riderLast);riderLast.copy(hero.position);
      u.riderAt.value.set(hero.position.x,hero.position.y+(glide?1.8:1),hero.position.z,hero.visible&&!inside&&u.riderShift.value.lengthSq()<4?(glide?4.3:mounted?2.6:1.35):0);
      u.eyeAt.value=cam.position;u.sunward.value=solar.value;u.historyMix.value=frame?1:0;
      u.wet.value=weather.wet;u.rays.value=sunLevel.value*(1-weather.cover)*(1-min(1,weather.fog*25));u.clockNow.value=t;
      screen.material=composite;renderer.setRenderTarget(write);renderer.render(quad,camera);
      u.lastVP.value.copy(u.current.value);
      u.image.value=write.texture;screen.material=display;renderer.setRenderTarget(null);renderer.render(quad,camera);
      [write,history]=[history,write];frame++;
    }finally{
      renderer.setRenderTarget(null);cam.projectionMatrix.copy(proj);cam.projectionMatrixInverse.copy(proj).invert();
    }
  }
  const high=()=>qualityIndex===2&&renderer.capabilities.isWebGL2&&renderer.extensions.has("EXT_color_buffer_float");
  // Where the world is drawn decides how its shaders are built, so both of these ask the same question as render().
  function onto(f){
    if(high()&&!sceneTarget){sceneTarget=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)});history=make();write=make();frame=0;}
    renderer.setRenderTarget(high()?sceneTarget:null);try{return f();}finally{renderer.setRenderTarget(null);}
  }
  // Some groups carry a cloth of their own without a shape; the compiler trips over those.
  const compile=()=>onto(()=>{const bare=[];scene.traverse(o=>{if(o.material&&!o.geometry){bare.push([o,o.material]);o.material=undefined;}});try{return renderer.compile(scene,cam);}finally{for(const [o,m] of bare)o.material=m;}}),tiny=new T.Vector4();
  // One small frame, seen by nobody.
  function peek(){
    onto(()=>{if(high()){const v=sceneTarget.viewport.clone();sceneTarget.viewport.set(0,0,2,2);renderer.setRenderTarget(sceneTarget);renderer.render(scene,cam);sceneTarget.viewport.copy(v);}
      else{renderer.getViewport(tiny);renderer.setViewport(0,0,2,2);renderer.render(scene,cam);renderer.setViewport(tiny);}});
  }
  return {render,compile,peek,high};
})();

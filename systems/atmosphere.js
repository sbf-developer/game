// One camera-relative shell bridges local terrain and the orbital view.
const cloudsAbove = new T.Mesh(
  new T.SphereGeometry(64, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      grain: { value: grain },
      clock: time,
      daylight: sunLevel,
      level: { value: 0 },
    },
    vertexShader:
      "varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      field +
      `
 varying vec3 ray;
 uniform float level,clock,daylight;
 void main(){
 vec3 d=normalize(ray);
 float depth=max(.018,-d.y);
 vec2 p=d.xz/depth*(2.+level*3.)+cameraPosition.xz*.014+vec2(.02*clock,0.);
 float base=fb(p),detail=fb(p*4.);
 float vapor=smoothstep(.33,.66,base*.79+detail*.21);
 vec3 lower=mix(vec3(.095,.32,.52),vec3(.18,.48,.39),smoothstep(.48,.56,fb(p*.17)));
 vec3 clouds=mix(vec3(.55,.69,.83),vec3(1.,.98,.93),smoothstep(.32,.68,base+.09*detail));
 lower=mix(lower,clouds,vapor);
 vec3 edge=mix(vec3(.99,.88,.76),vec3(.36,.76,.98),level);
 vec3 upper=mix(edge,mix(vec3(.14,.43,.7),vec3(.008,.025,.085),level),smoothstep(-.04,.42,d.y));
 vec3 c=mix(upper,lower,smoothstep(.0,.32,-d.y));
 c+=vec3(.65,.39,.2)*pow(max(0.,dot(d,normalize(vec3(.48,.28,-1.)))),15.);
 gl_FragColor=vec4(c*(.17+.83*daylight),smoothstep(68.,148.,cameraPosition.y));
 }`,
  }),
);
scene.add(cloudsAbove);
function atmosphere() {
  windPower.value =
    0.72 +
    0.45 * sin(t * 0.031) +
    0.17 * sin(t * 0.79 + 0.4 * sin(t * 0.56)) +
    1.47 * rainAmount.value;
  if (sailing)
    wake.value.set(
      x,
      z,
      boatHeading + (skiffSpeed < 0 ? PI : 0),
      min(1, abs(skiffSpeed) * 0.2),
    );
  else if (swim)
    wake.value.set(
      x,
      z,
      Math.atan2(-travelX, -travelZ),
      min(0.54, hypot(travelX, travelZ) * 0.16) * max(0, min(1, (y + 1.6) * 2)),
    );
  else wake.value.set(x, z, yaw, glide ? min(1, max(0, 1.8 - y)) : 0);
  const speed = helm.active ? helm.speed : captain.speed;
  keelWake.value.set(
    brig.position.x,
    brig.position.z,
    brig.rotation.y + (speed < 0 ? PI : 0),
    min(1, abs(speed) / 3),
  );
  cloudsAbove.visible = cam.position.y > 68;
  cloudsAbove.position.copy(cam.position);
  cloudsAbove.material.uniforms.level.value = min(
    1,
    max(0, (cam.position.y - 130) / 340),
  );
  gust.value.set(x, y + 1.6, z, glide ? min(1, airspeed / 22) : 0);
}

// Weather fronts move in world space. A single batch of camera-relative
// streaks stays anchored to the ground as the player turns or travels.
const weather = { rain: 0, wet: 0, cabin: false };
const snowfall = { value: 0 };
sea.material.uniforms.snowAtSea = snowfall;
const droplets = new T.BufferGeometry(),
  dropVertices = new Float32Array(900 * 6);
for (let i = 0; i < 900; i++) {
  const a = hash(i, 118) * 22,
    b = hash(i, 119) * 16,
    c = hash(i, 120) * 22;
  dropVertices.set([a, b, c, a, b + 24, c], 6 * i);
}
droplets.setAttribute("position", new T.BufferAttribute(dropVertices, 3));
const shower = new T.LineSegments(
  droplets,
  new T.ShaderMaterial({
    uniforms: {
      snow: snowfall,
      clock: time,
      intensity: rainAmount,
      daylight: sunLevel,
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
 uniform float clock,intensity,daylight,snow;
 varying float alpha;
 void main(){
 float tip=step(20.,position.y);
 vec3 seed=vec3(position.x,position.y-tip*24.,position.z);
 vec3 fall=vec3(2.+sin(.42*clock),-13.,.84);
 vec3 bounds=vec3(22.,16.,22.);
 vec3 rel=mod(seed+vec3(2.*clock-2.38*cos(.42*clock),-13.*clock,.84*clock)-cameraPosition,bounds)-.5*bounds;
 if(snow>.5){
 vec3 drift=vec3(.59*clock+sin(seed.z+clock),-1.6*clock,.57*cos(seed.x+clock*.84));
 rel=mod(seed+drift-cameraPosition,bounds)-.5*bounds;
 fall=vec3(.47,-1.89,.32);
 }
 alpha=(1.+2.5*snow)*intensity*(.07+.19*daylight)*(.42+.58*tip)*smoothstep(.8,2.4,length(rel))*(1.-smoothstep(8.,11.,length(rel)));
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+rel+fall*tip*.027,1.);
 }`,
    fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(.71,.86,.96,alpha);}`,
  }),
);
shower.frustumCulled = false;
scene.add(shower);
const mistTint = new T.Color();
function weatherFrame(dt) {
  const front =
    0.65 * sin(t * 0.022 + x * 0.0028) + 0.35 * sin(t * 0.037 + z * 0.0033);
  const amount =
    (prefs.weather === "clear" ? 0 : prefs.weather === "rain" ? 0.85 : smooth(min(1, max(0, (front - 0.48) * 3.1)))) *
    max(0, min(1, (88 - max(0, y - ground(x, z))) / 36));
  snowfall.value =
    ground(x, z) > 26 ||
    province(x, z) === 2 ||
    (day % 4 === 3 && province(x, z) !== 3)
      ? 1
      : 0;
  weather.rain = amount * (1 - snowfall.value);
  weather.wet = mix(
    weather.wet,
    weather.rain,
    1 - Math.exp(-dt * (weather.rain > weather.wet ? 0.28 : 0.028)),
  );
  rainAmount.value = amount;
  dampGround.value = weather.wet;
  const cabin =
    shipFloor(x, z) > 0 &&
    abs(deckPoint()[1] - 5.5) < 1.72 &&
    abs(deckPoint()[0]) < 1.68 &&
    y < 4;
  weather.cabin = cabin;
  shower.visible = amount > 0.01 && !shelter && !cabin && foundry.within < .5 && annex.within < .5 && cam.position.y > 0;
  droplets.setDrawRange(0, [540, 1152, 1800][qualityIndex]);
  if (cam.position.y < 0) return;
  const dusk = 1 - smooth(min(1, abs(solar.value.y) * 2.65));
  const valley = max(0, 1 - max(0, y) / 42);
  scene.fog.density *= 1 + valley * (0.46 * dusk + 1.12 * amount);
  scene.fog.color.lerp(mistTint.set(0xffbf93), dusk * sunLevel.value * 0.59);
  scene.fog.color.lerp(
    mistTint.set(0x899aa7).multiplyScalar(0.16 + 0.84 * sunLevel.value),
    amount * 0.84,
  );
  sun.intensity *= 1.24 - 1.08 * amount;
  sun.color.set(0xffebcc).lerp(mistTint.set(0xff9254), dusk * 0.82);
  sun.color.lerp(mistTint.set(0xc9d8ed), amount * 0.8);
  ambient.intensity *= 0.83 + 0.14 * amount;
}

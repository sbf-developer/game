// Overlapping circles along each keel give continuous hulls at every heading.
function hullBlocked(self, u, v, angle, walker = false) {
  if (!walker)
    for (const [row, end, shore] of piers) {
      const big = self === brig,
        radius = big ? 3.2 : 1.15;
      for (let i = -1; i <= 1; i++) {
        const a = u + i * (big ? 6 : 1) * sin(angle),
          b = v + i * (big ? 6 : 1) * cos(angle);
        if (
          a > end - radius &&
          a < shore + radius &&
          abs(b - row) < 1.32 + radius
        )
          return true;
      }
    }
  function against(other) {
    if (self === other || !other.visible) return false;
    const dx = u - other.position.x,
      dz = v - other.position.z;
    if (dx * dx + dz * dz > 400) return false;
    const large = self === brig || !!self?.userData.escort,
      big = other === brig || !!other.userData.escort;
    const n = walker ? 0 : large ? 3 : 1,
      m = big ? 3 : 1;
    // A warship is about nine metres by three, not a six-metre ring round every frame.
    const girth = (g) => (g === brig ? 3.05 : g?.userData.escort ? 1.5 * g.scale.x : 1.04);
    const radius = (walker ? 0.26 : girth(self)) + girth(other);
    for (let i = -n; i <= n; i++)
      for (let j = -m; j <= m; j++) {
        const a = i * (large ? (self === brig ? 1.99 : 1.2 * self.scale.x) : 1.1),
          b = j * (big ? (other === brig ? 1.99 : 1.2 * other.scale.x) : 1.1);
        const du = dx + a * sin(angle) - b * sin(other.rotation.y);
        const dv = dz + a * cos(angle) - b * cos(other.rotation.y);
        if (du * du + dv * dv < radius * radius) return true;
      }
    return false;
  }
  for (const s of flotilla) {
    if (s.hp<=0) continue;
    if (walker) {
      const q=relativePoint(s.g,u,y,v);
      if (q.y<1.04 && q.y>-.98 && hypot(q.x,q.z/2.65)<1.9) return true;
    } else if (against(s.g)) return true;
  }
  for(const submarine of liners) if(!walker && !submarine.air && submarine.g.position.y> -3.72) {
    const radius=self===brig || self?.userData.escort?2.9:1;
    for(const d of [-1,0,1]) {
      const q=relativePoint(submarine.g,u+d*radius*1.8*sin(angle),0,v+d*radius*1.8*cos(angle));
      if(abs(q.x)<2.37+radius && abs(q.z)<8.6+radius) return true;
    }
  }
  if ((!walker && against(brig)) || against(vessel)) return true;
  for (const trip of visitors)
    if (!trip.air && trip.ready && against(trip.group)) return true;
  return false;
}
function skiffWall(u, v) {
  return y > -2.35 && y < 0.49 && hullBlocked(null, u, v, 0, true);
}

// Ferry passengers are children of moving groups, unlike streamed actors.
function movingCast() {
  const cast = [];
  function add(body, trip) {
    if (!body.visible||body.userData.defeated) return;
    const p = body.getWorldPosition(new Vec());
    cast.push({
      body,
      trip,
      x: p.x,
      z: p.z,
      y: p.y,
      guest: true,
      name: "Wayfarer",
    });
  }
  for (const w of spans.walkers) if (w.body.visible) add(w.body, null);
  for (const w of works.crew) if (w.body.visible) add(w.body, null);
  for (const w of foundry.crew) if (w.body.visible) add(w.body, null);
  for (const w of annex.crew) if (w.body?.visible) add(w.body, null);
  for (const sailor of crew) add(sailor, null);
  for (const trip of visitors)
    if (trip.ready && trip.group.visible && !trip.crashing)
      add(trip.group.children[0], trip);
  for (const body of [
    ...dockHands,
    coach.driver,
    coach.draft,
    ...airFleet.map((b) => b.pilot),
  ]) {
    if (body.parent?.visible) add(body, null);
  }
  if (hypot(x - 205, z + 270) < 130) for (const q of alps.guests) if (q.g.parent?.visible) { q.g.userData.loose = true; q.g.userData.velocity = [q.vx || 0, q.vz || 0]; add(q.person, null); }
  if (wyrm.model?.visible && !wyrm.riding) add(wyrm.model, null);
  return cast.concat(company.extra());
}
function guestImpact(o,damage=1) {
  const m = o.body;
  if (m === wyrm.model) {
    wyrm.grounded = false;
    wyrm.until = t + 7;
    wyrm.cx = m.position.x - 22 * cos(wyrm.angle);
    wyrm.cz = m.position.z + 22 * sin(wyrm.angle);
    return;
  }
  if(m.userData.defeated)return;
  m.userData.stunned=t+.52;
  if(m!==coach.draft){
    m.userData.health=(m.userData.health??4)-damage;
    if(m.userData.health<=0){
      m.userData.defeated=true;
      m.visible=false;
      const fallen=m.clone();fallen.visible=true;fallen.userData.allegiance=undefined;
      if(figures.loaded&&figures.live.get(m))crewFall(m,fallen);else
      m.parent.add(fallen);fallenCrew.push({m,fallen,at:t});
    }
  }
  foley.play("crackTimber", { at: o.body?.position, gain: .6 });
  if (o.trip?.air) {
    o.trip.crashing = true;
    o.trip.sink = 0;
    o.trip.group.children[1].visible = false;
  }
}
// Someone shot aboard a vessel drops onto its deck and rides along, or over the side.
function crewFall(m,fallen){
  const r=figures.live.get(m),host=m.parent,feet=m.getWorldPosition(new Vec()),q=m.getWorldQuaternion(new T.Quaternion()),s=m.getWorldScale(new Vec());
  fallen.position.copy(feet);fallen.scale.copy(s);const e=new T.Euler().setFromQuaternion(q,"YXZ");fallen.rotation.set(0,e.y,0,"YXZ");
  fallen.userData.fit=m.userData.fit;fallen.userData.style=m.userData.style;scene.add(fallen);
  const moving=host!==scene&&!host.userData.loose,seat=host?.worldToLocal(feet.clone());
  const wide=host?.userData.deckBox?[host.userData.deckBox[1]-.3,1.36]:airFleet.some(b=>b.g===host)?[1.05,.8]:host===brig?[3,8]:liners.some(c=>c.g===host)?[1.95,6.8]:[1.5,3],
    round=flotilla.some(s=>s.g===host),inside_=()=>round?hypot(spot.x,spot.z/2.65)<1.8:abs(spot.x)<wide[0]&&abs(spot.z)<wide[1];
  const spot=new Vec(),deck=moving?p=>{spot.copy(p);host.worldToLocal(spot);
    if(inside_()&&spot.y>seat.y-.5){spot.y=seat.y;return host.localToWorld(spot).y;}
    return ground(p.x,p.z);}:null,
    aboard=moving?p=>{spot.copy(p);host.worldToLocal(spot);return host.position.y>-1.6&&inside_()&&spot.y>seat.y-.5&&spot.y<seat.y+2.6;}:null,
    rail=p=>{spot.copy(p);host.worldToLocal(spot);return spot.y<seat.y+.55;};
  const D=ragdoll.start(fallen,m.userData.lastBlow,{rig:r,floor:deck,aboard,rail:moving?rail:null,host:moving?host:null,velocity:host.userData.loose?new Vec(host.userData.velocity[0]*.8,0,host.userData.velocity[1]*.8):undefined});
  if(D&&moving){D.ride=host.position.clone();}
  combat.disarm(r,m.userData.lastBlow?.dir);
}
const fallenCrew=[];
function crewAftermath(){
  for(let i=fallenCrew.length-1;i>=0;i--){
    const {m,fallen,at}=fallenCrew[i],age=t-at;
    m.visible=false;
    if(fallen.userData.limp){if(age>70){fallen.userData.gone=true;fallen.removeFromParent();fallenCrew.splice(i,1);}continue;}
    const f=smooth(min(1,age/.59));
    fallen.rotation.x=-f*1.52;fallen.position.y=m.position.y+.16*f;
    if(age>24||!m.parent){fallen.removeFromParent();fallenCrew.splice(i,1);}
  }
}
function recoverPassenger(m) {
  if (!m.userData.stunned) return;
  const left = max(0, m.userData.stunned - t);
  m.rotation.x = -0.76 * min(1, left * 3);
  if (!left) delete m.userData.stunned;
}
function visitorFall(trip, dt) {
  const g = trip.group;
  trip.sink += dt * 15;
  g.position.y -= trip.sink * dt;
  g.children[0].rotation.x = -1;
  g.rotation.z += dt * 1.4;
  if (g.position.y <= max(0, ground(g.position.x, g.position.z))) {
    strokeEffects.burst(
      g.position.x,
      g.position.y,
      g.position.z,
      0xd7e9ef,
      14,
      true,
    );
    g.visible = trip.ready = trip.crashing = false;
    trip.delay = t + 14;
    g.children[1].visible = true;
    g.rotation.z = g.children[0].rotation.x = 0;
  }
}
function sceneryImpact(o, amount) {
  if (o.gone) return;
  if (o.h) {
    o.cuts = (o.cuts || 0) + amount;
    foley.play("chop", { gain: .5 });
    if (o.cuts >= 3) fell(o);
  } else if (o.body) {
    o.startled = t + 2;
    o.phase += 0.6;
    if (uplandGame.includes(o.name)) {
      o.flee = t + 2;
      o.escape = Math.atan2(o.x - x, o.z - z);
    }
    foley.play("flesh", { gain: .4 });
  } else foley.play("wood", { gain: .4 });
}
function contactEvent(o, damage) {
  if (o.guest) {company.provoke(o.body);return guestImpact(o,damage);}
  if (o.h || !o.body) return sceneryImpact(o, 1);
  if (o.name === "Horse") {
    o.startled = t + 4;
    o.boltAt=t;o.escape=Math.atan2(o.x-x,o.z-z);o.detour=0;
    if (o === parked) {
      o.ox = o.x;
      o.oz = o.z;
    }
  }
  if (!targets.includes(o.name) && !uplandGame.includes(o.name)) {
    o.body.rotation.z = 0.38;
    o.flinch = t + 0.33;
  }
  wound(o, damage);
}

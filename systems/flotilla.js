// A coastal encounter is local to one active war. Reuse hulls between battles.
const flotilla = [];
const fleetModels = new Map();
function escort(id, large) {
  const key = id * 2 + Number(large);
  if (!fleetModels.has(key)) {
    const cloth = realms[id][2];
    const fine = typeof shipwright !== "undefined";
    ring(0, -0.8, 0, 1.15, 1.68, 1.78, oakHull, 16, 2.65);
    ring(0, 0.88, 0, 1.78, 0.29, 1.83, gunwale, 16, 2.65);
    ring(0, 1.17, 0, 1.83, 0.07, 0, giltEdge, 16, 2.65);
    box(0, 1.57, 2.66, 1.9, 0.68, 1.51, oakHull);
    box(0, 1.94, 2.66, 2.13, 0.09, 1.68, cloth);
    for (const s of [-1, 1])
      for (let i = -2; i <= 2; i++)
        box(s * 1.73, 0.86, i * 0.84, 0.28, 0.24, 0.31, 0x201e22);
    ring(0, 1, 0, 0.12, 7, 0.065, oakHull);
    tri([0, 8, 0], [0, 7.24, 0], [0, 7.4, 2.4], cloth);
    if (id === 3) {
      tri([-2, 2, 0], [2, 2, 0], [1.6, 7, 0], 0xffdea6);
      tri([-2, 2, 0], [1.6, 7, 0], [-2, 3, 0], cloth);
    } else {
      squareSail(0, 2.56, 2.11, 4.27);
      for (let j = 0; j < (id === 2 ? 6 : 1); j++)
        box(0, 6.6 - j * 0.68, -0.1, 4.11, 0.1, 0.18, cloth);
    }
    let g = rigCanvas(mesh(),"escort");
    if (fine) g = shipwright.warship(id, cloth, large);
    g.userData.escort = true;
    g.userData.allegiance = id;
    g.scale.setScalar(large ? 1.74 : 1.04);
    // Painted battery deck and paired animated broadsides.
    for(const side of [-1,1]){
      for(let j=-2;j<=2;j++){
        const d=j*.875,w=Math.sqrt(1-(d/4.7)**2)*1.76;
        box(side*w,.84,d,.14,.35,.82,cloth);
        box(side*w,1.16,d,.18,.07,.87,giltEdge);
        box(side*w,.81,d,.18,.04,.86,giltEdge);
        round(side*(w+.07),1.01,d,.16,.135,.17,0x231e21,10);
        round(side*(w+.26),1.01,d,.32,.086,.093,0x474346,10);
        round(side*(w+.55),1.01,d,.05,.101,.109,0x302a29,10);
      }
      const battery=mesh();battery.userData.battery=side;if(fine)craft.refinish(battery);g.add(battery);
      for(const d of [-3.6,-2.8,2.8,3.6]){
        const w=Math.sqrt(1-(d/4.7)**2)*1.68;
        box(side*w,1.19,d,.08,.37,.09,giltEdge);
      }
      ring(0,1.26,-3.86,.026,5.62,.023,oakHull,5,1,0,3.86);
      ring(side*1.38,1.24,2.11,.023,5.37,.024,oakHull,5,1,-side*1.38,-2.11);
      box(side*.86,1.21,2.62,.12,.87,1.71,oakHull);
      for(let j=0;j<3;j++)box(side*.943,1.6,2.09+j*.51,.047,.31,.32,0xffdb94);
      const extras=mesh();if(fine)extras.geometry.dispose();else g.add(extras);
    }
    if (large) {
      ring(0,1.24,-2.36,0.083,4.35,0.051,oakHull);
      tri([0,5.6,-2.36],[0,2.1,-2.36],[0,1.45,-5.24],cloth);
      if(fine){pos=[];colors=[];}
      const rails = [];
      for (const side of [-1,1]) {
        box(side*1.25,1.21,-0.43,0.09,0.29,4.2,cloth);
        rails.push(mesh());
        const guard = villager((id+1)%4);
        guard.position.set(side*0.91,1.23,-0.87);
        guard.rotation.set(0,-side*PI/2,0,"YXZ");
        guard.scale.multiplyScalar(.65);
        ring(0,1.66,0,.24,.085,.16,cloth,10);
        ring(0,1.63,0,.21,.03,.22,giltEdge,10);
        guard.add(mesh());
        box(0,0,0,.063,.87,.039,0xd3dadb);
        box(0,-.045,0,.29,.059,.069,giltEdge);
        const blade=mesh();blade.position.set(.35,.91,-.21);
        blade.userData.sabre=true;guard.add(blade);
        guard.material = restingCloth(id);
        guard.userData.allegiance = id;
        g.add(guard);
      }
      g.add(...rails);
    }
    if(!large){
      const sailor=villager(2);sailor.material=restingCloth(id);
      sailor.rotation.set(0,PI,0,"YXZ");sailor.position.set(.52,1.24,-.84);
      sailor.userData.allegiance=id;g.add(sailor);
    }
    fleetModels.set(key, g);
  }
  return fleetModels.get(key).clone();
}
const fleetShot = new T.Mesh(new T.IcosahedronGeometry(0.19,1),new T.MeshBasicMaterial({color:0xffae51}));
let nextBattle = 3;
function navalFrame(dt) {
  if (!dt) return;
  if (!flotilla.length) {
    if (t < nextBattle) return;
    nextBattle = t + 5;
    const region=province(x,z),local=borders.find(e=>e.a<4&&e.b<4&&e.mode==="war"&&(e.a===region||e.b===region));
    const wars=borders.filter(e=>e.a<4&&e.b<4).filter(e=>e.mode==="war");
    const edge=local|| (wars.length&&Math.random()<.54?wars[floor(Math.random()*wars.length)]:borders[region]);
    if(y>38||y< -2)return;
    // Search for a clear patch offshore, away from docks and river mouths.
    for (let i = 0; i < 72; i++) {
      const a = -PI/2 + i*2.4 + (i>12?Math.random()*.42:0),
        radius = 38 + 12*(i%5),
        u = x + radius*sin(a), v = z + radius*cos(a);
      if (ground(u,v)>-1) continue;
      let clear = true;
      for (const side of [-1,1]) {
        const px = u+side*11;
        for (const offset of [0,-17,17]) {
          const pz = v+offset;
          // Check full keel length, leaving the approaches to civilian boats clear.
          if (hypot(px-x,pz-z)<14 ||
              hypot(px-vessel.position.x,pz-vessel.position.z)<14 ||
              hypot(px-brig.position.x,pz-brig.position.z)<19 ||
              [-7,0,7].some(d=>hullBlocked(null,px,pz+d,0))) clear=false;
          for (const dz of [-8,-4,0,4,8])
            for (const dx of [-3,0,3])
              if (ground(px+dx,pz+dz)>-1.15) clear=false;
          if (!clear) break;
        }
        if (!clear) break;
      }
      if (!clear) continue;
      for (const id of [edge.a, edge.b]) {
        const count = states[id].wealth >= 45 ? 3 : 2;
        for (let j = 0; j < count; j++) {
          const g = escort(id, j === 0);
          g.position.set(
            u + (id === edge.a ? -11 : 11),
            0,
            v + [0, -17, 17][j],
          );
          g.rotation.y = id === edge.a ? 0 : PI;
          scene.add(g);
          flotilla.push({
            g,
            id,
            edge,
            hp: j === 0 ? 6 : 3,
            next: t + 1 + Math.random() * 5,
          });
        }
      }
      say(states[edge.a].name+(edge.mode==="war"?" vs ":" and ")+states[edge.b].name+" · Fleet "+Math.round(abs(u-x))+(u<x?" W":" E")+" "+Math.round(abs(v-z))+(v<z?" N":" S"));
      break;
    }
  }
  for (const s of flotilla) {
    const g = s.g,
      p = g.position;
    const war=s.edge.mode==="war";
    if(!war&&s.volley){s.volley=null;s.shot.visible=false;}
    for(const child of g.children){
      if(child.userData.battery){
        const kick=max(0,1-(t-(s.flash??-2))*3.4);
        child.position.x=child.userData.battery===s.side?-s.side*.21*kick:0;
      }
      if(child.userData.allegiance!==undefined){
        const blade=child.children.find(m=>m.userData.sabre);
        if(blade)blade.rotation.x=war?-.97+.61*sin(4*t+s.id):-.33;
      }
    }
    if (s.volley) {
      const f = min(1,1-(s.volley.due-t)/0.53);
      const q = s.volley.foe.g.position;
      s.shot.position.lerpVectors(s.origin,q,f);s.shot.position.y=s.origin.y+7*f*(1-f);
      s.shot.visible = f<1;
    }
    if (s.volley && t >= s.volley.due) {
      const { foe, hit } = s.volley;
      s.volley = null;
      const q = foe.g.position;
      if(hit && foe.hp>0 && --foe.hp===0)civic.news(states[foe.id].name+" lost a ship off "+states[province(q.x,q.z)].name+".");
      strokeEffects.burst(
        q.x + (hit ? 0 : 4),
        hit ? 1.6 : 0,
        q.z,
        hit ? 0xff7533 : 0xe1ffff,
        19,
        true,
      );
    }
    if (s.hp <= 0) {
      const wreck = disasters.hulls.get(g);
      if (!wreck) { const h = disasters.breach && { object: g, point: g.localToWorld(new Vec(1.5, 0.3, -1.4)), kind: "wood" }; if (h) { disasters.breach(h, { id: "cannon", heat: 1 }, new Vec(-1, 0, 0)); const w = disasters.hulls.get(g); if (w) { w.holes = 3; w.water = max(w.water, 0.75); } } }
      if (!disasters.hulls.has(g)) { p.y -= dt * 1.3; g.rotation.z += dt * 0.32; }
      else if (disasters.hulls.get(g).sunk > 26) p.y = -20;
      continue;
    }
    moveEscort(s,dt);
    if (t < s.next || s.edge.mode !== "war") continue;
    const foes = flotilla.filter((f) => f.edge===s.edge && f.id !== s.id && f.hp > 0 && f.g.position.distanceTo(p)<74);
    if (!foes.length) continue;
    const foe = foes[floor(Math.random() * foes.length)],
      q = foe.g.position;
    s.next = t + 4 + Math.random() * 5;
    s.side=Math.sign(g.worldToLocal(q.clone()).x)||1;s.flash=t;
    s.origin=g.localToWorld(new Vec(s.side*2.28,1.01,0));
    for(let i=-1;i<=1;i++){
      const m=g.localToWorld(new Vec(s.side*2.24,1.04,i*.89));
      strokeEffects.burst(m.x,m.y,m.z,0xffbb55,9);
      strokeEffects.burst(m.x,m.y+.21,m.z,0xc3bdb3,7,true);
    }
    soundscape?.event(
      96,
      31,
      0.13 * max(0, 1 - hypot(p.x - x, p.z - z) / 100),
      0.48,
    );
    if (!s.shot) { s.shot = fleetShot.clone(); scene.add(s.shot); }
    s.volley = { foe, hit: Math.random() < 0.66, due: t + 0.53 };
  }
  for (let i = flotilla.length - 1; i >= 0; i--) {
    const s = flotilla[i],
      p = s.g.position;
    if (p.y < -10 || hypot(p.x - x, p.z - z) > 130 ||
        (s.edge.mode !== "war" && hypot(p.x-x,p.z-z)>85)) {
      if (s.shot) scene.remove(s.shot);
      scene.remove(s.g);
      flotilla.splice(i, 1);
      nextBattle = t + 10+Math.random()*22;
    }
  }
}

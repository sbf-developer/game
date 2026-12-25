// How four-legged bodies move. Hooves and paws are planted on the ground and
// the joints above follow: walk, trot and gallop are footfall orders, not clips.
const gaits = (() => {
  // Rest joints as [y, z] read from the sculpted animals; +z is the nose.
  const deer = { P: [.98, .46], K: [.43, .455], F: [.13, .44], H: [1.06, -.50], S: [.66, -.41], C: [.42, -.61], G: [.13, -.48], neck: [1.16, .50], poll: [1.70, .73], tail: .80, legs: .95, fold: [[.05, .70], [.05, -.15]], roll: [-1.5, 1.0], hock: 1.08, graze: [1.66, .18, .25], flex: .03, lift: [.10, .24], base: [.74, .43], cannon: .8 };
  const cat = { P: [.70, .47], K: [.28, .42], F: [.085, .46], H: [.77, -.47], S: [.43, -.36], C: [.26, -.60], G: [.085, -.50], neck: [.80, .58], poll: [.98, .78], tail: .73, legs: .66, fold: [[.085, 1.02], [.07, -.20]], roll: [0, 0], hock: .96, graze: [.80, .12, .10], flex: .11, lift: [.075, .17], base: [.66, .46], cannon: 1.0 };
  const kinds = { Stag: deer, Wolf: { ...cat, P: [.68, .46], K: [.27, .46], F: [.085, .47], H: [.76, -.44], S: [.42, -.37], C: [.26, -.57], G: [.085, -.47], neck: [.84, .56], poll: [.98, .76], tail: .70, flex: .08 }, Tiger: cat, SnowTiger: cat, Bear: { ...cat, P: [.96, .50], K: [.38, .54], F: [.12, .55], H: [.95, -.54], S: [.54, -.44], C: [.33, -.72], G: [.12, -.60], neck: [1.12, .62], poll: [1.28, .92], tail: .95, legs: .9, fold: [[.11, 1.06], [.09, -.22]], hock: 1.0, graze: [.95, .10, .16], flex: .06, lift: [.09, .18], base: [.72, .42], cannon: .8 } };
  Object.assign(kinds, { Lion: { ...cat, tail: .70 }, Tapir: { ...cat, neck: [.82, .50], poll: [.95, .74], tail: .78, flex: .03, graze: [.72, .10, .10], lift: [.06, .14] }, Gazelle: { ...deer, cannon: .9 } });
  const v2 = a => `vec2(${a[1].toFixed(3)},${a[0].toFixed(3)})`;
  function glsl(name) { const k = kinds[name]; if (!k) return null; return `
    {float cyc=animalPose.x/6.28318,mv=clamp(animalPose.y,0.,1.),fold=animalPose.z,S_=animalGait.x,D_=animalGait.y,tr=animalGait.z,ga=animalGait.w,ph=animalPose.x,dead=animalHurt.w,live=1.-dead,limp=animalHurt.y,jolt=animalHurt.z;
    vec2 hip=${v2(k.H)},sh=${v2(k.P)};vec3 p0=transformed;vec2 q=p0.zy;
    // Trunk: carried by the legs, so it dips and pitches with the footfalls.
    float bob=mv*((1.-tr-ga)*.011*cos(2.*ph)+tr*.030*cos(2.*ph)+ga*.060*sin(ph+.5)),pit=mv*(ga*.12*sin(ph-.6)+(1.-ga)*.012*sin(2.*ph+.6)),sink=fold*${(k.legs * .79).toFixed(3)}+limp*mv*.045*max(0.,sin(ph+animalHurt.x*1.57));
    float dip=animalPose.w*${k.graze[2].toFixed(2)};
    float reachF=1.+mv*ga*${k.flex.toFixed(3)}*sin(ph+1.2);
    #define TRUNK(a) vec2((a).x*reachF,(a).y+bob+pit*(a).x-sink-dip*smoothstep(-.3,.6,(a).x)+jolt*.07*(1.-4.*(a).x*(a).x))
    bool fore=q.x>0.;float side=sign(p0.x);
    vec2 A0=fore?sh:hip,J1=fore?${v2(k.K)}:${v2(k.S)},J2=fore?${v2(k.F)}:${v2(k.C)},J3=fore?${v2(k.F)}:${v2(k.G)};
    float oW=fore?(side>0.?.25:.75):(side>0.?0.:.5),oT=fore?(side>0.?.5:0.):(side>0.?0.:.5),oG=fore?(side>0.?.44:.57):(side>0.?0.:.11);
    float f=fract(cyc+mix(mix(oW,oT,tr),oG,ga)),st=f/D_,sw=(f-D_)/(1.-D_),throw_=S_*D_;bool stance=f<D_;
    float e=clamp(sw,0.,1.);e=e*e*(3.-2.*e);float along=stance?throw_*(.5-st):throw_*(-.5+e),up=stance?0.:sin(3.14159*pow(clamp(sw,0.,1.),.85))*mix(${k.lift[0].toFixed(3)},${k.lift[1].toFixed(3)},max(tr*.45,ga));
    float which=fore?(side>0.?1.:2.):(side>0.?3.:4.);float sore=limp*step(abs(which-animalHurt.x),.4);along*=1.-.55*sore;up=mix(up,max(up,.03)+.06,sore*.8);
    vec2 T_=J3+vec2(along,up)*mv;T_.y+=sore*(1.-mv)*.05;vec2 F_=fore?${v2(k.fold[0])}:${v2(k.fold[1])};T_=mix(T_,F_,fold);T_+=dead*(fore?vec2(.16+.05*side,.10+.05*side):vec2(-.10+.07*side,.09-.04*side));
    vec2 A=TRUNK(A0);float curl_=stance?(.5-st)*.35:sin(3.14159*clamp(sw,0.,1.))*-${k.cannon.toFixed(2)};curl_*=mv;curl_+=fold*${k.hock.toFixed(2)};
    vec2 E=T_;if(!fore){float c=cos(curl_),s=sin(curl_);vec2 r=J2-J3;E=T_+vec2(c*r.x-s*r.y,s*r.x+c*r.y);}
    float la=distance(A0,J1),lb=distance(J1,J2);vec2 g=E-A;float L=clamp(length(g),abs(la-lb)+.02,la+lb-.004);vec2 n=normalize(g);if(length(g)>la+lb-.004)E=A+n*L;float h=(la*la-lb*lb+L*L)/(2.*L),b=sqrt(max(0.,la*la-h*h));
    vec2 M=A+n*h+vec2(-n.y,n.x)*b;
    #define TURN(v,a0,b0,a1,b1) (a1+mat2(R_.x,R_.y,-R_.y,R_.x)*((v)-a0))
    vec2 d0,d1,R_;d0=normalize(J1-A0);d1=normalize(M-A);R_=vec2(dot(d0,d1),d0.x*d1.y-d0.y*d1.x);vec2 a1=TURN(q,A0,J1,A,M);
    d0=normalize(J2-J1);d1=normalize(E-M);R_=vec2(dot(d0,d1),d0.x*d1.y-d0.y*d1.x);vec2 a2=TURN(q,J1,J2,M,E);vec2 legP=mix(a2,a1,smoothstep(J1.y-.075,J1.y+.075,q.y));vec2 last=E;
    if(!fore){float c=cos(curl_),s=sin(curl_);vec2 r=q-J3;vec2 a3=T_+(E-(T_+vec2(c*(J2-J3).x-s*(J2-J3).y,s*(J2-J3).x+c*(J2-J3).y)))+vec2(c*r.x-s*r.y,s*r.x+c*r.y);legP=mix(a3,legP,smoothstep(J2.y-.055,J2.y+.055,q.y));last=T_;}
    // The hoof trails in the swing and lands flat.
    float toe=mv*(stance?-.55*smoothstep(.72,1.,st):-1.15*sin(3.14159*pow(clamp(sw,0.,1.),.6))*(1.-smoothstep(.72,1.,sw)));toe+=fold*(fore?${(k.roll||[0,0])[0].toFixed(2)}:${(k.roll||[0,0])[1].toFixed(2)})-dead*.5;{float c=cos(toe),s=sin(toe);vec2 r=q-J3;vec2 foot=last+vec2(c*r.x-s*r.y,s*r.x+c*r.y);legP=mix(foot,legP,smoothstep(J3.y-.035,J3.y+.045,q.y));}
    float w=(1.-smoothstep(A0.y-.30,A0.y+.02,q.y))*(fore?smoothstep(.17,.31,q.x)*(1.-smoothstep(${(k.P[1] + .24).toFixed(2)},${(k.P[1] + .36).toFixed(2)},q.x)*step(${(k.K[0] + .1).toFixed(2)},q.y)):smoothstep(-.13,-.27,q.x)*(1.-smoothstep(${k.tail.toFixed(2)},${(k.tail + .07).toFixed(2)},-q.x)));
    vec2 trunk=TRUNK(q);
    // Shoulder blades and haunches roll under the skin as each limb loads.
    float load=stance?sin(3.14159*st):0.;float blade=smoothstep(.16,.0,abs(q.y-A0.y-.04))*smoothstep(.30,.06,abs(q.x-A0.x));trunk.y+=mv*blade*.030*(load-.4);trunk.x+=mv*blade*along*.10;transformed.x+=side*mv*blade*.014*load;
    transformed.zy=mix(trunk,legP,w);
    // Neck and head: balance the stride, reach down to feed, look about.
    vec2 N0=${v2(k.neck)},N1=${v2(k.poll)},nd=N1-N0;float nl=length(nd),along2=dot(q-N0,nd)/(nl*nl);
    float nw=smoothstep(${(k.neck[1] - .34).toFixed(2)},${(k.neck[1] - .02).toFixed(2)},q.x)*smoothstep(-.45,.0,along2);
    if(nw>0.){float seed=modelMatrix[3].x*.7+modelMatrix[3].z*.3;float slot=beat*.31+seed,hold_=floor(slot),fr=smoothstep(0.,.16,fract(slot));float r0=fract(sin(hold_*12.9)*43758.5)-.5,r1=fract(sin((hold_+1.)*12.9)*43758.5)-.5;float look=mix(r0,r1,fr)*1.5*(1.-mv*.8)*(1.-animalPose.w)*live;
      float down=animalPose.w*${k.graze[0].toFixed(2)}+fold*.10-mv*(1.-ga)*.055*sin(2.*ph+.9)+mv*ga*(.20-.13*sin(ph-.2))+mv*tr*.08+limp*(.16+.10*mv*sin(ph+animalHurt.x*1.57))-jolt*.45+dead*.55;float nib=animalPose.w*.05*sin(beat*5.2+seed)*step(.25,fract(beat*.19+seed));
      float hd=animalPose.w*${k.graze[1].toFixed(2)}-mv*(.10-.05*sin(2.*ph))+nib+dead*.2;
      // Bend the neck as a chain of vertebrae, so the throat folds instead of tearing.
      float s1=clamp(along2,-.45,1.),turnN=0.;vec2 C=TRUNK(N0)+(N0+nd*-.45-N0),u_=nd/nl;const int LINKS=6;float ds=(s1+.45)/float(LINKS);for(int i=0;i<LINKS;i++){float m=-.45+ds*(float(i)+.5),an=-down*smoothstep(-.45,.55,m);C+=vec2(cos(an)*u_.x-sin(an)*u_.y,sin(an)*u_.x+cos(an)*u_.y)*ds*nl;}
      float hw=smoothstep(.72,1.02,along2);turnN=-down*smoothstep(-.45,.55,s1)-hd*hw;vec2 r=q-(N0+nd*s1);float c=cos(turnN),s=sin(turnN);vec2 u=C+vec2(c*r.x-s*r.y,s*r.x+c*r.y);
      transformed.zy=mix(transformed.zy,u,nw);
      #ifndef SHADE
      {float a_=turnN*nw;vec2 m_=normal.zy;vNormal=normalize(normalMatrix*vec3(normal.x,sin(a_)*m_.x+cos(a_)*m_.y,cos(a_)*m_.x-sin(a_)*m_.y));}
      #endif
      float yaw_=look*nw*(.45+.55*hw);vec2 z_=vec2(transformed.x,transformed.z-N0.x);c=cos(yaw_);s=sin(yaw_);transformed.xz=vec2(c*z_.x+s*z_.y,-s*z_.x+c*z_.y+N0.x);}
    // Tail follows late; breath moves the ribs.
    float tl=smoothstep(${(k.tail - .02).toFixed(2)},${(k.tail + .55).toFixed(2)},-q.x);transformed.x+=live*tl*(.17*sin(beat*1.7-q.x*2.2)*(1.-.5*mv)+.10*mv*sin(ph-q.x*2.));transformed.y+=tl*(.26*ga*mv+.05*live*sin(beat*1.1-q.x));transformed.y=mix(transformed.y,max(transformed.y,.035),fold*(1.-dead));
    transformed.x*=1.+.016*live*sin(beat*(1.6+2.6*mv))*smoothstep(.34,.10,abs(q.x))*step(${(k.legs * .7).toFixed(2)},q.y);
    }`; }
  // Stride length, ground contact and footfall blend for a speed.
  function measure(name, v) { const k = kinds[name === "Snow tiger" ? "SnowTiger" : kinds[name] ? name : "Stag"], S = k.base[0] + k.base[1] * v, ga = smooth(max(0, min(1, (v - 2.9) / 1.5))), tr = smooth(max(0, min(1, (v - 1.0) / .7))) * (1 - ga); const duty = min(mix(mix(.64, .46, tr), .30, ga), k.legs * 1.02 / S); return { S, duty, tr, ga }; }
  // Where the shot went in decides what stops working.
  const top = { Lion: 7.2, Tapir: 5.8, Gazelle: 9.0, Stag: 7.6, "Alpine ibex": 6.2, "Dune oryx": 7.4, Wolf: 6.6, Tiger: 7.4, "Snow tiger": 7.2, Bear: 6.4 };
  function hit(o, blow, dmg) { const b = o.body; if (!b || o.down) return; b.updateWorldMatrix(true, false); const q = blow.point ? b.worldToLocal(blow.point.clone()) : new Vec(0, 1, 0), k = kinds[o.name] || kinds.Stag, legs = o.name === "Horse" ? 1.05 : k.legs * .86, fore = q.z > 0, left = q.x > 0; o.sore = fore ? left ? 1 : 2 : left ? 3 : 4; o.limp = min(1, (o.limp || 0) + (q.y < legs ? .9 : .22 + .1 * dmg)); o.jolt = t; o.bleeding = min(1, (o.bleeding || 0) + .35 + .15 * dmg); }
  function suffer(o, dt) { if (!o.limp && !o.bleeding) return; o.limp = max(0, o.limp - dt * .008); o.bleeding = max(0, (o.bleeding || 0) - dt * .02); if (o.bleeding > .05 && !o.down && prefs.blood && t > (o.drip || 0)) { const v = o.velocity || o.pace || 0; o.drip = t + max(.16, .9 - v * .11) / (.5 + o.bleeding); impacts.bleed(new Vec(o.x + (Math.random() - .5) * .3, o.y + .7, o.z + (Math.random() - .5) * .3), new Vec(0, 0, 0), -.45 + .4 * o.bleeding); } }
  const speed = o => (top[o.name] || 5.4) * (1 - .62 * (o.limp || 0));
  // A frightened run gathers pace, leans into its turns and looks for a way round.
  function flee(o, dt) { const v = o.velocity = mix(o.velocity || 0, speed(o), 1 - Math.exp(-dt * 2.6)), b = o.body.rotation, e = Math.atan2(sin(o.escape - b.y), cos(o.escape - b.y)), rate = 4.2 / (1 + v * .12); b.y += max(-rate * dt, min(rate * dt, e)); const free = a => { const u = o.x + sin(a) * max(.5, v * .14), w = o.z + cos(a) * max(.5, v * .14); return ground(u, w) > .30 && abs(ground(u, w) - o.y) < 1.1 && groundTravel.clear(o, u, w, groundTravel.profile(o.name)) && animalPass(o.name, u, w, o.x, o.z) && !obstructed(u, w, o.y + .5); }; if (!free(b.y)) { const a = [.5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, PI].find(a => free(b.y + a)); o.escape = b.y + (a ?? PI * .65); o.velocity = v * Math.exp(-dt * 9); if (a === undefined) return; b.y += max(-7 * dt, min(7 * dt, a)); if (!free(b.y)) return; } o.x += sin(b.y) * v * dt; o.z += cos(b.y) * v * dt; o.y = ground(o.x, o.z); }
  function drive(pose, name, v, dt, o) { if (o) { suffer(o, dt); const u = (t - (o.jolt ?? -9)) / .5; (pose.hurt ??= new T.Vector4(0, 0, 0, 0)).set(o.sore || 1, o.limp || 0, u < 1 ? sin(PI * Math.sqrt(u)) * (1 - u) * 1.3 : 0, 0); } const m = measure(name, v), g = pose.gait ??= new T.Vector4(1, .6, 0, 0), e = 1 - Math.exp(-dt * 6); g.set(mix(g.x, m.S, e), mix(g.y, m.duty, e), mix(g.z, m.tr, e), mix(g.w, m.ga, e)); pose.x += dt * v * tau / g.x; pose.y = mix(pose.y, min(1, v * 2.4), 1 - Math.exp(-dt * 9)); }
  // ---- Horses are built from parts, so the same footfalls drive real joints ----
  const horseStride = v => 1.55 + .36 * min(14.5, v), HOOF = [-.615, .069];
  function horse(m, phase, pace, o = {}) { const v = abs(pace), mv = smooth(min(1, v * 1.4)), S = horseStride(v), ga = smooth(max(0, min(1, (v - 5.2) / 2.6))), tr = smooth(max(0, min(1, (v - 1.9) / 1.1))) * (1 - ga), D = min(mix(mix(.63, .46, tr), .27, ga), 1.16 / S), cyc = phase / tau; const bob = mv * ((1 - tr - ga) * .012 * cos(2 * phase) + tr * .042 * cos(2 * phase) + ga * .075 * sin(phase + .5)), pitch = mv * (ga * .055 * sin(phase - .6) + (1 - ga) * .008 * sin(2 * phase)); for (let i = 0; i < 4; i++) { const leg = m.children[2 + i], shin = leg.children[0], front = i % 2, left = leg.position.x > 0; const walk = front ? (left ? .25 : .75) : (left ? 0 : .5), trot = front ? (left ? .5 : 0) : (left ? 0 : .5), gal = front ? (left ? .43 : .57) : (left ? 0 : .12), f = ((cyc + mix(mix(walk, trot, tr), gal, ga)) % 1 + 1) % 1, stance = f < D, s = stance ? f / D : (f - D) / (1 - D), throw_ = S * D; let along = stance ? throw_ * (.5 - s) : throw_ * (-.5 + smooth(s)), up = stance ? 0 : sin(PI * s ** .85) * mix(mix(.10, .17, tr), .34, ga); const sore_ = o.sore === (front ? left ? 1 : 2 : left ? 3 : 4) ? o.limp || 0 : 0; along *= mv * (1 - .5 * sore_); up = up * mv + sore_ * (.05 + .05 * mv);
      if (o.tuck) { along = mix(along, front ? .34 : -.46, o.tuck); up = mix(up, front ? .62 : .42, o.tuck); }
      // Hip to knee to hoof in the plane of the stride.
      const y0 = leg.position.y + bob + pitch * leg.position.z * (1), py = shin.position.y, pz = shin.position.z, la = hypot(py, pz), lb = hypot(HOOF[0], HOOF[1]), rest = [py + HOOF[0], pz + HOOF[1]], ty = rest[0] + up - (bob + pitch * leg.position.z), tz = rest[1] + along, L = max(abs(la - lb) + .03, min(la + lb - .002, hypot(ty, tz))), base = Math.atan2(tz, -ty), A = Math.acos(max(-1, min(1, (la * la + L * L - lb * lb) / (2 * la * L)))), K = Math.acos(max(-1, min(1, (la * la + lb * lb - L * L) / (2 * la * lb)))); const upper = base + A, restU = Math.atan2(pz, -py), restK = Math.atan2(HOOF[1], -HOOF[0]); leg.rotation.x = -(upper - restU); const shinA = upper - (PI - K); shin.rotation.x = -(shinA - restK) - leg.rotation.x; leg.rotation.z = (o.lean || 0) * .4; }
    m.children[0].position.y = bob + (o.seat || 0); m.children[0].rotation.x = -pitch; m.children[1].rotation.z = .16 * sin(t * 2.3) * (1 - .4 * mv) + .10 * mv * sin(phase - .8); m.children[1].rotation.x = -.42 * ga - .10 * tr + .05 * sin(t * 1.4); m.children[1].position.y = 1.578 + bob; return { bob, pitch, ga, tr, S, mv }; }
  return { kinds, glsl, measure, drive, horse, horseStride, hit, flee, suffer, speed };
})();

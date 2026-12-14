() => {
  function check(ok, msg) {
    if (!ok) throw Error(msg);
  }
  const town = chunks.get("0,-1");
  const noble = town.actors.find((a) => a.role === "Princess");
  const guard = town.actors.find((a) => a.role === "Knight");
  for (const o of [noble, guard]) {
    x = o.x;
    z = o.z;
    y = o.y;
    o.body.visible = true;
    for (let j = 0; j < 4; j++) {
      t += 13;
      talk(o);
    }
    const r = ties.get(o.id);
    check(r.trust === 4, "trust");
    bondAction(r, o === noble ? "court" : "pledge");
    check(r.partner || r.pledge, "in-person bond");
  }
  toggleJournal();
  check(!book.hidden && freeCursor, "journal cursor");
  book.querySelector(".ties button").click();
  check(followed?.id === noble.id && book.hidden, "selection");
  chart();
  miniMap();
  chunks.delete("0,-1");
  check(!locateFriend(followed) && Number.isFinite(followed.x), "last known");
  chunks.set("0,-1", town);
  check(locateFriend(followed) === noble, "return");
  const old = dynasties[0].ruler;
  day++;
  succession(() => 0);
  check(old !== dynasties[0].ruler, "succession");
  const dory = visitors.find((n) => n.row);
  check(dory.oars.length === 2, "dory");
  dory.ready = true;
  tideFrame(0.1);
  check(
    abs(
      dory.group.position.y -
        waterLevel(dory.group.position.x, dory.group.position.z),
    ) < 0.001,
    "flotation",
  );
  check(ground(448, -192) < ground(460, -192), "caldera");
  check(ground(377, -328) < 0, "satellite lake");
  yaw = 0;
  neighbourhood = [...chunks.values()];
  for (let u = -24; u < 20 && !campsite; u++)
    for (let v = 1; v < 28 && !campsite; v++) {
      x = u;
      z = v;
      y = ground(x, z);
      pitchCamp();
    }
  check(campsite, "pitch tent");
  x = campsite.x;
  z = campsite.z;
  campFrame();
  check(
    shelter === campsite && tentWall(x + 1.85, z) && !tentWall(x, z + 1.85),
    "canvas and opening",
  );
  onkeydown({ code: "KeyY" });
  check(hours === 19, "dusk");
  onkeydown({ code: "KeyT" });
  check(hours === 7, "dawn");
  onkeydown({ code: "KeyU" });
  check(!campsite, "pack");
  return "PASS bonds";
};

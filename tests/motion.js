() => {
  const check = (c, msg) => {
    if (!c) throw Error(msg);
  };
  tool = 5;
  action();
  animateItems(0.32);
  check(gesture.pending && !bolts.length, "draw");
  tool = 4;
  animateItems(0.22);
  check(!swing && !bolts.length, "cancel on switch");
  owned[6] = true;
  tool = 6;
  for (let i = 0; i < 5; i++) {
    action();
    action();
    check(charges[6] === 4 - i, "single cost");
    animateItems(0.95);
  }
  check(gesture.loading, "auto refill");
  animateItems(0.52);
  tool = 5;
  animateItems(0.1);
  check(!gesture.loading && charges[6] === 0, "interrupt refill");
  tool = 6;
  refill();
  animateItems(2.6);
  check(charges[6] === 5 && !gesture.loading, "refill");
  x = -45;
  z = -24;
  y = -1.05;
  swim = true;
  pitch = -1.2;
  keys = { KeyW: true };
  for (let i = 0; i < 19; i++) {
    move(0.04, []);
    cameraView([], 0.04);
  }
  check(waterSpeed < 0 && strokeMix > 0.7 && y < -1.65, "dive");
  const initialDepth = Math.abs(y);
  keys = {};
  move(0.04, []);
  check(-y > initialDepth + 0.05 && waterSpeed < 0, "carry through water");
  freeDrop(15, -38);
  y = 110;
  keys = { Space: true };
  for (let i = 0; i < 15; i++) flyStep(0.05, []);
  check(vy < 0 && vy > -15, "stable air brake");
  return "PASS motion";
};

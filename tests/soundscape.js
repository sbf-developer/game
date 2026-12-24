async () => {
  await foley.load(soundscape.ctx);
  for (const [name, clips] of Object.entries(recordings)) if (name[0] === "~" ? !foley.beds.get(name.slice(1)) : foley.takes.get(name)?.filter(Boolean).length !== clips.length) throw Error("recording did not decode: " + name);
  const meter = soundscape.ctx.createAnalyser();
  soundscape.out.connect(meter);
  const samples = new Float32Array(meter.fftSize);
  async function peak() {
    await new Promise((resolve) => setTimeout(resolve, 670));
    meter.getFloatTimeDomainData(samples);
    return Math.max(...samples.map(Math.abs));
  }
  const loud = await peak();
  soundControl.click();
  soundControl.click();
  const silent = await peak();
  soundControl.click();
  const restored = await peak();
  soundscape.out.disconnect(meter);
  if (!(loud > 0.0005 && silent < 0.0001 && restored > 0.0005))
    throw Error([loud, silent, restored]);
  return { loud, silent, restored };
};

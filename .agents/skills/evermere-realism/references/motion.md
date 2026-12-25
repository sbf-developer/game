# How things move

## Weight

Movement starts with the weight shifting and ends with it settling. Give every action an anticipation, a contact on an exact frame, and a recovery. Damage, sound, dust and camera answer that contact frame, never the key press. Light things start fast, heavy ones start slowly and overrun.

## People

- Feet do not slide. Match the pace of the clip to the ground speed and plant the foot with inverse kinematics on slopes and stairs.
- The eyes lead, then the head, then the chest, then the feet. Nobody turns on the spot like a turntable.
- Breathing, weight shifts and small glances never stop, and no two people do them in step.
- Hands touch what they hold: palm on the grip, thumb around it, finger beside the trigger until firing. Bake poses with `tools/grips`, then look at them from four sides.
- Cloth lags behind the body, and never goes through the legs.

## Crowds

- Everyone has a body: a radius nobody else may enter, including the player. Steer early and gently, give way to the side, stop if blocked. Teleporting apart looks worse than overlapping.
- Update people near the player every frame, further ones less often, and always interpolate the drawn position. Skipped updates drawn raw look like lag.
- Give each person a reason: a place to be, a job, a need, someone they like, a time to go home. One reason well shown beats ten hidden numbers.
- Change of state needs a place. People undress behind a closed door, swim in swimwear, work in working clothes, and put things down before picking others up.

## Animals

Use the right gait for the speed: walk, trot, gallop, with the right footfall order. Prey looks up, freezes, then runs with the group; predators stalk, rush and give up. An injured animal limps on the injured leg.

## Camera

Recoil, landing and blasts are springs that settle within half a second. Never take the aim away from the player. Move with acceleration, and let every shake be turned down in the settings.

## Physics

One system owns each moving thing at a time. Hand over its speed when ownership changes. Use fixed steps, and sweep fast things along their path. Friction, drag and bounce come from the material table. Let things come to rest and sleep: endless trembling is the commonest sign of a fake.

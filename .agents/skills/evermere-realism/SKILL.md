---
name: evermere-realism
description: Design, implement, review and verify Evermere game features, fixes, assets and tests. Apply to changes affecting the fantasy world's physics, visuals, sound, controls, interactions, characters, ecology and simulation in this Three.js repository.
---

# Evermere realism

Aim for a world the player can reason about. Respect its established magic, technology, cultures and scale. Give a fantasy exception a recognizable cue, limits, and a consistent result for everyone subject to it. Preserve deliberate gameplay assists. Research unfamiliar mechanics or anatomy before choosing behavior; [research.md](references/research.md) shows how to write the brief and where to look. For craft, open the page that fits: [looks](references/looks.md), [motion](references/motion.md), [sound](references/sound.md), [interface](references/interface.md). Distinguish observed facts, artistic choices and approximations.

## Before editing

1. Read the relevant README controls, current implementation and tests. Trace a similar feature from input or AI through simulation, collision, presentation and cleanup. Find the owner of each state and identify the user-visible defect or missing experience.
2. Walk through an ordinary use, an interruption, a misuse and the aftermath. Consider each affected part separately. For each consequential interaction capture **actor and intent → contact or stimulus → material or living response → movement and sensory feedback → lasting state or recovery → observable check**. Keep this brief for small fixes. Use [the interaction examples](references/interactions.md) for the applicable systems.
3. Consider physical contact, motion, materials and chemistry, light, sound, AI, environmental consequences, camera, lifecycle and cost on every change. Choose which matter here. A menu change may only need to preserve pause state, input, audio and equipped gear. Avoid unrelated rewrites. When a missing dependency matters to the request, implement it or explicitly identify the limitation.

## Build one consistent result

- Keep Evermere's offline classic-script loading order in `index.html`. Shared globals can collide. Check for duplicate function names even where syntax passes. Reuse existing ownership and local assets. Record provenance, license and modifications for new assets. Avoid remote runtime dependencies.
- Define scale, reference frame, shape and support points. Map the visible surface to walking, landing, grabbing, projectiles, sight and AI traversal as relevant. Distinguish solid, flexible, penetrable, fragile, permeable and decorative parts. Test an opening next to the solid part. Rendering visibility, alpha and draw distance alone do not decide collision.
- Identify who integrates motion. Evermere combines custom movement, moving local frames and nearby Rapier bodies. Avoid applying gravity, damage, platform motion or drag twice. Use elapsed simulation seconds, bounded fixed steps where needed, continuous tests for fast contacts and one-time events at actual contact or release. Preserve momentum across ownership changes. See [physics and integration](references/verification.md#integration).
- Make pose, material response, sound, AI perception, particles, decals, UI and world records agree with that event. Separate gameplay evidence from cosmetics. A missed shot can make noise, a muted sound can still alert an NPC, and hidden smoke cannot extinguish a fire. Keep gameplay outcomes consistent across graphics settings.
- Give actors a reason to act, a feasible route, acceleration and stopping distance, an interruption policy and a next activity. Keep people and animals identifiable across transitions. Check passengers, mounts and crew as well as the player. Preserve player control of V, aiming, equipment, interaction hints and existing keys unless the request changes them.
- Budget nearby detail and distant simplifications. Bound debris, audio voices, particles and collision queries. Release or reuse resources on removal. Test leaving and returning to a streamed area. Explain intentionally temporary state. Only claim quality or performance improvements supported by inspection or measurement.

## Prevent invalid placement and movement

When terrain, routes, construction or actor dimensions change, check the affected routes and spawns in the same change. Reuse the body profiles and checks in systems/groundTravel.js for outdoor ground movement. Validate footprint, support, headroom and the path between endpoints before committing movement. Check every linked part of a vehicle and its turning clearance. Preserve distinct movement rules for interiors, flight, water and moving decks.

Test obstruction, removal, resumption and escape from existing overlap. Avoid coordinate-specific exemptions. For new patrols and transport routes, add a full-cycle check that asserts forward progress as well as clearance. Run the clearance suite alongside relevant movement tests.

## Verify before finishing

Follow [the verification guide](references/verification.md). For changed behavior, reproduce the risk, add or extend a focused regression where feasible, run it and neighboring tests, and exercise the real game path. Check a negative case as well as success. Inspect motion over time for animation, listen for audio changes, and compare camera views and relevant lighting for visual changes. A logic test alone cannot establish believable presentation.

If a check fails, investigate, fix and rerun. Do not weaken assertions to hide a failure. Update an obsolete expectation when the requested behavior intentionally changes and retain its underlying coverage. Report what changed, where and how to try it, evidence from checks, and any unverified paths or approximations. A review should report findings and proposed checks without silently implementing changes.

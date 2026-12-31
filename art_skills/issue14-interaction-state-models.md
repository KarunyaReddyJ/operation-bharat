# Issue #14 — Interaction Graph and State Models (Step 4)

Status: target behavior model for supported local player + bots. Multiplayer is **TBD / out of scope by proposed default** until owner confirms. Existing behavior must be recorded separately from these intended transitions. Unspecified mechanics remain TBD.

## Interaction graph coverage

| Pair / system | Valid interaction | Required conditions | Observable result | Invalid / negative cases |
|---|---|---|---|---|
| Character ↔ terrain | walk, run, jump, land, crouch/prone, slope traverse | ground sample, slope/walkability and state permit | stable grounded position, correct pose and velocity | fall through mesh, hover/sink, climb blocked cliff, NaN state |
| Character ↔ water | enter, wade/swim, exit bank | water region/depth and game mode support it | explicit water state, correct surface lift, valid bank exit | walk on invisible wall, trapped in water, float/sink, undefined health effects |
| Character ↔ building | approach, use declared door, enter/interior, exit, stairs/roof if supported | family declares functional access and proximity/route valid | door animation/collider and player access agree | use decorative door, teleport through wall, inaccessible promised entrance |
| Character ↔ vegetation | pass through decorative foliage; interact with solid cover only if declared | object collision/cover tag | visibility, collision and concealment follow contract | invisible blocker, foliage unfairly occludes camera/enemy, visible cover does not block as promised |
| Character ↔ rock/prop | collide, use cover, climb or interact only when declared | prop has role and valid route | grounding, cover and collision align | pass through solid rock, climb non-climbable prop, float or snag |
| Character ↔ weapon/pickup | approach, pickup, equip, switch, fire, reload, drop TBD | ownership/range/LOS, weapon state | inventory, model, ammo, HUD and animation update coherently | pickup through wall/out of range, duplicate, switch during invalid state, ammo mismatch |
| Character ↔ vehicle | approach, enter, drive, exit | vehicle unoccupied, interaction range, safe exit point | controls/camera/actor ownership transfer; safe exit restores state | double occupancy, hidden player still walking, exit in solid/water, stale prompt |
| Vehicle ↔ terrain | drive, slope, surface transition, brake | region and drive rules | wheel/body grounding, acceleration and collision coherent | tunnel through ground, float, sudden speed/yaw spikes |
| Vehicle ↔ obstacle/building | collide, stop/deflect, recover | collider and vehicle footprint | no overlap; speed response defined | drive through visible wall, invisible collision, trapped vehicle |
| Vehicle ↔ vehicle | park, approach, collide/avoid, pass | both vehicles exist and footprints known | spacing/collision or avoidance policy consistent | overlap, pass through each other, blocked vehicle state corrupts other |
| Weapon ↔ character | attach to socket, aim, recoil, reload, switch | valid ownership and actor state | muzzle/hand orientation and weapon animation stay aligned | floating weapon, hand mismatch, fire during reload/death/vehicle |
| Weapon ↔ target/world | ray/projectile, hit, damage, impact/explosion | valid ammo/cooldown, LOS, target eligible | damage and hit feedback correspond to collision/obstruction | shoot through wall, damage friendly if forbidden, projectile persists or misses impact |
| HUD ↔ gameplay | show prompts and status, accept controls | state and viewport valid | values reflect authoritative game state | stale prompt, false ammo/health, button visible but inactive |
| Match ↔ actors | launch, spawn/drop, play, death, end/relaunch | match lifecycle permits transition | actors and controls enter a valid state | duplicate spawn, launch stuck, dead actor active, ended match still simulates |

## Locomotion and stance state model

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Walk: move input
  Walk --> Idle: input released
  Walk --> Sprint: sprint + forward
  Sprint --> Walk: sprint released
  Idle --> Jump: jump request
  Walk --> Jump: jump request
  Sprint --> Jump: jump request
  Jump --> Fall: upward velocity <= 0
  Fall --> Land: grounded
  Land --> Idle: no move input
  Land --> Walk: move input
  Idle --> Crouch: crouch request
  Walk --> Crouch: crouch request
  Crouch --> Idle: stand request
  Crouch --> Prone: prone request
  Prone --> Crouch: raise request
  Idle --> Swim: enter supported water
  Walk --> Swim: enter supported water
  Swim --> Idle: exit water and grounded
  Idle --> Jetpack: thrust and fuel available
  Jetpack --> Fall: thrust released or fuel depleted
  Fall --> Land: grounded
  Idle --> Vehicle: enter valid vehicle
  Walk --> Vehicle: enter valid vehicle
  Vehicle --> Idle: safe exit
  AnyAlive --> Dead: health <= 0
  Dead --> Spawn: respawn/match reset allowed
  Spawn --> Idle: safe spawn complete
```

**Forbidden / TBD:** sprint while prone/crouched, jump while seated, water/jetpack combinations, prone in vehicle, bot pose parity, swim damage, death while in vehicle and multiplayer synchronization are not assumed. Owner decisions required.

## Weapon state model

```mermaid
stateDiagram-v2
  [*] --> Unowned
  Unowned --> PickupAvailable: world item spawned
  PickupAvailable --> Equipped: valid range + interact
  Equipped --> Aiming: aim input
  Aiming --> Equipped: aim released
  Equipped --> Firing: fire + ammo + cooldown ready
  Aiming --> Firing: fire + ammo + cooldown ready
  Firing --> Equipped: trigger released / cadence elapsed
  Firing --> Reloading: empty or reload request
  Equipped --> Reloading: reload request + reserve/mag rules permit
  Reloading --> Equipped: reload timer completed
  Equipped --> Switching: valid owned slot requested
  Switching --> Equipped: weapon model/state synchronized
  Equipped --> Unowned: drop/lose weapon (TBD)
  AnyWeaponState --> Dead: actor dies
```

Forbidden: fire during reload; reload with full magazine; switch to unowned weapon; pickup double-consumption; HUD ammo differs from actor ammo; weapon mesh remains visible in vehicle if contract says hidden. Cancel/interruption behavior for vehicle entry, death, match end and switching during reload is TBD until owner confirms desired rules.

## Vehicle occupancy model

```mermaid
stateDiagram-v2
  [*] --> Parked
  Parked --> Entering: valid interaction + free seat
  Entering --> OccupiedIdle: actor and vehicle ownership set
  OccupiedIdle --> DrivingForward: throttle W
  OccupiedIdle --> Reversing: throttle S
  DrivingForward --> Turning: A or D input
  Reversing --> TurningReverse: A or D input
  Turning --> DrivingForward: steer released + W
  TurningReverse --> Reversing: steer released + S
  DrivingForward --> Coasting: throttle released
  Reversing --> Coasting: throttle released
  Coasting --> OccupiedIdle: speed near zero
  DrivingForward --> CollisionResponse: obstacle hit
  Reversing --> CollisionResponse: obstacle hit
  Turning --> CollisionResponse: obstacle hit
  CollisionResponse --> Coasting: velocity resolved
  OccupiedIdle --> Exiting: exit requested + safe location
  DrivingForward --> Exiting: exit requested + safe location
  Reversing --> Exiting: exit requested + safe location
  Exiting --> Parked: actor control restored
```

Forbidden: two occupants in one single-seat vehicle; unoccupied vehicle lacks collision when parked; occupied vehicle still offers enter prompt; exit inside collider/water/steep terrain; controls leak to on-foot actor; D/A sign reverses between keyboard and touch. Arcade handling is proposed default, not owner-approved.

## Door and building access model

Door states: `Closed → Opening → Open → Closing → Closed`.
- Interaction requires declared functional door and range.
- Door mesh, collision, prompt and interior-mode state must be synchronized.
- Decorative door has no interaction prompt.
- Doorway path must remain traversable in open state and blocked in closed state according to contract.
- Repeated interaction during animation: queue, ignore or reverse is TBD; choose and test one.
- Door open/close does not silently change unrelated doors or loot.

Building access states (per family): `ExteriorOnly`, `DoorAccessible`, `InteriorAccessible`, `Stair/RoofAccessible`. Current status must be catalogued family by family; do not infer interior access from an opening mesh.

## Match lifecycle model

```mermaid
stateDiagram-v2
  [*] --> Menu
  Menu --> Loading: deploy/mode/map valid
  Loading --> SpawnSetup: world and actors ready
  Loading --> Menu: launch failure + error reported
  SpawnSetup --> DropPhase: battle royale aircraft/drop enabled
  SpawnSetup --> Playing: arena/clash spawn ready
  DropPhase --> Playing: player dropped and grounded/active
  Playing --> ActorDeath: health <= 0
  ActorDeath --> Playing: respawn permitted
  Playing --> MatchEnd: victory / objective / time condition
  MatchEnd --> Menu: return to menu
  Menu --> Loading: relaunch
```

Invalid: match running with missing player/world; menu and HUD both active; controls remain enabled during loading; spawn in solid/water/out-of-bounds; death resets into an invalid vehicle/weapon state; end condition never transitions; relaunch duplicates actors, meshes or listeners.

## Interrupted actions and edge cases to test

| Scenario | Required contract / decision | Expected invariant |
|---|---|---|
| Reload then enter vehicle | cancel or continue reload: TBD | ammo/reload timer not duplicated; vehicle entry completes validly |
| Fire then switch weapon | cancel trigger and reset cadence: proposed default | new weapon has correct ammo/model; no firing through stale weapon |
| Die while driving | detach actor, park/disable vehicle, respawn policy TBD | no invisible occupied car or stuck controls |
| Exit vehicle beside wall | choose alternate safe side or refuse exit: TBD | player never spawned inside solid |
| Vehicle blocked by second vehicle | collision response/avoidance TBD | neither vehicle teleports/overlaps; speeds finite |
| Jump onto slope/rock | walkability/climbability tags TBD | ground sample and collision stable |
| Enter water with weapon/reload | water-state interaction TBD | no NaN/invalid pose; weapon/HUD state remains valid |
| Door interact during opening | queue/reverse/ignore TBD | door state, mesh and collider remain synchronized |
| Pickup while already owned/full | ammo refill/drop/ignore policy TBD | item state and inventory update exactly once |
| Match launch fails while loading assets | report failure and restore menu | no permanently stuck loading overlay |
| Mobile rotate during match | preserve or reflow controls: existing behavior to audit | no hidden controls, camera aspect and touch coordinates valid |
| Bot hits obstacle or enters water | bot behavior parity TBD | bot state remains finite and recoverable |

## Owner decisions
- Multiplayer: proposed default **not in scope** for this Issue #14 pass; confirm.
- Vehicle handling: proposed arcade; confirm.
- Water swim/damage/vehicle crossing rules: TBD.
- Death while driving and respawn vehicle policy: TBD.
- Door interruption behavior: TBD.
- Weapon reload interruption on vehicle entry/death/switch: TBD.
- Bot support for stance, vehicle, water and jetpack: TBD.

Part of Issue #14. This is the target interaction/state contract, not proof current gameplay implements it.

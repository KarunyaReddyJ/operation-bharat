# Interface Design Skill

## Mission

Make the lobby, HUD, and touch controls feel like a specific game with several places to go, and make them show the real human operator and the real weapon. The current menu is one dark card shared by every city. The in-match HUD never shows who the player is controlling. If that preview is the capsule creature, the UI is wrong even when the layout is tidy.

Read [`../REALISM_STANDARD.md`](../REALISM_STANDARD.md), the character skill, and the weapon-skin skill before changing what the player sees. This skill owns presentation. It does not invent a second character or a second gun.

## Lobby

The menu lives in [`index.html`](../../index.html), [`src/style.css`](../../src/style.css), and the menu wiring in [`src/main.js`](../../src/main.js). Keep it usable with a keyboard and with the existing landscape phone layout. Rebuild the structure so these are separate surfaces, not one stacked form:

- **Deploy.** Mode choice stays visible: Battle Royale, Clash Squad, and City Arena, each with a short purpose and a selected state stronger than a thin orange border.
- **Map.** Hyderabad, Mumbai, Bengaluru, and Delhi each get their own accent, a landmark image or a live 3D preview, and the callouts that exist in [`src/worldPlan.js`](../../src/worldPlan.js). Choosing Mumbai must not leave a Hyderabad grass card on screen. The map control is a chooser with identity, not only a `<select>` of four labels.
- **Operator.** Show the same human [`src/actors.js`](../../src/actors.js) will spawn, in the selected team cloth, with the selected weapon in the hands. Do not preview the capsule group, a sphere head, or a tinted mannequin. If the GLB is missing, show a labeled empty state, not the creature.
- **Loadout.** Show the weapon mesh and the active skin from the weapon skill (Indian service, arid, urban night, ceremonial). The name on the button must match the mesh.
- **Settings.** Camera, difficulty, graphics, and atmosphere stay behind a secondary surface. They must not crowd the deploy choice.

Use the existing saffron, teal, and charcoal tokens. Add a city accent on top of that family when a map is selected. Typography may stay Chakra Petch for UI labels. Do not copy another battle-royale product's icons, layout chrome, or marketing art. Variety comes from this game's four cities and from giving mode, map, operator, and loadout their own space.

The primary action remains deploy. Controls copy for desktop and mobile stays available, in short form, not as a wall of text above the button.

## Match HUD

The HUD in `#hud` must stay readable over bright terrain and over night settings.

- Minimap, alive count or score, timer, health, jet, weapon, and ammo stay in the same corners and keep their current jobs.
- Weapon name, ammo, and the slot icons must match the equipped mesh and skin. A box-gun icon on a finished rifle is a miss.
- Team color on the bars and pips matches the operator's cloth, not a recolor of the whole screen.
- Prompts (loot, door, vehicle, drop) sit in one place and name the thing in front of the player.
- Kill feed, banner, and scope overlay stay secondary to the center of the screen.
- A small operator mark is allowed only if it uses the real silhouette. Do not draw the capsule creature as the player portrait.

Touch controls in `#touch-controls` stay on the same visual family as the HUD: fire, jet, aim, reload, jump, crouch, prone, sprint, and interact. Hit targets stay large enough for a thumb. Desktop sprint and weapon slots stay aligned with those actions.

## Motion and states

Selection, deploy, and skin changes can move a short distance or cross-fade. Do not animate layout in a way that shifts the deploy button while the player is aiming at it. Empty, loading, and error states are visible: missing map preview, missing operator GLB, and missing weapon skin each say what is missing. Hidden capsule geometry is not a loading animation.

Respect `prefers-reduced-motion` for large transitions. Keep contrast high enough to read saffron-on-charcoal and white-on-panel in daylight glare. Safe areas and the portrait-to-landscape phone rule stay intact.

## Implementation boundaries

- Own [`index.html`](../../index.html), [`src/style.css`](../../src/style.css), and the menu, HUD, and preview wiring in [`src/main.js`](../../src/main.js).
- Consume the operator from the character skill and the weapon plus skin from the weapon skill. Do not fork a prettier fake mesh for the menu.
- Do not retune terrain, damage, or bot logic while restyling. If a preview needs a new export from `actors.js` or `weapons.js`, ask for that export and keep gameplay behavior unchanged.
- Preserve the mode values `battle-royale`, `clash-squad`, and `arena`, and the map values `hyderabad`, `mumbai`, `bengaluru`, and `delhi`.

## Acceptance evidence

Show the lobby on a desktop width and on a phone landscape width, with two different cities selected and two different weapon skins. Show the match HUD with the same operator and weapon visible in the world. Confirm the preview is not the capsule creature. Run `npm run build`. A build does not prove the screens are distinct or that the portrait matches the pawn.

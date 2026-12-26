# NOIR CITY — v3 (Real GLB Edition)

A rain-soaked first-person noir city built with Three.js r147 — **v3 replaces every blocky procedural car, boxy train, cone umbrella-figure and plain cube boulevard facade with real artist-sculpted CC BY 4.0 `.glb` models**, while keeping the v2 wet-noir look (PBR textures, ACES Filmic + UnrealBloom, PMREM night env, rain, puddle ripples, sparks, fog, audio, WASD / mouse-look / touch controls).

- **v3 (this page):** https://efi-erfan.github.io/noir-city-3d/v3/
- **v2 (PBR + Bloom):** https://efi-erfan.github.io/noir-city-3d/v2/
- **v1 (original):** https://efi-erfan.github.io/noir-city-3d/

### What is new in v3
- **Cars:** 1953 Cadillac 75 sedan (`Cadillac53_opaque.glb`) — 5 moving + 3 parked clones, real chrome/grille/texture, warm emissive headlights + red taillights at the real bumper coordinates, amber-painted vintage **TAXI** clones with roof TAXI signs.
- **Train:** NYC subway **R142** (`R142.glb`) — 3 coupled 19.5 m cars running along the riveted steel viaduct with warm amber window glow, head/tail lights and golden wheel sparks following the real bogie positions.
- **Hero street canyon:** **GOTHAM Brownstone** (`Brownstone_mr.glb`, 10 clones — 5 per side, fronts facing the street, varied tint, fire escapes + stoops + water tanks) on both sides of the boulevard; **Facade Skrivanova 8, Brno** photogrammetry (`FacadeBrno_mr.glb`) dressing the mid-avenue blocks; **Tenement doors** (`TenementDoors.glb`) at street level. The v2 carved-stone cathedral + viaduct + neon are kept.
- **People:** sculpted **Person Holding Umbrella** (`UmbrellaPerson.glb`) as dark wet-charcoal silhouettes under the street lamps (no cone figures anywhere).
- **Props / textures:** v2 street lamps, trash cans and hydrants (Poly Haven CC0) and the v2 ambientCG CC0 PBR texture sets.

Optimised for an NVIDIA GeForce MX110 (2 GB VRAM) and Android phones:
- Model textures re-encoded from PNG to 1024 px JPG (normal/ORM 512–1024) — the 6 v3 models total **14.56 MB** (down from 38.2 MB of source files; Brownstone 16.22 → 4.53 MB, FacadeBrno 6.92 → 4.56 MB, R142 6.34 → 1.61 MB, Cadillac 4.29 → 1.12 MB, TenementDoors 2.13 → 0.47 MB, UmbrellaPerson 2.27 MB). Whole `v3/` folder ≈ 23 MB.
- `UnrealBloomPass` + `ACESFilmicToneMapping`, no shadow maps, no ray tracing / SSR; DPR capped at 1.25 with adaptive drop to 1.0 / 0.85 under 25 fps.

## Controls

| Action | Desktop | Android / touch |
|---|---|---|
| Start | Click **▶ PLAY / ENTER CITY** | Tap **▶ PLAY / ENTER CITY** |
| Move | W A S D or arrow keys | Left on-screen joystick |
| Look | Mouse (pointer lock) or drag | Drag anywhere on the right side |
| Sprint | Shift | Push stick fully |
| Reset to spawn | R | — |
| Sound on/off | M (or pill button) | SOUND pill |
| Fullscreen | F (or pill button) | FS pill |

## Credits

### GLB models — CC BY 4.0 (attribution required; via Objaverse 1.0 mirrors of Sketchfab)
- **"Dirty Car - Cadillac 75 Sedan 1953"** by **ROH3D** — CC BY 4.0 — https://sketchfab.com/3d-models/dirty-car-cadillac-75-sedan-1953-e08f2486cc0c49a7a2102561fb9b3377 (`Cadillac53_opaque.glb`, alpha-blend patched to opaque)
- **"New York City Subway car Type-R142"** by **yarankepang** — CC BY 4.0 — https://sketchfab.com/3d-models/new-york-city-subway-car-type-r142-564c1e5ef96f4fd2b94142313c2921ea (`R142.glb`)
- **"GOTHAM Brownstone Building"** by **an anonymous gothami** — CC BY 4.0 — https://sketchfab.com/3d-models/gotham-brownstone-building-a144f10a621740a286c29a4d9287b6f9 (`Brownstone_mr.glb`, specGloss → metal-rough converted)
- **"Facade Skrivanova 8, Brno"** by **3dhdscan** — CC BY 4.0 — https://sketchfab.com/3d-models/facade-skrivanova-8-brno-4be117df2df0425e82e8a9ed85a0302d (`FacadeBrno_mr.glb`, specGloss → metal-rough converted)
- **"Tenement doors in the night"** by **Orzechu** — CC BY 4.0 — https://sketchfab.com/3d-models/tenement-doors-in-the-night-967a3d04c49e46e68b9c7ae42aa23791 (`TenementDoors.glb`)
- **"Person Holding Umbrella"** by **rfrick** — CC BY 4.0 — https://sketchfab.com/3d-models/person-holding-umbrella-1d14570a943e46aa9da2ccfbb26d2baa (`UmbrellaPerson.glb`)

Changes made to the models: embedded textures re-encoded/resized (PNG → JPG), unused images removed, specular-glossiness materials converted to metal-rough, alpha blend patched, materials tinted for the night scene, some cloned/repeated in the scene. No geometry was edited apart from real-time scaling/placement.

### GLB street props — Poly Haven (CC0, https://polyhaven.com)
- `street_lamp_01.glb` — *Street Lamp 01* by Josh Dean
- `street_lamp_02.glb` — *Street Lamp 02* by Josh Dean
- `metal_trash_can.glb` — *Metal Trash Can* by GurJas Studios
- `fire_hydrant.glb` — *Fire Hydrant* by Gonçalo Felício

### PBR textures — ambientCG (CC0 1.0 Universal, https://ambientcg.com)
- `asphalt_*` ← **Asphalt025C** (puddle mask baked into roughness)
- `brick_*` ← **Bricks097** · `stone_old_*` ← **Bricks089** · `cathedral_stone_*` ← **Bricks008** · `steel_rust_*` ← **Metal021**

### Code
- three.js r147 (MIT) — core, `EffectComposer`, `RenderPass`, `ShaderPass`, `UnrealBloomPass`, `CopyShader`, `LuminosityHighPassShader`, `GammaCorrectionShader`, `GLTFLoader` — vendored under `vendor/` (no CDN).
- v3 GLB loader/scene module `v3-assets.js` (`NoirV3`) was written with **Sybil** (DeepSeek V4.1 Flash 1214, unbilled preview) and integrated into the v2 scene for this project.

## Files

```
index.html                 v3 game (v2 scene + real GLB models)
v3-assets.js               NoirV3 GLB loader / scene module (Sybil)
vendor/                    three.js r147 + postprocessing + GLTFLoader (local)
assets/textures/           1K PBR JPG maps (color / normal / roughness / ao / metal)
assets/models/             CC BY 4.0 hero models + CC0 street props
```

# NOIR CITY — v4 (Realism Edition)

A rain-soaked first-person noir city built with Three.js r147 — **v4 keeps everything that ran smoothly in v3 on an NVIDIA GeForce MX110 and pushes the realism further**: softer cinematic lighting, no blown-out road glare, feathered volumetric lamp shafts, real lit subway-car interiors, body-only taxi paint, and a much deeper street canyon of real GLB architecture.

- **v4 (this page):** https://efi-erfan.github.io/noir-city-3d/v4/
- **v3 (Real GLB Edition):** https://efi-erfan.github.io/noir-city-3d/v3/
- **v2 (PBR + Bloom):** https://efi-erfan.github.io/noir-city-3d/v2/
- **v1 (original):** https://efi-erfan.github.io/noir-city-3d/

### What is new in v4 (vs v3)

**Lighting / grading**
- `UnrealBloomPass` retuned `0.70 / 0.60 / 0.80` → **`0.46 / 0.55 / 1.02`** — the wet-road specular hotspot near spawn no longer clips to a white blob.
- Wet asphalt roughness lifted (+0.07, puddle min 0.10 → 0.17) and a deeper, darker road base colour (`#5c6c74`, env reflection 1.08).
- Street lamp `PointLight`s are **warm amber `#ffae52`**, softer (intensity 6.2 → 4.6), and moved slightly higher; marquee and spark lights softened too.
- Lamp cones now use a **procedural feathered gradient texture** (gaussian horizontal falloff, zero at every edge) on a 24-segment, 4-ring soft cone — the hard-edged triangle shaft from v3 is gone.
- Lamp pools are **soft elongated amber reflection pools** (feathered radial texture stretched along the street), reflection streaks toned down, warm/red/teal neon pools kept.
- Richer teal-slate sky/fog (`#0b1720`, horizon glow `#1a4152`), denser drifting mist layers under the steel viaduct arches (28 layers), stronger film grain + vignette.
- Tiny top-right **FPS badge** (and `__noir.state().fps`); DPR still capped at 1.25 with adaptive drop.

**Architecture (real GLBs)**
- **Brownstone rows extended** from 5 to **7 houses per side** (west z 37.6–67.3, east z 39.0–68.7).
- **Facade Brno** expanded from 2 to 5 placements: the far west facade (z −46), **two mid-boulevard facades** (west z 12.2, east z 6.0) replacing flat box walls, and **two tall (27 m) upper-storey facades raised above the brownstone roofs** (y 12.15, z 52.3 / 53.8) so sculpted 5-storey windows rise above the rowhouses instead of plain boxes.
- **Old House Facade** (`OldHouseFacade.glb`, 3dhdscan) — weathered 2-window house wall with a wooden door at street level (x ±13.95, z −10 / −14).
- **NY Street Corner** (`NYStreetCorner.glb`, 1manscan) — authentic NYC photogrammetry corner at the north-east corner of the z = −28 cross street, replacing the east far box facade.
- **Tenement doors** kept from v3.

**Vehicles**
- **Cord 812** (`Cord812.glb`, 1936 sculpted sedan): 1 moving (deep red) + 1 parked.
- **Ford Model A** (`FordModelA.glb`, 1928): 1 moving yellow cab + 1 parked; the floating "Ford Model A" 3D text mesh was deleted from the GLB.
- **Cadillac 1953** kept: 3 moving (2 taxis) + 1 parked.
- Headlight/taillight halo sprites toned down so lamp glow no longer floats as bright orbs.
- **Taxi paint is now body-only**: the Cadillac uses a generated paint-mask texture (`assets/textures/cadillac_taxi_mask.jpg`) sampled in an `onBeforeCompile` fragment shader so only the paint panels turn yellow — chrome bumpers, glass, tyres and interior keep their materials. Cord/Ford cab clones tint only their `red_paint` / `body_1` body materials.

**R142 subway**
- The 6 flat amber window quads per car are replaced by a **procedural `CanvasTexture` interior** (512×256 × 6 variations): warm ceiling band and light pools at the top, fading into dark interior, hanging strap loops, passenger head-and-shoulder silhouettes, two dark vertical mullions, top/bottom frame rails, diagonal glass reflections, vignette edges and subtle grain — so the train reads as real lit glass cars at night.

### Optimised for an NVIDIA GeForce MX110 (2 GB VRAM) and Android
- No shadow maps, no SSR, no ray tracing; one `EffectComposer` pass chain (Render + UnrealBloom + Gamma).
- DPR capped at 1.25 with adaptive drop under 25 fps.
- New GLB models were optimised (PNG → JPG ≤ 768–1024 px, unused images stubbed, unused UV sets/tangents stripped, floating text nodes removed): `Cord812` 13.91 → **3.38 MB**, `NYStreetCorner` 9.57 → **7.98 MB**, `OldHouseFacade` 4.05 → **2.11 MB**, `FordModelA` 1.84 → **1.84 MB** (text node removed). v4 `site/` total ≈ **39.2 MB** (models 32.3 MB, textures 3.9 MB, vendor 0.75 MB).
- Optional `Sidewalk8m.glb` (4.25 MB after optimise, 136k tris) was left out to stay inside the 30–42 MB budget.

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
- **"Dirty Car - Cadillac 75 Sedan 1953"** by **ROH3D** — CC BY 4.0 — https://sketchfab.com/3d-models/dirty-car-cadillac-75-sedan-1953-e08f2486cc0c49a7a2102561fb9b3377 (`Cadillac53_opaque.glb`; alpha-blend patched to opaque)
- **"1936 Cord 812 Look-alike 3D model"** by **Libau Media** — CC BY 4.0 — https://sketchfab.com/3d-models/1936-cord-812-look-alike-3d-model-9820520a86a9429db1b7c18efa3e2430 (`Cord812.glb`; floating text node removed, unused UV/tangent channels stripped, textures resized/re-encoded)
- **"Ford Model A V2 Downloadable"** by **Libau Media** — CC BY 4.0 — https://sketchfab.com/3d-models/ford-model-a-v2-downloadable-7c5b1727026b407baa67a10ba9e2be23 (`FordModelA.glb`; floating "Ford Model A" 3D text node removed)
- **"New York City Subway car Type-R142"** by **yarankepang** — CC BY 4.0 — https://sketchfab.com/3d-models/new-york-city-subway-car-type-r142-564c1e5ef96f4fd2b94142313c2921ea (`R142.glb`)
- **"GOTHAM Brownstone Building"** by **an anonymous gothamite** — CC BY 4.0 — https://sketchfab.com/3d-models/gotham-brownstone-building-a144f10a621740a286c29a4d9287b6f9 (`Brownstone_mr.glb`)
- **"Facade Skrivanova 8, Brno"** by **3dhdscan** — CC BY 4.0 — https://sketchfab.com/3d-models/facade-skrivanova-8-brno-4be117df2df0425e82e8a9ed85a0302d (`FacadeBrno_mr.glb`)
- **"The facade of an old house"** by **3dhdscan** — CC BY 4.0 — https://sketchfab.com/3d-models/the-facade-of-an-old-house-8fb4773d006a4917a65aebf320515998 (`OldHouseFacade.glb`; textures re-encoded, tangents stripped)
- **"New York Street Corner"** by **1manscan** — CC BY 4.0 — https://sketchfab.com/3d-models/new-york-street-corner-57dbaf26953f4f459d2ab4854a684b8e (`NYStreetCorner.glb`; textures re-encoded to 768 px)
- **"Tenement doors in the night"** by **Orzechu** — CC BY 4.0 — https://sketchfab.com/3d-models/tenement-doors-in-the-night-967a3d04c49e46e68b9c7ae42aa23791 (`TenementDoors.glb`)
- **"Person Holding Umbrella"** by **rfrick** — CC BY 4.0 — https://sketchfab.com/3d-models/person-holding-umbrella-1d14570a943e46aa9da2ccfbb26d2baa (`UmbrellaPerson.glb`)

Changes made to the models: embedded textures re-encoded/resized (PNG → JPG), unused images removed/stubbed, unused vertex attributes stripped, floating text nodes deleted, specular-glossiness materials converted to metal-rough, alpha blend patched, materials tinted for the night scene, cloned/repeated in the scene. No geometry was edited apart from real-time scaling/placement.

### GLB street props — Poly Haven (CC0, https://polyhaven.com)
- `street_lamp_01.glb` — *Street Lamp 01* by Josh Dean
- `street_lamp_02.glb` — *Street Lamp 02* by Josh Dean
- `metal_trash_can.glb` — *Metal Trash Can* by GurJas Studios
- `fire_hydrant.glb` — *Fire Hydrant* by Gonçalo Felício

### PBR textures — ambientCG (CC0 1.0 Universal, https://ambientcg.com)
- `asphalt_*` ← **Asphalt025C** (roughness map lifted +0.07 in v4; puddle mask baked into roughness)
- `brick_*` ← **Bricks097** · `stone_old_*` ← **Bricks089** · `cathedral_stone_*` ← **Bricks008** · `steel_rust_*` ← **Metal021**
- `cadillac_taxi_mask.jpg` — paint-region mask generated from the Cadillac base-colour + metal/roughness textures (v4)

### Code
- three.js r147 (MIT) — core, `EffectComposer`, `RenderPass`, `ShaderPass`, `UnrealBloomPass`, `CopyShader`, `LuminosityHighPassShader`, `GammaCorrectionShader`, `GLTFLoader` — vendored under `vendor/` (no CDN).
- v4 GLB + look module `v4-assets.js` (`window.NoirV4`: extended brownstone/facade/old-house/NY-corner placement, paint-mask taxi shader, Cord/Ford builders, procedural R142 window interiors, feathered volumetric cone & soft pool textures) written with **Sybil** (DeepSeek V4.1 Flash 1214, unbilled preview, 2026-12-26) and integrated into the v3 scene for this project.

## Files

```
index.html                 v4 game (v3 scene + v4 realism polish)
v4-assets.js               NoirV4 GLB loader / scene / texture module (Sybil)
vendor/                    three.js r147 + postprocessing + GLTFLoader (local)
assets/textures/           1K PBR JPG maps + cadillac_taxi_mask.jpg
assets/models/             CC BY 4.0 hero models + CC0 street props
```

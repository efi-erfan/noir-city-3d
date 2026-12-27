# NOIR CITY — v5 (Cinema Edition)

A rain-soaked first-person noir city built with Three.js r147 — **v5 keeps every v4 asset and look upgrade and adds four real-time cinema-render upgrades**: real **planar puddle reflections** on the wet asphalt, grounded **ambient-occlusion decals** + curb/wall AO strips, **PCF soft shadows** from one key light, and a **noir split-tone color grade** (with a tiny `REFLECTIONS: ON/OFF` pill so you can compare live).

- **v5 (this page):** https://efi-erfan.github.io/noir-city-3d/v5/
- **v4 (Realism Edition):** https://efi-erfan.github.io/noir-city-3d/v4/
- **v3 (Real GLB Edition):** https://efi-erfan.github.io/noir-city-3d/v3/
- **v2 (PBR + Bloom):** https://efi-erfan.github.io/noir-city-3d/v2/
- **v1 (original):** https://efi-erfan.github.io/noir-city-3d/

### What is new in v5 (vs v4)

**1. Real planar reflection on the wet road (the big leap)**
- A `THREE.Reflector` mirror plane at road height (`y = 0.012`, 180 × 180 m, `renderTarget 512 × 512`, no MSAA) renders a true mirrored camera view every frame — the R142 train, glowing windows, Cadillacs/taxis, taillights, ORPHEUM/CINEMA marquees, the Gothic cathedral, brownstones and warm street lamps now shimmer **inside the puddles as real reflected images**.
- The reflection is **masked by the ambientCG Asphalt025C puddle mask** (`asphalt_puddle_mask.jpg`, world-space `x z / 13.5`, `smoothstep(0.30, 0.85)`) and only inside the real asphalt areas (boulevard, both cross streets, alley).
- **Animated rain-ripple distortion** in the fragment shader (two broad sine wobbles + expanding raindrop rings on a 1.15 m cell grid, UV-clamped) plus a 4-tap soft blur on damp asphalt and crisp sampling inside puddles.
- Fresnel-weighted wetness: puddles ~0.32–0.52 opacity, damp asphalt ~0.04–0.08 — filmic wet, not a bathroom mirror. The old additive reflection streaks and lamp pools are greatly softened when real reflections are on.
- **`REFLECTIONS: ON/OFF` pill** (top-right, below the FPS badge) / `__noir.setReflections(bool)` / click — toggles the planar pass and restores the old v4 additive pools for an A/B comparison.

**2. Grounded ambient occlusion**
- Procedural soft-ellipse AO CanvasTextures used as ground decals (`y = 0.02`) under **all 8 cars** (5 moving + 3 parked — the moving cars' AO travels with them every frame), both UmbrellaPerson figures, 5 trash cans, 5 fire hydrants and all 6 viaduct stone piers.
- **Curb AO gradient strips** along both curbs (road-side 0.85 m + sidewalk-side 0.55 m) and **vertical wall-base AO strips** (sidewalk `y 0.15 → 1.15`) along the brownstone/facade rows so the buildings feel anchored into the wet street.

**3. Soft shadows**
- `renderer.shadowMap.enabled = true`, `type = THREE.PCFSoftShadowMap`; ONE key `DirectionalLight` (cool moon key `#a8cbe0`, 0.44) configured with a `1024 × 1024` shadow map, tight orthographic frustum (64 × 80 m) that follows the player down the avenue, `bias -0.0005`, `normalBias 0.02`, `radius 2.5`.
- Shadow casters: **viaduct steel lattice** (deck, chords, posts, diagonals, gussets), **all cars**, **the R142 train**, **street lamps**; receivers: asphalt boulevard/cross streets/alley + sidewalks + ground.

**4. Noir color grade + HUD**
- New `ColorGradeShader` `ShaderPass` inserted after `UnrealBloomPass` and before `GammaCorrectionShader`: subtle **cool slate-teal shadow lift (`#061016`)**, **warm tungsten amber highlight push (`#ffe6c2`)**, gentle S-curve contrast (`1.06`), +4–5 % saturation, subtle edge vignette and fine animated film grain — graded in display domain and converted back so blacks never crush.
- `__noir.state()` now reports `reflections`, `shadows`, `ao`, `fps` (plus a `v5` details object), and `__noir.setReflections / setAO / setShadows` + the HUD pill are available.

**v4 leftovers fixed**
- The bright orange `underGlow` band under the viaduct deck was toned down from opacity `0.28` → `0.035`, so the viaduct underside reads as dark weathered riveted steel lit naturally by sparks and lamps.

### Still optimised for an NVIDIA GeForce MX110 (2 GB VRAM) and Android
- Planar reflection RT is half-res 512 × 512 with no MSAA; shadow map is one 1024 × 1024 map; AO decals are ~20 simple textured quads; no SSR, no ray tracing. DPR still capped at 1.25 with adaptive drop under 25 fps.
- Same 14 GLBs as v4 (zero extra model weight): `site/` total ≈ **39.2 MB** (models 34.3 MB, textures 3.9 MB, vendor 0.8 MB).

## Controls

| Action | Desktop | Android / touch |
|---|---|---|
| Start | Click **▶ PLAY / ENTER CITY** | Tap **▶ PLAY / ENTER CITY** |
| Move | W A S D or arrow keys | Left on-screen joystick |
| Look | Mouse (pointer lock) or drag | Drag anywhere on the right side |
| Sprint | Shift | Push stick fully |
| Reset to spawn | R | — |
| Reflections on/off | **REFLECTIONS: ON/OFF** pill (top right) | same pill |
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
- `asphalt_*` ← **Asphalt025C** (roughness map lifted +0.07 in v4; the baked puddle mask `asphalt_puddle_mask.jpg` drives the v5 planar-reflection coverage)
- `brick_*` ← **Bricks097** · `stone_old_*` ← **Bricks089** · `cathedral_stone_*` ← **Bricks008** · `steel_rust_*` ← **Metal021**
- `cadillac_taxi_mask.jpg` — paint-region mask generated from the Cadillac base-colour + metal/roughness textures (v4)

### Code
- three.js r147 (MIT) — core, `EffectComposer`, `RenderPass`, `ShaderPass`, `UnrealBloomPass`, `CopyShader`, `LuminosityHighPassShader`, `GammaCorrectionShader`, `GLTFLoader`, **`Reflector`** — vendored under `vendor/` (no CDN).
- `v4-assets.js` (`window.NoirV4`) — GLB placement, paint-mask taxi shader, Cord/Ford builders, procedural R142 window interiors, feathered cone/pool textures (written with **Sybil**, DeepSeek V4.1 Flash 1214, 2026-12-26).
- `v5-render.js` (`window.NoirV5`) — puddle-masked, rain-rippled planar `Reflector` shader, procedural AO decal/strip generator, shadow-key configuration, and the `ColorGradeShader` — written with **Sybil** (DeepSeek V4.1 Flash 1214, unbilled preview, 2026-12-27) and integrated into the v4 scene for this project.

## Files

```
index.html                 v5 game (v4 scene + v5 render module)
v4-assets.js               NoirV4 GLB loader / scene / texture module (Sybil)
v5-render.js               NoirV5 planar reflection + AO + shadow key + color grade (Sybil)
vendor/                    three.js r147 + postprocessing + GLTFLoader + Reflector (local)
assets/textures/           1K PBR JPG maps + cadillac_taxi_mask.jpg
assets/models/             CC BY 4.0 hero models + CC0 street props
```

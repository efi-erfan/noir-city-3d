# NOIR CITY — v6 (Three.js r188 · Meshopt · MX110 Edition)

A rain-soaked first-person noir city rebuilt on **Three.js r188** (classic `WebGLRenderer`) with **Meshopt-compressed, simplified GLBs** (80 % lighter models) and a **MX110-friendly render path**: layer-masked low-res planar puddle reflections, soft shadows, contact AO, chromatic-aberration noir grade and layered night haze.

- **v6 (this page):** https://efi-erfan.github.io/noir-city-3d/v6/
- **v5 (Cinema Edition):** https://efi-erfan.github.io/noir-city-3d/v5/
- **v4 (Realism Edition):** https://efi-erfan.github.io/noir-city-3d/v4/
- **v3 (Real GLB Edition):** https://efi-erfan.github.io/noir-city-3d/v3/
- **v2 (PBR + Bloom):** https://efi-erfan.github.io/noir-city-3d/v2/
- **v1 (original):** https://efi-erfan.github.io/noir-city-3d/

### Live QA (headless Chrome 1920×993, live GitHub Pages `v6/?rev=3`)

- **`errors: 0`**, `v4Failed: 0`, `v4Loaded: 10`, `modelsLoaded: 14`, `texturesLoaded: 21`, all `carAssets` true, colliders 90.
- **Three.js `REVISION 188`**, `outputPass: true`, `gradePass: true`, `atmosphere: true`, `reflectionTarget: 384`, `shadowMap: 1024`, `reflectionTagged: 388` layer-2 objects (includes 13 lights).
- **Spawn view (HIGH, reflections ON):** ≈ **1,080–1,130 draw calls / ≈ 2.00 M triangles** per frame (incl. main pass + 1024² shadow pass + 384² reflection pass + bloom/grade quads) vs **v5 1,355 / 3,931,645** → **≈ -18 % draw calls, ≈ -49 % triangles**.
  - Reflections **OFF**: **726 draw calls / 1,148,037 triangles** (the planar pass alone costs ≈ 350 draw calls / ≈ 0.85 M tris in this view; v5's 512² full-scene pass cost ≈ 760 calls / ≈ 2.1 M tris).
  - **PERF: LOW (MX110)** verified: `reflectionTarget 256`, `shadowMap 512`, reflection throttle 1:2, DPR cap 1.0, bloom 0.30 / 0.95 — sampled frame 722 calls / 1.14 M tris.
  - `REFLECTIONS: OFF/ON` and `PERF: HIGH/LOW` pills verified through their click handlers and `__noir.setReflections/setPerf`.
- **Size:** `v6/` total **10.67 MB (10,674,903 B) / 41 files** vs `v5/` **39.25 MB / 52 files** (**-72.8 %**): models 34.33 → 6.93 MB, external textures 3.96 → 2.59 MB, vendor 0.84 MB (single r188 bundle), code ~0.22 MB.
- Screenshots: `downloads/noir-city-v6-spawn.png`, `downloads/noir-city-v6-train.png`, `downloads/noir-city-v6-walk.png` (1280×720 crops of live 1920×993 captures; full originals in `browser/v6-final-*-full-2026-12-29-*.png`).

### What is new in v6 (vs v5)

**1. Engine upgrade r147 → r188 (vendored, no CDN)**
- One local bundle `vendor/three-r188.bundle.js` (three 0.188.0 + `EffectComposer`, `RenderPass`, `ShaderPass`, `UnrealBloomPass`, `OutputPass`, `GLTFLoader`, `Reflector`, `MeshoptDecoder`, `CopyShader`, `LuminosityHighPassShader`), built with esbuild, classic `WebGLRenderer` only.
- Modern colour pipeline: `outputColorSpace = SRGBColorSpace`, linear-HDR HalfFloat composer buffers, **OutputPass** (ACES Filmic tone mapping + sRGB) followed by the Noir V6 colour-grade pass; textures use `colorSpace`; `r188` physically-correct point lights re-scaled; `#include <encodings_fragment>` fixed to `<colorspace_fragment>`; meshopt decoder wired into `GLTFLoader`.

**2. Asset & geometry optimisation (all 14 GLBs)**
- Every GLB was welded, simplified with meshoptimizer (hero close-up building/meshes kept at high fidelity; dense background/prop meshes reduced hard), pruned/deduped, its embedded textures resized and converted to **WebP**, then compressed with **EXT_meshopt_compression + KHR_mesh_quantization** (Meshopt levels high, 14-bit positions / 12-bit UV / 10-bit normals).
- Result: **models 34.33 MB → 6.93 MB (-80 %)**, triangles in the 14 source GLBs **774,382 → 370,236 (-52 %)**. Example savings: `NYStreetCorner.glb` 7.98→0.91 MB (253k→86k tris), `FacadeBrno_mr.glb` 4.56→0.92 MB (94k→44k tris), `UmbrellaPerson.glb` 2.27→0.21 MB (78k→39k tris), `fire_hydrant.glb` 2.20→0.30 MB (86k→32k tris), `street_lamp_01.glb` 0.87→0.11 MB (31k→7k tris), `Brownstone_mr.glb` 4.53→1.15 MB (30k→21k tris). Cars/train (`Cadillac53`, `Cord812`, `FordModelA`, `R142`, `TenementDoors`) kept near-full fidelity.
- 22 external PBR JPGs: AO/roughness/metal maps halved to 512 px, all re-encoded (JPEG q82, normals q85): **3.96 MB → 2.59 MB (-35 %)**.
- KTX2/Basis was not used: WebP inside GLB was chosen because it needs no extra transcoder WASM and stays robust on GitHub Pages / Android / MX110; this is a transmission-size win, not a VRAM-compression win.

**3. Performance cuts for MX110**
- **Reflection layer masking**: only major silhouettes (buildings, cathedral, viaduct, train, cars, marquee/neon signs, lamp halos, umbrella figures) are rendered in the planar pass — rain, sparks, ripples, mist, AO decals, additive pools/cones, trash cans, hydrants and street-lamp GLBs are skipped; the reflection camera also uses a **160 m far plane**.
- Reflection RT **512² → 384² (HIGH) / 256² (LOW)**, 4-tap soft blur on damp asphalt + 3-tap crisp sample in puddles, optional **frame throttle 1:2** in LOW.
- Shadow map **1024² (HIGH) / 512² (LOW)**; DPR capped at **1.5 (HIGH) / 1.0 (LOW)** (v5: 1.25); adaptive drop below 25 fps still active.
- `REFLECTIONS: ON/OFF` pill keeps its A/B comparison (hides the fake additive streak mesh when ON).
- New **`PERF: HIGH / LOW (MX110)`** pill (top-right, or press **P**) — LOW = 256² reflection + throttle 1:2 + 512² shadow + DPR 1.0 + slightly lower bloom/grain; `__noir.setPerf('LOW'|'HIGH')`.

**4. Cinematic polish**
- Teal-navy depth fog (`#07151d`, `FogExp2 0.0092`) + new layered drifting teal night-haze sprites down the avenue.
- New **`NoirV6.ColorGradeShader`** (display-referred, after OutputPass): subtle radial **chromatic aberration** only at screen edges, slate-teal shadow lift / tungsten highlight push, gentle S-curve, saturation, soft vignette, 24 fps animated film grain + dither. Bloom re-tuned for the linear-HDR chain (`0.40 / 0.55 / 0.88`).
- Kept: real camera, WASD/mouse/touch walk mode, R142 train + sparks, umbrella silhouettes, thunder/rain audio, soft shadows, AO decals, `__noir` QA API (now also `perf`, `reflectionTagged`, `threeRevision`, `v6{...}`).

## Controls

| Action | Desktop | Android / touch |
|---|---|---|
| Start | Click **▶ PLAY / ENTER CITY** | Tap **▶ PLAY / ENTER CITY** |
| Move | W A S D or arrow keys | Left on-screen joystick |
| Look | Mouse (pointer lock) or drag | Drag anywhere on the right side |
| Sprint | Shift | Push stick fully |
| Reset to spawn | R | — |
| Reflections on/off | **REFLECTIONS: ON/OFF** pill | same pill |
| Quality HIGH/LOW | **PERF** pill (top right) or **P** | same pill |
| Sound on/off | M (or pill button) | SOUND pill |
| Fullscreen | F (or pill button) | FS pill |

## Credits

### GLB models — CC BY 4.0 (attribution required; via Objaverse 1.0 mirrors of Sketchfab)
- **"Dirty Car - Cadillac 75 Sedan 1953"** by **ROH3D** — CC BY 4.0 — https://sketchfab.com/3d-models/dirty-car-cadillac-75-sedan-1953-e08f2486cc0c49a7a2102561fb9b3377 (`Cadillac53_opaque.glb`)
- **"1936 Cord 812 Look-alike 3D model"** by **Libau Media** — CC BY 4.0 — https://sketchfab.com/3d-models/1936-cord-812-look-alike-3d-model-9820520a86a9429db1b7c18efa3e2430 (`Cord812.glb`)
- **"Ford Model A V2 Downloadable"** by **Libau Media** — CC BY 4.0 — https://sketchfab.com/3d-models/ford-model-a-v2-downloadable-7c5b1727026b407baa67a10ba9e2be23 (`FordModelA.glb`)
- **"New York City Subway car Type-R142"** by **yarankepang** — CC BY 4.0 — https://sketchfab.com/3d-models/new-york-city-subway-car-type-r142-564c1e5ef96f4fd2b94142313c2921ea (`R142.glb`)
- **"GOTHAM Brownstone Building"** by **an anonymous gothamite** — CC BY 4.0 — https://sketchfab.com/3d-models/gotham-brownstone-building-a144f10a621740a286c29a4d9287b6f9 (`Brownstone_mr.glb`)
- **"Facade Skrivanova 8, Brno"** by **3dhdscan** — CC BY 4.0 — https://sketchfab.com/3d-models/facade-skrivanova-8-brno-4be117df2df0425e82e8a9ed85a0302d (`FacadeBrno_mr.glb`)
- **"The facade of an old house"** by **3dhdscan** — CC BY 4.0 — https://sketchfab.com/3d-models/the-facade-of-an-old-house-8fb4773d006a4917a65aebf320515998 (`OldHouseFacade.glb`)
- **"New York Street Corner"** by **1manscan** — CC BY 4.0 — https://sketchfab.com/3d-models/new-york-street-corner-57dbaf26953f4f459d2ab4854a684b8e (`NYStreetCorner.glb`)
- **"Tenement doors in the night"** by **Orzechu** — CC BY 4.0 — https://sketchfab.com/3d-models/tenement-doors-in-the-night-967a3d04c49e46e68b9c7ae42aa23791 (`TenementDoors.glb`)
- **"Person Holding Umbrella"** by **rfrick** — CC BY 4.0 — https://sketchfab.com/3d-models/person-holding-umbrella-1d14570a943e46aa9da2ccfbb26d2baa (`UmbrellaPerson.glb`)

Changes made to the models: geometry simplified with meshoptimizer (meshopt simplifier) and compressed with EXT_meshopt_compression/quantization; embedded textures re-encoded/resized to WebP; unused images removed/stubbed; unused vertex attributes stripped; floating text nodes deleted; specular-glossiness materials converted to metal-rough; alpha blend patched; materials tinted for the night scene, cloned/repeated in the scene. No source-artist geometry was manually re-modeled.

### GLB street props — Poly Haven (CC0, https://polyhaven.com)
- `street_lamp_01.glb` — *Street Lamp 01* by Josh Dean (simplified + Meshopt/WebP)
- `street_lamp_02.glb` — *Street Lamp 02* by Josh Dean (simplified + Meshopt/WebP)
- `metal_trash_can.glb` — *Metal Trash Can* by GurJas Studios (simplified + Meshopt/WebP)
- `fire_hydrant.glb` — *Fire Hydrant* by Gonçalo Felício (simplified + Meshopt/WebP)

### PBR textures — ambientCG (CC0 1.0 Universal, https://ambientcg.com)
- `asphalt_*` ← **Asphalt025C** · `brick_*` ← **Bricks097** · `stone_old_*` ← **Bricks089** · `cathedral_stone_*` ← **Bricks008** · `steel_rust_*` ← **Metal021**
- `cadillac_taxi_mask.jpg` — paint-region mask generated from the Cadillac base-colour + metal/roughness textures (v4)
- v6: AO/roughness/metal maps resized 512 px, all re-encoded (JPEG q82 / normals q85).

### Code
- **three.js r188 (0.188.0, MIT)** — core + `EffectComposer`, `RenderPass`, `ShaderPass`, `UnrealBloomPass`, `OutputPass`, `GLTFLoader`, `Reflector`, `MeshoptDecoder`, `CopyShader`, `LuminosityHighPassShader` — vendored as `vendor/three-r188.bundle.js` (esbuild IIFE, no CDN; built 2026-12-29).
- `v4-assets.js` (`window.NoirV4`) — GLB placement, paint-mask taxi shader, Cord/Ford builders, procedural R142 window interiors, feathered cone/pool textures (written with **Sybil**, DeepSeek V4.1 Flash 1214, 2026-12-26).
- `v6-render.js` (`window.NoirV6`) — layer-masked/throttled planar `Reflector` shader for r188, reflection-layer tagger, AO decals/strips, shadow key with runtime map resize, chromatic-aberration `ColorGradeShader` (CA/grain drafted with **Sybil**, DeepSeek V4-Flash, 2026-12-29; corrected for colour-preserving contrast), layered night haze.

## Files

```
index.html                 v6 game (r188 render path + perf modes)
v4-assets.js               NoirV4 GLB loader / scene / texture module
v6-render.js               NoirV6 reflections + AO + shadow key + grade + haze
vendor/three-r188.bundle.js three.js 0.188.0 + addons + MeshoptDecoder (local, esbuild)
assets/textures/           22 PBR JPG maps + cadillac_taxi_mask.jpg (512/1024, re-encoded)
assets/models/             14 Meshopt-compressed GLBs (6.93 MB total, was 34.33 MB)
```

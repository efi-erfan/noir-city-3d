# NOIR CITY — Level 2 (PBR + Bloom)

A rain-soaked first-person noir city built with Three.js r147 — **Level 2**: real CC0 PBR textures, ACES Filmic tone mapping + UnrealBloom post-processing, a PMREM night environment map, and real CC0 GLB street props.

- **Level 2 (this page):** https://efi-erfan.github.io/noir-city-3d/v2/
- **Level 1 (original single-file build):** https://efi-erfan.github.io/noir-city-3d/ — copy kept here as `classic.html`
- **Cinema frame bonus page:** https://efi-erfan.github.io/noir-city-3d/cinema.html — copy kept here as `cinema.html`

Optimised for an NVIDIA GeForce MX110 (2 GB VRAM) and Android phones:

- 1024×1024 JPG textures (~4 MB total), 4 GLB props (<4.5 MB total), three.js r147 + postprocessing vendored locally (no CDN, works offline).
- `UnrealBloomPass` (half-res internal mip chain) + `ACESFilmicToneMapping`, no shadow maps, no ray tracing / SSR.
- Pixel ratio capped at 1.25 (desktop and touch) with adaptive drop to 1.0 / 0.85 if FPS falls below 25.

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

## Credits (all assets CC0 / public domain)

### PBR textures — ambientCG (CC0 1.0 Universal, https://ambientcg.com)
- `asphalt_*` ← **Asphalt025C** (wet dark asphalt). The roughness map additionally carries a procedurally painted puddle mask (smooth low-roughness patches) baked for this project.
- `brick_*` ← **Bricks097** (weathered red brick)
- `stone_old_*` ← **Bricks089** (old mossy stone blocks)
- `cathedral_stone_*` ← **Bricks008** (pale carved stone blocks)
- `steel_rust_*` ← **Metal021** (dark rusted steel)

### GLB street props — Poly Haven (CC0, https://polyhaven.com)
- `street_lamp_01.glb` — *Street Lamp 01* by Josh Dean
- `street_lamp_02.glb` — *Street Lamp 02* by Josh Dean
- `metal_trash_can.glb` — *Metal Trash Can* by GurJas Studios
- `fire_hydrant.glb` — *Fire Hydrant* by Gonçalo Felício

GLB models were repacked from Poly Haven's 1K glTF downloads with 512 px textures to keep the page light.

### Code
- three.js r147 (MIT) — core, `EffectComposer`, `RenderPass`, `ShaderPass`, `UnrealBloomPass`, `CopyShader`, `LuminosityHighPassShader`, `GammaCorrectionShader`, `GLTFLoader` — vendored under `vendor/`.
- Scene, gameplay and shaders: generated via Sybil (DeepSeek V4.1 Flash 1214) and refined for this project.

## Files

```
index.html                 Level 2 game
classic.html               Level 1 game (single-file copy)
cinema.html                animated cinema-frame bonus page
vendor/                    three.js r147 + postprocessing + GLTFLoader (local)
assets/textures/           1K PBR JPG maps (color / normal / roughness / ao / metal)
assets/models/             CC0 GLB props
```

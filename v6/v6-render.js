// NOIR CITY v6 — v6-render.js
// Three.js r188 upgrade: planar puddle reflections (layer-masked, throttled),
// AO decals, shadow key, cinematic color grade with chromatic aberration,
// and layered night haze. Derived from v5-render.js (Sybil/DeepSeek V4.1 Flash
// 1214, 2026-12-27); v6 grade CA/grain drafted with Sybil DeepSeek V4-Flash
// 2026-12-29 and corrected for proper color preservation.
(function (root) {
  'use strict';

  var NoirV6 = root.NoirV6 || {};

  /* ============================================================
   *  SHARED HELPERS
   * ============================================================ */

  function hasTHREE() {
    return (typeof THREE !== 'undefined') && THREE !== null;
  }

  function makeColor(hex) {
    try {
      if (hasTHREE() && THREE.Color) { return new THREE.Color(hex); }
    } catch (e) {}
    return { r: 1, g: 1, b: 1 };
  }

  function aoMaterial(tex, opacity) {
    try {
      if (!hasTHREE()) { return null; }
      var m = new THREE.MeshBasicMaterial({
        map: tex || null,
        transparent: true,
        depthWrite: false,
        fog: false,
        color: 0xffffff,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      m.toneMapped = false;
      if (opacity !== undefined && opacity !== null) { m.opacity = opacity; }
      return m;
    } catch (e) {
      return null;
    }
  }

  function addGroundDecal(group, tex, w, h, x, z, y, opacity) {
    try {
      if (!hasTHREE() || !group || !tex) { return null; }
      var geo = new THREE.PlaneGeometry(w, h);
      var mat = aoMaterial(tex, opacity);
      if (!mat) { return null; }
      var mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, y, z);
      mesh.renderOrder = 2;
      group.add(mesh);
      return mesh;
    } catch (e) {
      return null;
    }
  }

  /* ============================================================
   *  PART 1 — PLANAR PUDDLE REFLECTION (THREE.Reflector, r188)
   * ============================================================ */

  NoirV6.ReflectorShader = {
    name: 'NoirV6ReflectorShader',
    uniforms: {
      'color': { value: null },
      'tDiffuse': { value: null },
      'textureMatrix': { value: null },
      'tPuddle': { value: null },
      'uTime': { value: 0 },
      'uStrength': { value: 1 },
      'uMinPuddle': { value: 0.30 },
      'uMaxPuddle': { value: 0.85 },
      'uRipple': { value: 1 }
    },

    vertexShader: [
      'uniform mat4 textureMatrix;',
      'varying vec4 vUv;',
      'varying vec3 vWorldPos;',
      'void main() {',
      '  vUv = textureMatrix * vec4(position, 1.0);',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vWorldPos = wp.xyz;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),

    fragmentShader: [
      'uniform vec3 color;',
      'uniform sampler2D tDiffuse;',
      'uniform sampler2D tPuddle;',
      'uniform float uTime;',
      'uniform float uStrength;',
      'uniform float uMinPuddle;',
      'uniform float uMaxPuddle;',
      'uniform float uRipple;',
      'varying vec4 vUv;',
      'varying vec3 vWorldPos;',
      '',
      'void main() {',
      '  vec2 p = vWorldPos.xz;',
      '',
      '  float boulevard = (1.0 - smoothstep(9.5, 10.1, abs(p.x))) * (1.0 - smoothstep(86.0, 92.0, abs(p.y)));',
      '  float crossA = (1.0 - smoothstep(4.5, 5.1, abs(p.y + 28.0))) * (1.0 - smoothstep(84.0, 90.0, abs(p.x)));',
      '  float crossB = (1.0 - smoothstep(4.5, 5.1, abs(p.y - 26.0))) * (1.0 - smoothstep(84.0, 90.0, abs(p.x)));',
      '  float alley = (1.0 - smoothstep(2.5, 3.1, abs(p.x - 38.0))) * (1.0 - smoothstep(84.0, 90.0, abs(p.y)));',
      '  float road = clamp(max(max(boulevard, crossA), max(crossB, alley)), 0.0, 1.0);',
      '',
      '  float pm = texture2D(tPuddle, p / 13.5).r;',
      '  float puddle = smoothstep(uMinPuddle, uMaxPuddle, pm) * road;',
      '',
      '  vec2 suv = vUv.xy / max(vUv.w, 1e-4);',
      '',
      '  float w1 = sin(p.x * 2.3 + uTime * 2.1 + sin(p.y * 1.9 + uTime * 1.3) * 1.2);',
      '  float w2 = sin(p.y * 2.7 - uTime * 1.9 + sin(p.x * 1.5 - uTime * 0.8) * 1.2);',
      '',
      '  vec2 cell = floor(p / 1.15);',
      '  vec2 f = fract(p / 1.15) - 0.5;',
      '  float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);',
      '  float age = fract(uTime * (0.55 + h * 0.6) + h * 7.0);',
      '  float r = length(f);',
      '  float ring = sin((r - age * 0.55) * 38.0) * exp(-r * 5.0) * (1.0 - age) * smoothstep(0.5, 0.08, r);',
      '  vec2 ringDir = f / max(r, 1e-3);',
      '',
      '  vec2 off = (vec2(w1, w2) * 0.0011 * (0.28 + 0.72 * puddle) + ringDir * ring * 0.0018 * puddle) * uRipple;',
      '  off *= min(1.0, 0.0045 / max(length(off), 1e-5));',
      '',
      '  vec2 uv = clamp(suv + off, vec2(0.002), vec2(0.998));',
      '  vec3 refl = texture2D(tDiffuse, uv).rgb;',
      '  vec3 soft = refl;',
      '  soft += texture2D(tDiffuse, clamp(suv + off + vec2(0.0035, 0.0), vec2(0.002), vec2(0.998))).rgb;',
      '  soft += texture2D(tDiffuse, clamp(suv + off + vec2(-0.0035, 0.0), vec2(0.002), vec2(0.998))).rgb;',
      '  soft += texture2D(tDiffuse, clamp(suv + off + vec2(0.0, 0.0035), vec2(0.002), vec2(0.998))).rgb;',
      '  soft += texture2D(tDiffuse, clamp(suv + off + vec2(0.0, -0.0035), vec2(0.002), vec2(0.998))).rgb;',
      '  soft *= 0.2;',
      '  vec3 crisp = (refl + texture2D(tDiffuse, clamp(suv + off + vec2(0.0014, 0.0014), vec2(0.002), vec2(0.998))).rgb + texture2D(tDiffuse, clamp(suv + off + vec2(-0.0014, -0.0014), vec2(0.002), vec2(0.998))).rgb) / 3.0;',
      '  refl = mix(soft, crisp, puddle);',
      '  refl *= vec3(0.94, 0.98, 1.02) * color;',
      '',
      '  vec3 V = normalize(cameraPosition - vWorldPos);',
      '  float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);',
      '',
      '  float aPuddle = mix(0.34, 0.54, fres);',
      '  float aDamp = mix(0.05, 0.09, fres);',
      '  float a = mix(aDamp, aPuddle, puddle) * road * uStrength;',
      '',
      '  gl_FragColor = vec4(refl, a);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n')
  };

  NoirV6.makePlanarReflection = function (opts) {
    try {
      if (!hasTHREE() || !THREE.Reflector || !opts || !opts.scene) { return null; }
      var scene = opts.scene;
      var size = opts.size || 384;
      var clipBias = (opts.clipBias !== undefined) ? opts.clipBias : 0.003;
      var planeY = (opts.planeY !== undefined) ? opts.planeY : 0.012;
      var reflLayer = (opts.layer !== undefined) ? opts.layer : 2;
      var reflFar = (opts.far !== undefined) ? opts.far : 115;
      var throttle = (opts.throttle !== undefined) ? opts.throttle : 1;
      var mainCamera = opts.camera || null;

      var mesh = new THREE.Reflector(new THREE.PlaneGeometry(180, 180), {
        textureWidth: size,
        textureHeight: size,
        clipBias: clipBias,
        shader: NoirV6.ReflectorShader,
        color: 0xffffff,
        multisample: 0
      });

      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = planeY;
      mesh.name = 'NoirV6PlanarReflection';
      mesh.renderOrder = 1;
      mesh.frustumCulled = false;

      var m = mesh.material;
      m.transparent = true;
      m.depthWrite = false;
      m.depthTest = true;
      m.blending = THREE.NormalBlending;
      m.side = THREE.DoubleSide;
      m.toneMapped = false; /* rendered into linear HDR composer RT; OutputPass tone-maps */

      if (opts.puddleTexture) {
        try {
          opts.puddleTexture.wrapS = THREE.RepeatWrapping;
          opts.puddleTexture.wrapT = THREE.RepeatWrapping;
        } catch (e0) {}
      }
      m.uniforms.tPuddle.value = opts.puddleTexture || null;
      m.uniforms.uTime.value = 0;
      m.uniforms.uStrength.value = 1;

      /* Mirror camera: only render the tagged major-silhouette layer (2) and
         a reduced far plane so distant detail costs nothing in the reflection pass. */
      var configuredCams = [];
      function configureReflCam(cam) {
        try {
          if (!cam || configuredCams.indexOf(cam) >= 0) return;
          cam.layers.set(reflLayer);
          cam.far = reflFar;
          cam.updateProjectionMatrix();
          configuredCams.push(cam);
        } catch (eC) {}
      }
      if (mainCamera) configureReflCam(mesh.getReflectionCamera(mainCamera));

      /* Optional frame throttle for cheap GPUs (skip every Nth reflection render). */
      var origOBR = mesh.onBeforeRender;
      var frameCounter = 0;
      var curThrottle = throttle;
      mesh.onBeforeRender = function (renderer, sceneArg, camera) {
        if (mainCamera && camera === mainCamera) configureReflCam(mesh.getReflectionCamera(camera));
        frameCounter++;
        if (curThrottle > 1 && (frameCounter % curThrottle) !== 0) return;
        origOBR.call(this, renderer, sceneArg, camera);
      };

      scene.add(mesh);

      return {
        mesh: mesh,
        material: m,
        uniforms: m.uniforms,
        layer: reflLayer,
        setEnabled: function (on) { mesh.visible = !!on; },
        isEnabled: function () { return !!mesh.visible; },
        setThrottle: function (n) { curThrottle = Math.max(1, n | 0); },
        setSize: function (s) {
          try {
            var rt = mesh.getRenderTarget();
            if (!rt) return;
            s = Math.max(64, s | 0);
            rt.setSize(s, s);
          } catch (eS) {}
        },
        getSize: function () {
          try { var rt = mesh.getRenderTarget(); return rt ? rt.width : 0; } catch (eG) { return 0; }
        },
        update: function (time) {
          try { m.uniforms.uTime.value = (typeof time === 'number') ? time : 0; } catch (e1) {}
        }
      };
    } catch (e) {
      return null;
    }
  };

  /* ============================================================
   *  PART 1b — REFLECTION LAYER TAGGING
   * ============================================================ */

  /* Mark a root (and its subtree) as never reflected (AO decals, rain, small props). */
  NoirV6.markNoReflect = function (root) {
    try {
      if (!root) return;
      root.userData = root.userData || {};
      root.userData.noirNoReflect = true;
    } catch (e) {}
  };

  /* Mark a root (and its subtree) as always reflected (hero train, persons, car groups). */
  NoirV6.markReflect = function (root) {
    try {
      if (!root) return;
      root.userData = root.userData || {};
      root.userData.noirReflect = true;
    } catch (e) {}
  };

  function isFlaggedUp(o, flag) {
    var p = o;
    var n = 0;
    while (p && n < 8) {
      if (p.userData && p.userData[flag]) return true;
      p = p.parent; n++;
    }
    return false;
  }

  /* Traverse the scene and enable the reflection layer on major silhouettes only.
     Idempotent; safe to call again as GLB assets stream in. */
  NoirV6.tagReflectionLayer = function (scene, opts) {
    try {
      if (!hasTHREE() || !scene) return 0;
      opts = opts || {};
      var layer = (opts.layer !== undefined) ? opts.layer : 2;
      var minRadius = (opts.minRadius !== undefined) ? opts.minRadius : 1.25;
      var forcedMinRadius = (opts.forcedMinRadius !== undefined) ? opts.forcedMinRadius : 0.65;
      var stats = { tagged: 0, meshes: 0, skipped: 0 };
      var tmpScale = new THREE.Vector3();
      var _v = new THREE.Vector3();

      scene.updateMatrixWorld(true);
      scene.traverse(function (o) {
        if (!o) return;
        if (o === scene) return;
        if (isFlaggedUp(o, 'noirNoReflect')) { stats.skipped++; return; }

        /* lights must share the reflection layer or the reflection pass renders unlit */
        if (o.isLight) {
          if (!o.layers.isEnabled(layer)) { o.layers.enable(layer); stats.tagged++; }
          return;
        }

        var include = false;
        var forced = isFlaggedUp(o, 'noirReflect');

        if (o.isMesh) {
          stats.meshes++;
          var wr = 0;
          try {
            var geo = o.geometry;
            if (geo) {
              if (!geo.boundingSphere) geo.computeBoundingSphere();
              if (geo.boundingSphere) {
                var el = o.matrixWorld.elements;
                var sx = Math.hypot(el[0], el[1], el[2]);
                var sy = Math.hypot(el[4], el[5], el[6]);
                var sz = Math.hypot(el[8], el[9], el[10]);
                wr = geo.boundingSphere.radius * Math.max(sx, sy, sz);
              }
            }
          } catch (eR) {}

          var mat = o.material;
          var glowMat = false;
          try {
            if (mat) {
              if (Array.isArray(mat)) {
                for (var mi = 0; mi < mat.length; mi++) {
                  var mm = mat[mi];
                  if (mm && (mm.isMeshBasicMaterial || (mm.emissive && (mm.emissive.r + mm.emissive.g + mm.emissive.b) > 0.15))) { glowMat = true; break; }
                }
              } else if (mat.isMeshBasicMaterial || (mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.15)) {
                glowMat = true;
              }
            }
          } catch (eMat) {}

          if (o.isInstancedMesh) {
            if (forced) include = true;
            else {
              var additive = !!(mat && (mat.blending === THREE.AdditiveBlending));
              include = (o.count >= 4) && !additive;
            }
          } else if (forced) {
            /* inside hero groups (cars, persons, train): keep only substantial
               parts + glowing light/sign meshes, skip the dozens of tiny bits */
            include = (wr >= forcedMinRadius) || glowMat;
          } else {
            include = (wr >= minRadius);
          }
        } else if (o.isSprite) {
          include = forced || Math.max(o.scale.x, o.scale.y, o.scale.z) >= 1.4;
        } else if (o.isPoints || o.isLine) {
          include = forced;
        }

        if (include) {
          if (!o.layers.isEnabled(layer)) {
            o.layers.enable(layer);
            stats.tagged++;
          }
        }
      });
      return stats.tagged;
    } catch (e) {
      return 0;
    }
  };

  /* ============================================================
   *  PART 2 — AO DECALS + CURB / WALL AO STRIPS
   * ============================================================ */

  NoirV6.makeAOBlobTexture = function (w, h) {
    try {
      if (typeof document === 'undefined' || !hasTHREE()) { return null; }
      w = w || 256;
      h = h || 256;
      var cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      var ctx = cv.getContext('2d');
      if (!ctx) { return null; }
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(1, h / w);
      var r = w / 2;
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0.0, 'rgba(0,0,0,0.88)');
      g.addColorStop(0.45, 'rgba(0,0,0,0.62)');
      g.addColorStop(0.75, 'rgba(0,0,0,0.22)');
      g.addColorStop(1.0, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-w / 2, -w / 2, w, w);
      ctx.restore();

      var t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.NoColorSpace;
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      t.needsUpdate = true;
      return t;
    } catch (e) {
      return null;
    }
  };

  NoirV6.makeAOStripTexture = function (alongU, alpha) {
    try {
      if (typeof document === 'undefined' || !hasTHREE()) { return null; }
      var a = (alpha !== undefined) ? alpha : 0.55;
      var horiz = (alongU !== false);
      var w = horiz ? 64 : 16;
      var h = horiz ? 16 : 64;
      var cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      var ctx = cv.getContext('2d');
      if (!ctx) { return null; }
      ctx.clearRect(0, 0, w, h);

      var grad;
      if (horiz) {
        grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0.0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.35, 'rgba(0,0,0,' + (a * 0.30).toFixed(4) + ')');
        grad.addColorStop(0.65, 'rgba(0,0,0,' + (a * 0.62).toFixed(4) + ')');
        grad.addColorStop(0.85, 'rgba(0,0,0,' + (a * 0.86).toFixed(4) + ')');
        grad.addColorStop(1.0, 'rgba(0,0,0,' + a.toFixed(4) + ')');
      } else {
        grad = ctx.createLinearGradient(0, h, 0, 0);
        grad.addColorStop(0.0, 'rgba(0,0,0,' + a.toFixed(4) + ')');
        grad.addColorStop(0.35, 'rgba(0,0,0,' + (a * 0.55).toFixed(4) + ')');
        grad.addColorStop(0.7, 'rgba(0,0,0,' + (a * 0.18).toFixed(4) + ')');
        grad.addColorStop(1.0, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      var t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.NoColorSpace;
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      t.needsUpdate = true;
      return t;
    } catch (e) {
      return null;
    }
  };

  NoirV6.makeAOFlatStripTexture = function (alpha) {
    try {
      if (typeof document === 'undefined' || !hasTHREE()) { return null; }
      var a = (alpha !== undefined) ? alpha : 0.55;
      var w = 16;
      var h = 128;
      var cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      var ctx = cv.getContext('2d');
      if (!ctx) { return null; }
      ctx.clearRect(0, 0, w, h);

      var grad = ctx.createLinearGradient(0, h, 0, 0);
      var stops = [0.0, 0.15, 0.30, 0.45, 0.60, 0.75, 0.90, 1.0];
      for (var i = 0; i < stops.length; i++) {
        var t0 = stops[i];
        var k = (1.0 - t0) * (1.0 - t0);
        grad.addColorStop(t0, 'rgba(0,0,0,' + (a * k).toFixed(4) + ')');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      var tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.NoColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      return tex;
    } catch (e) {
      return null;
    }
  };

  NoirV6.makeAO = function (opts) {
    try {
      if (!hasTHREE() || !opts || !opts.scene) { return null; }

      var scene = opts.scene;
      var group = new THREE.Group();
      group.name = 'NoirV6AO';
      group.userData.noirNoReflect = true;

      var swY = (opts.sidewalkY !== undefined) ? opts.sidewalkY : 0.15;
      var DEFAULT_DIMS = { halfWidth: 0.93, halfLength: 2.83 };

      var carMesh = null;
      var _m = new THREE.Matrix4();
      var _q = new THREE.Quaternion();
      var _e = new THREE.Euler();
      var _p = new THREE.Vector3();
      var _s = new THREE.Vector3();

      var updateCars = function (cars) {
        try {
          if (!carMesh || !cars) { return; }
          var n = carMesh.count;
          for (var i = 0; i < n; i++) {
            var c = cars[i];
            if (!c) {
              _m.makeScale(0, 0, 0);
              carMesh.setMatrixAt(i, _m);
              continue;
            }
            var d = c.dims || DEFAULT_DIMS;
            var hw = (d.halfWidth !== undefined) ? d.halfWidth : DEFAULT_DIMS.halfWidth;
            var hl = (d.halfLength !== undefined) ? d.halfLength : DEFAULT_DIMS.halfLength;
            _p.set(
              (c.x !== undefined) ? c.x : 0,
              0.02 + i * 0.0004,
              (c.z !== undefined) ? c.z : 0
            );
            _e.set(-Math.PI / 2, 0, (c.ry !== undefined) ? c.ry : 0, 'XYZ');
            _q.setFromEuler(_e);
            _s.set(hw * 2 * 1.55, hl * 2 * 1.28, 1);
            _m.compose(_p, _q, _s);
            carMesh.setMatrixAt(i, _m);
          }
          carMesh.instanceMatrix.needsUpdate = true;
        } catch (eCars) {}
      };

      /* ---- a) CAR AO (instanced) ---- */
      try {
        var cars = opts.cars || [];
        if (cars.length > 0) {
          var carTex = NoirV6.makeAOBlobTexture(256, 256);
          if (carTex) {
            var carGeo = new THREE.PlaneGeometry(1, 1);
            var carMat = aoMaterial(carTex, 1);
            if (carMat) {
              carMesh = new THREE.InstancedMesh(carGeo, carMat, cars.length);
              carMesh.name = 'NoirV6CarAO';
              carMesh.frustumCulled = false;
              carMesh.renderOrder = 2;
              if (carMesh.instanceMatrix && carMesh.instanceMatrix.setUsage && THREE.DynamicDrawUsage) {
                carMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
              }
              group.add(carMesh);
            }
          }
        }
      } catch (eCar) { carMesh = null; }

      /* ---- b) STATIC ROUND DECALS ---- */
      try {
        var blobTex = NoirV6.makeAOBlobTexture(256, 256);
        if (blobTex) {
          var i, a;
          var trash = opts.trash || [];
          for (i = 0; i < trash.length; i++) {
            a = trash[i];
            if (a) { addGroundDecal(group, blobTex, 1.15, 1.15, a.x || 0, a.z || 0, 0.02, 1); }
          }
          var hydrants = opts.hydrants || [];
          for (i = 0; i < hydrants.length; i++) {
            a = hydrants[i];
            if (a) { addGroundDecal(group, blobTex, 0.95, 0.95, a.x || 0, a.z || 0, 0.02, 1); }
          }
          var persons = opts.persons || [];
          for (i = 0; i < persons.length; i++) {
            a = persons[i];
            if (a) { addGroundDecal(group, blobTex, 1.5, 1.7, a.x || 0, a.z || 0, 0.02, 1); }
          }
          var piers = opts.piers || null;
          if (piers && piers.xs && piers.xs.length) {
            var pw = (piers.w !== undefined) ? piers.w : 4.4;
            var pd = (piers.d !== undefined) ? piers.d : 6.2;
            var pz = (piers.z !== undefined) ? piers.z : 26;
            for (i = 0; i < piers.xs.length; i++) {
              var bx = piers.xs[i];
              if (bx === undefined || bx === null) { continue; }
              addGroundDecal(group, blobTex, pw * 1.5, pd * 1.32, bx, pz, 0.02, 1);
            }
          }
        }
      } catch (eStatic) {}

      /* ---- c) CURB AO STRIPS ---- */
      try {
        var curbs = opts.curbs || { x: 10.05, z0: -86, z1: 86 };
        var curbX = (curbs.x !== undefined) ? curbs.x : 10.05;
        var cz0 = (curbs.z0 !== undefined) ? curbs.z0 : -86;
        var cz1 = (curbs.z1 !== undefined) ? curbs.z1 : 86;
        var cLen = Math.max(1, cz1 - cz0);
        var cMid = (cz0 + cz1) / 2;

        var roadTex = NoirV6.makeAOStripTexture(true, 0.55);
        var sideTex = NoirV6.makeAOStripTexture(true, 0.42);

        for (var si = 0; si < 2; si++) {
          var sgn = (si === 0) ? -1 : 1;

          if (roadTex) {
            var rmat = aoMaterial(roadTex, 1);
            if (rmat) {
              var rmesh = new THREE.Mesh(new THREE.PlaneGeometry(0.85, cLen), rmat);
              rmesh.rotation.x = -Math.PI / 2;
              rmesh.position.set(sgn * (curbX - 0.425), 0.016, cMid);
              if (sgn < 0) { rmesh.scale.x = -1; }
              rmesh.renderOrder = 2;
              group.add(rmesh);
            }
          }

          if (sideTex) {
            var smat = aoMaterial(sideTex, 1);
            if (smat) {
              var smesh = new THREE.Mesh(new THREE.PlaneGeometry(0.55, cLen), smat);
              smesh.rotation.x = -Math.PI / 2;
              smesh.position.set(sgn * (curbX + 0.30), swY + 0.003, cMid);
              if (sgn > 0) { smesh.scale.x = -1; }
              smesh.renderOrder = 2;
              group.add(smesh);
            }
          }
        }
      } catch (eCurb) {}

      /* ---- d) WALL AO STRIPS ---- */
      try {
        var walls = opts.walls || [];
        var wallTex = NoirV6.makeAOFlatStripTexture(0.55);
        if (wallTex) {
          for (var wi = 0; wi < walls.length; wi++) {
            var wl = walls[wi];
            if (!wl) { continue; }
            var wLen = Math.max(1, (wl.z1 - wl.z0));
            var wmat = aoMaterial(wallTex, 1);
            if (!wmat) { continue; }
            var wmesh = new THREE.Mesh(new THREE.PlaneGeometry(wLen, 1.0), wmat);
            wmesh.position.set(wl.x, swY + 0.5, (wl.z0 + wl.z1) / 2);
            wmesh.rotation.y = (wl.x < 0) ? Math.PI / 2 : -Math.PI / 2;
            wmesh.renderOrder = 2;
            group.add(wmesh);
          }
        }
      } catch (eWall) {}

      scene.add(group);
      updateCars(opts.cars || []);

      return {
        group: group,
        setEnabled: function (on) { group.visible = !!on; },
        isEnabled: function () { return !!group.visible; },
        updateCars: updateCars
      };
    } catch (e) {
      return null;
    }
  };

  /* ============================================================
   *  PART 3 — SHADOW KEY LIGHT CONFIG
   * ============================================================ */

  NoirV6.configureShadowKey = function (light, opts) {
    try {
      if (!hasTHREE() || !light || !light.shadow) { return null; }
      opts = opts || {};

      var scene = opts.scene || null;
      var mapSize = opts.mapSize || 1024;
      var bias = (opts.bias !== undefined) ? opts.bias : -0.0005;
      var normalBias = (opts.normalBias !== undefined) ? opts.normalBias : 0.02;
      var radius = (opts.radius !== undefined) ? opts.radius : 2.5;
      var halfX = (opts.halfX !== undefined) ? opts.halfX : 32;
      var halfZ = (opts.halfZ !== undefined) ? opts.halfZ : 40;
      var near = (opts.near !== undefined) ? opts.near : 1;
      var far = (opts.far !== undefined) ? opts.far : 190;
      var offX = (opts.offX !== undefined) ? opts.offX : -38;
      var offY = (opts.offY !== undefined) ? opts.offY : 58;
      var offZ = (opts.offZ !== undefined) ? opts.offZ : 20;
      var aheadZ = (opts.aheadZ !== undefined) ? opts.aheadZ : -6;

      light.castShadow = true;

      if (light.shadow.mapSize && light.shadow.mapSize.set) {
        light.shadow.mapSize.set(mapSize, mapSize);
      } else if (THREE.Vector2) {
        light.shadow.mapSize = new THREE.Vector2(mapSize, mapSize);
      }

      var cam = light.shadow.camera;
      if (cam) {
        cam.left = -halfX;
        cam.right = halfX;
        cam.top = halfZ;
        cam.bottom = -halfZ;
        cam.near = near;
        cam.far = far;
        if (cam.updateProjectionMatrix) { cam.updateProjectionMatrix(); }
      }

      light.shadow.bias = bias;
      light.shadow.normalBias = normalBias;
      light.shadow.radius = radius;

      if (light.shadow.map) {
        try { light.shadow.map.dispose(); } catch (eMap) {}
        light.shadow.map = null;
      }

      if (light.target) {
        if (scene && light.target.parent !== scene) { scene.add(light.target); }
        if (light.target.updateMatrixWorld) { light.target.updateMatrixWorld(); }
      }

      return {
        light: light,
        target: light.target,
        update: function (px, pz) {
          try {
            px = (typeof px === 'number') ? px : 0;
            pz = (typeof pz === 'number') ? pz : 0;
            if (light.target) {
              light.target.position.set(px, 0, pz + aheadZ);
              if (light.target.updateMatrixWorld) { light.target.updateMatrixWorld(true); }
            }
            light.position.set(px + offX, offY, pz + offZ);
            if (light.updateMatrixWorld) { light.updateMatrixWorld(true); }
          } catch (eUpd) {}
        },
        setEnabled: function (on) { light.castShadow = !!on; },
        setMapSize: function (s) {
          try {
            s = Math.max(256, s | 0);
            if (light.shadow.mapSize && light.shadow.mapSize.set) light.shadow.mapSize.set(s, s);
            if (light.shadow.map) { light.shadow.map.dispose(); light.shadow.map = null; }
            light.shadow.needsUpdate = true;
          } catch (eMS) {}
        }
      };
    } catch (e) {
      return null;
    }
  };

  NoirV6.setShadowCasters = function (root, cast) {
    try {
      if (!root || !root.traverse) { return; }
      var on = (cast !== false);
      root.traverse(function (o) {
        if (o && o.isMesh) { o.castShadow = on; }
      });
    } catch (e) {}
  };

  NoirV6.setShadowReceivers = function (root) {
    try {
      if (!root || !root.traverse) { return; }
      root.traverse(function (o) {
        if (o && o.isMesh) { o.receiveShadow = true; }
      });
    } catch (e) {}
  };

  /* ============================================================
   *  PART 4 — NOIR COLOR GRADE PASS (display-referred, after OutputPass)
   *  r188 pipeline: RenderPass -> UnrealBloomPass -> OutputPass (ACES+sRGB)
   *  -> ColorGradePass (this) -> screen.
   * ============================================================ */

  NoirV6.ColorGradeShader = {
    name: 'NoirV6ColorGradeShader',
    uniforms: {
      'tDiffuse': { value: null },
      'uTime': { value: 0 },
      'uContrast': { value: 1.07 },
      'uShadowTint': { value: makeColor(0x061016) },
      'uHighlightTint': { value: makeColor(0xffe6c2) },
      'uVignette': { value: 0.22 },
      'uGrain': { value: 0.024 },
      'uSaturation': { value: 1.06 },
      'uCA': { value: 0.00065 },
      'uResolution': { value: new THREE.Vector2(1920, 1080) }
    },

    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),

    fragmentShader: [
      'uniform sampler2D tDiffuse;',
      'uniform float uTime;',
      'uniform float uContrast;',
      'uniform vec3 uShadowTint;',
      'uniform vec3 uHighlightTint;',
      'uniform float uVignette;',
      'uniform float uGrain;',
      'uniform float uSaturation;',
      'uniform float uCA;',
      'uniform vec2 uResolution;',
      'varying vec2 vUv;',
      '',
      'void main() {',
      '  vec2 uv = vUv;',
      '  float aspect = uResolution.x / max(uResolution.y, 1.0);',
      '  vec2 q = uv - 0.5;',
      '  q.x *= aspect;',
      '  float r2 = dot(q, q);',
      '',
      /* subtle radial chromatic aberration at edges (zero in the centre) */
      '  vec2 caOff = (uv - 0.5) * r2 * uCA * 4.0;',
      '  float caR = texture2D(tDiffuse, clamp(uv + caOff, vec2(0.001), vec2(0.999))).r;',
      '  vec4 cg = texture2D(tDiffuse, uv);',
      '  float caB = texture2D(tDiffuse, clamp(uv - caOff, vec2(0.001), vec2(0.999))).b;',
      '  vec3 g = vec3(caR, cg.g, caB);',
      '',
      /* gentle S-curve contrast around 0.42 pivot */
      '  g = clamp((g - 0.42) * uContrast + 0.42, 0.0, 1.0);',
      '  g = mix(g, g * g * (3.0 - 2.0 * g), 0.10);',
      '',
      /* split-tone: cool slate-teal shadows, warm tungsten highlights */
      '  float luma = dot(g, vec3(0.2126, 0.7152, 0.0722));',
      '  float shW = 1.0 - smoothstep(0.0, 0.42, luma);',
      '  float hiW = smoothstep(0.55, 1.0, luma);',
      '  g = mix(g, max(g, g * 0.82 + uShadowTint * 0.34), shW * 0.55);',
      '  g = mix(g, g * uHighlightTint * 1.10, hiW * 0.45);',
      '',
      /* saturation */
      '  float l2 = dot(g, vec3(0.2126, 0.7152, 0.0722));',
      '  g = mix(vec3(l2), g, uSaturation);',
      '',
      /* soft vignette */
      '  float vig = smoothstep(0.30, 0.86, length(vUv - 0.5) * 1.35);',
      '  g *= 1.0 - vig * uVignette;',
      '',
      /* fine animated film grain (24 fps), weaker in highlights + tiny dither */
      '  float gt = floor(uTime * 24.0);',
      '  float n = fract(sin(dot(gl_FragCoord.xy + vec2(gt * 17.0, gt * 31.0), vec2(12.9898, 78.233))) * 43758.5453);',
      '  float grainAmt = uGrain * (1.0 - luma * 0.65);',
      '  g += (n - 0.5) * grainAmt;',
      '  g += (fract(sin(dot(gl_FragCoord.xy, vec2(91.7, 37.3))) * 43758.5453) - 0.5) / 255.0;',
      '',
      '  gl_FragColor = vec4(clamp(g, 0.0, 1.0), 1.0);',
      '}'
    ].join('\n')
  };

  NoirV6.makeColorGradePass = function () {
    try {
      if (!hasTHREE() || !THREE.ShaderPass) { return null; }
      var p = new THREE.ShaderPass(NoirV6.ColorGradeShader);
      if (p.uniforms && p.uniforms.uTime) { p.uniforms.uTime.value = 0; }
      if (p.uniforms && p.uniforms.uResolution) { p.uniforms.uResolution.value = new THREE.Vector2(1920, 1080); }
      p.renderToScreen = true;
      return p;
    } catch (e) {
      return null;
    }
  };

  /* ============================================================
   *  PART 5 — LAYERED NIGHT HAZE (subtle drifting teal mist bands)
   * ============================================================ */

  NoirV6.makeAtmosphere = function (scene, opts) {
    try {
      if (!hasTHREE() || !scene || typeof document === 'undefined') return null;
      opts = opts || {};
      var group = new THREE.Group();
      group.name = 'NoirV6Atmosphere';
      group.userData.noirNoReflect = true;

      var cv = document.createElement('canvas');
      cv.width = 256; cv.height = 128;
      var ctx = cv.getContext('2d');
      var grd = ctx.createRadialGradient(128, 64, 4, 128, 64, 128);
      grd.addColorStop(0.0, 'rgba(78,142,158,0.55)');
      grd.addColorStop(0.45, 'rgba(46,96,112,0.26)');
      grd.addColorStop(1.0, 'rgba(16,44,56,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, 256, 128);
      var tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;

      var layers = opts.layers || [
        { x: 0, y: 4.0, z: -66, sx: 64, sy: 16, op: 0.15, speed: 0.035, phase: 0.0 },
        { x: 0, y: 8.5, z: -104, sx: 96, sy: 24, op: 0.17, speed: 0.025, phase: 1.7 },
        { x: 0, y: 13.0, z: -142, sx: 130, sy: 32, op: 0.16, speed: 0.018, phase: 3.1 },
        { x: 0, y: 2.4, z: 42, sx: 40, sy: 9, op: 0.06, speed: 0.045, phase: 4.4 }
      ];
      var sprites = [];
      for (var i = 0; i < layers.length; i++) {
        var L = layers[i];
        var mat = new THREE.SpriteMaterial({
          map: tex, color: 0x7fb6c2, transparent: true, opacity: L.op,
          blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        });
        mat.toneMapped = false;
        var sp = new THREE.Sprite(mat);
        sp.position.set(L.x, L.y, L.z);
        sp.scale.set(L.sx, L.sy, 1);
        sp.userData.baseX = L.x;
        sp.userData.phase = L.phase || 0;
        sp.userData.speed = L.speed || 0.03;
        sp.userData.baseOp = L.op;
        sp.renderOrder = 1;
        group.add(sp);
        sprites.push(sp);
      }
      scene.add(group);

      return {
        group: group,
        sprites: sprites,
        update: function (time) {
          try {
            for (var k = 0; k < sprites.length; k++) {
              var s = sprites[k];
              var u = s.userData;
              s.position.x = u.baseX + Math.sin(time * u.speed + u.phase) * 10;
              s.material.opacity = u.baseOp * (0.82 + 0.18 * Math.sin(time * u.speed * 2.3 + u.phase));
            }
          } catch (eU) {}
        },
        setEnabled: function (on) { group.visible = !!on; }
      };
    } catch (e) {
      return null;
    }
  };

  NoirV6.version = '6.0.0';

  root.NoirV6 = NoirV6;
})(typeof window !== 'undefined' ? window : this);

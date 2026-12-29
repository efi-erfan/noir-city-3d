// NOIR CITY v4 — v4-assets.js (Sybil / DeepSeek V4.1 Flash 1214)
(function (root) {
  'use strict';

  var NoirV4 = root.NoirV4 || {};
  if (typeof NoirV4.tris !== 'number' || !isFinite(NoirV4.tris)) NoirV4.tris = 0;

  var _currentScene = null;
  var _taxiSignTex = null;
  var _coneTexCache = null;
  var _poolTexCache = null;

  // =========================================================================
  // 0) v3 HELPERS (ES5)
  // =========================================================================

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  var _imul = Math.imul || function (a, b) {
    var ah = (a >>> 16) & 0xffff, al = a & 0xffff;
    var bh = (b >>> 16) & 0xffff, bl = b & 0xffff;
    return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0) | 0);
  };

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = _imul(t ^ (t >>> 15), t | 1);
      t ^= t + _imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hasTHREE() {
    return (typeof THREE !== 'undefined') && THREE !== null && typeof THREE.Box3 === 'function';
  }

  function setShadowsOff(obj) {
    if (!obj || typeof obj.traverse !== 'function') return obj;
    try {
      obj.traverse(function (o) {
        if (o) {
          o.castShadow = false;
          o.receiveShadow = false;
        }
      });
    } catch (e) {}
    return obj;
  }

  function cloneMaterials(obj, transform) {
    if (!obj || typeof obj.traverse !== 'function' || !hasTHREE()) return obj;
    var cache = {};
    function cloneOne(mat) {
      if (!mat) return mat;
      var key = mat.uuid || mat.name || ('m' + ((Math.random() * 1e9) | 0));
      if (cache[key]) return cache[key];
      var c = null;
      try { c = mat.clone(); } catch (e) { c = mat; }
      cache[key] = c;
      if (typeof transform === 'function') {
        try { transform(c, mat); } catch (e2) {}
      }
      return c;
    }
    try {
      obj.traverse(function (o) {
        if (o && o.isMesh && o.material) {
          if (Array.isArray(o.material)) {
            var arr = [];
            for (var i = 0; i < o.material.length; i++) arr.push(cloneOne(o.material[i]));
            o.material = arr;
          } else {
            o.material = cloneOne(o.material);
          }
        }
      });
    } catch (e) {}
    return obj;
  }

  function multiplyMatColor(mat, r, g, b) {
    if (!mat) return mat;
    try {
      if (mat.color && mat.color.isColor) {
        if (typeof r === 'number') mat.color.r *= r;
        if (typeof g === 'number') mat.color.g *= g;
        if (typeof b === 'number') mat.color.b *= b;
      }
    } catch (e) {}
    return mat;
  }

  function setMatProps(mat, roughness, metalness, envMapIntensity) {
    if (!mat) return mat;
    try {
      if (typeof roughness === 'number' && typeof mat.roughness === 'number') mat.roughness = roughness;
      if (typeof metalness === 'number' && typeof mat.metalness === 'number') mat.metalness = metalness;
      if (typeof envMapIntensity === 'number' && typeof mat.envMapIntensity === 'number') mat.envMapIntensity = envMapIntensity;
    } catch (e) {}
    return mat;
  }

  function countTriangles(obj) {
    var n = 0;
    if (!obj || typeof obj.traverse !== 'function') return 0;
    try {
      obj.traverse(function (o) {
        if (o && o.isMesh && o.geometry) {
          var g = o.geometry;
          var c = 0;
          if (g.index && typeof g.index.count === 'number') c = g.index.count / 3;
          else if (g.attributes && g.attributes.position && typeof g.attributes.position.count === 'number') c = g.attributes.position.count / 3;
          if (isFinite(c) && c > 0) n += Math.floor(c);
        }
      });
    } catch (e) {}
    return n;
  }

  function addTris(obj) {
    var n = countTriangles(obj);
    if (typeof NoirV4.tris !== 'number' || !isFinite(NoirV4.tris)) NoirV4.tris = 0;
    NoirV4.tris += n;
    return n;
  }

  function addToScene(obj, scene) {
    if (!obj) return obj;
    var sc = scene || _currentScene;
    if (sc && typeof sc.add === 'function') {
      try { sc.add(obj); } catch (e) {}
    }
    return obj;
  }

  function cloneSource(src) {
    if (!src) return null;
    try { return src.clone(true); } catch (e) { return null; }
  }

  function normalize(rootObj, opts) {
    if (!rootObj || !hasTHREE()) return null;
    opts = opts || {};
    try {
      rootObj.updateMatrixWorld(true);
      var box = new THREE.Box3().setFromObject(rootObj);
      var size = new THREE.Vector3();
      box.getSize(size);
      if (opts.height && opts.height > 0 && size.y > 1e-6) {
        var s = opts.height / size.y;
        rootObj.scale.multiplyScalar(s);
      }
      rootObj.rotation.y = opts.yaw || 0;
      rootObj.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(rootObj);
      var center = new THREE.Vector3();
      box.getCenter(center);
      if (opts.yaw) {
        rootObj.position.x -= center.x;
        rootObj.position.z -= center.z;
      } else {
        rootObj.position.x -= center.x;
        rootObj.position.z -= center.z;
      }
      rootObj.position.y -= box.min.y;
      rootObj.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(rootObj);
      var sz = new THREE.Vector3();
      box.getSize(sz);
      return { size: sz, box: box };
    } catch (e) {
      return null;
    }
  }

  function finalPlace(g, def) {
    if (!g || !hasTHREE()) return null;
    def = def || {};
    var sc = def.scene || _currentScene;
    try {
      g.updateMatrixWorld(true);
      var b = new THREE.Box3().setFromObject(g);
      var c = new THREE.Vector3();
      b.getCenter(c);
      g.position.x += (typeof def.x === 'number' ? def.x : 0) - c.x;
      g.position.z += (typeof def.z === 'number' ? def.z : 0) - c.z;
      g.position.y += (typeof def.y === 'number' ? def.y : 0) - b.min.y;
      g.updateMatrixWorld(true);
      addTris(g);
      if (sc && typeof sc.add === 'function') sc.add(g);
    } catch (e) {}
    return g;
  }

  function addBuildingCollider(addCollider, x0, x1, z0, z1, y0, y1) {
    if (typeof addCollider !== 'function') return null;
    var minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
    var minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
    var minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
    var box = { minX: minX, maxX: maxX, minZ: minZ, maxZ: maxZ, minY: minY, maxY: maxY, x0: minX, x1: maxX, z0: minZ, z1: maxZ, y0: minY, y1: maxY };
    try {
      if (addCollider.length >= 2) addCollider(minX, maxX, minZ, maxZ, minY, maxY);
      else addCollider(box);
    } catch (e) {}
    return box;
  }

  // =========================================================================
  // 1) BROWNSTONES
  // =========================================================================

  function placeBrownstones(src, scene, addCollider, defs) {
    if (!src || !hasTHREE()) return null;
    _currentScene = scene || _currentScene;

    var westZ = [37.6, 42.55, 47.5, 52.45, 57.4, 62.35, 67.3];
    var eastZ = [39.0, 43.95, 48.9, 53.85, 58.8, 63.75, 68.7];

    var list = defs;
    if (!list || !list.length) {
      list = [];
      var i;
      for (i = 0; i < westZ.length; i++) list.push({ x: -17.42, z: westZ[i], yaw: Math.PI / 2, side: 'west' });
      for (i = 0; i < eastZ.length; i++) list.push({ x: 17.42, z: eastZ[i], yaw: -Math.PI / 2, side: 'east' });
    }

    var groups = [];
    for (var k = 0; k < list.length; k++) {
      var def = list[k] || {};
      var x = (typeof def.x === 'number') ? def.x : ((def.side === 'east') ? 17.42 : -17.42);
      var z = (typeof def.z === 'number') ? def.z : 0;
      var yaw = (typeof def.yaw === 'number') ? def.yaw : (x > 0 ? -Math.PI / 2 : Math.PI / 2);

      var g = cloneSource(src);
      if (!g) continue;
      try {
        setShadowsOff(g);
        var m = 0.78 + ((k * 7) % 18) / 100;
        cloneMaterials(g, function (mat) {
          multiplyMatColor(mat, m, m, m);
          setMatProps(mat, 0.86, 0.0, 0.15);
        });
        normalize(g, { height: 12.05, yaw: yaw });
        g.position.x += x;
        g.position.z += z;
        g.updateMatrixWorld(true);
        addTris(g);
        if (scene && typeof scene.add === 'function') scene.add(g);
        if (x < 0) addBuildingCollider(addCollider, -27, -13.7, z - 2.55, z + 2.55, 0, 12.05);
        else addBuildingCollider(addCollider, 13.7, 27, z - 2.55, z + 2.55, 0, 12.05);
        groups.push(g);
      } catch (e) {
        try { groups.push(g); } catch (e2) {}
      }
    }
    return groups;
  }

  // =========================================================================
  // 2) FACADES (FacadeBrno)
  // =========================================================================

  function placeFacades(src, scene, defs) {
    if (!src || !hasTHREE()) return null;
    _currentScene = scene || _currentScene;

    var list = (defs && defs.length) ? defs : [
      { x: -13.90, z: -46, yaw: Math.PI / 2, height: 17.6, y: 0 },
      { x: 13.90, z: -50, yaw: -Math.PI / 2, height: 17.6, y: 0 },
      { x: -13.95, z: 12.2, yaw: Math.PI / 2, height: 17.6, y: 0 },
      { x: 13.95, z: 6.0, yaw: -Math.PI / 2, height: 17.6, y: 0 },
      { x: -14.30, z: 52.3, yaw: Math.PI / 2, height: 27.0, y: 10.6, stretchZ: 1.12 },
      { x: 14.30, z: 53.8, yaw: -Math.PI / 2, height: 27.0, y: 10.6, stretchZ: 1.12 }
    ];

    var groups = [];
    for (var i = 0; i < list.length; i++) {
      var def = list[i] || {};
      var g = cloneSource(src);
      if (!g) continue;
      try {
        setShadowsOff(g);
        cloneMaterials(g, function (mat) {
          multiplyMatColor(mat, 0.42, 0.47, 0.56);
          setMatProps(mat, 0.9, undefined, 0.12);
        });
        normalize(g, {
          height: (typeof def.height === 'number' && def.height > 0) ? def.height : 17.6,
          yaw: def.yaw || 0
        });
        if (def.stretchZ) g.scale.x *= def.stretchZ; // local X = width along the street after yaw
        finalPlace(g, def);
        groups.push(g);
      } catch (e) {
        try { groups.push(g); } catch (e2) {}
      }
    }
    return groups;
  }

  // =========================================================================
  // 3) OLD HOUSE FACADE
  // =========================================================================

  function placeOldHouses(src, scene, defs) {
    if (!src || !hasTHREE()) return null;
    _currentScene = scene || _currentScene;

    var list = (defs && defs.length) ? defs : [
      { x: -13.95, z: -10.0, yaw: Math.PI / 2, height: 6.4, y: 0.13 },
      { x: 13.95, z: -14.0, yaw: -Math.PI / 2, height: 6.4, y: 0.13 }
    ];

    var groups = [];
    for (var i = 0; i < list.length; i++) {
      var def = list[i] || {};
      var g = cloneSource(src);
      if (!g) continue;
      try {
        setShadowsOff(g);
        cloneMaterials(g, function (mat) {
          try {
            var nm = (mat.name || '').toLowerCase();
            if (nm === 'glass') {
              if (mat.color && mat.color.isColor) mat.color.setRGB(0.015, 0.02, 0.028);
              mat.transparent = true;
              mat.opacity = 0.55;
              mat.depthWrite = false;
              mat.roughness = 0.08;
              mat.metalness = 0.7;
              mat.envMapIntensity = 1.3;
            } else {
              multiplyMatColor(mat, 0.40, 0.44, 0.50);
              setMatProps(mat, 0.88, 0.0, 0.15);
            }
          } catch (e) {}
        });
        normalize(g, {
          height: (typeof def.height === 'number' && def.height > 0) ? def.height : 6.4,
          yaw: def.yaw || 0
        });
        finalPlace(g, def);
        groups.push(g);
      } catch (e) {
        try { groups.push(g); } catch (e2) {}
      }
    }
    return groups;
  }

  // =========================================================================
  // 4) NY STREET CORNER
  // =========================================================================

  function placeStreetCorner(src, scene, defs) {
    if (!src || !hasTHREE()) return null;
    _currentScene = scene || _currentScene;

    var list = (defs && defs.length) ? defs : [
      { x: 27.7, z: -8.3, yaw: 0, height: 16.0 }
    ];

    var groups = [];
    for (var i = 0; i < list.length; i++) {
      var def = list[i] || {};
      var g = cloneSource(src);
      if (!g) continue;
      try {
        setShadowsOff(g);
        cloneMaterials(g, function (mat) {
          multiplyMatColor(mat, 0.34, 0.40, 0.52);
          setMatProps(mat, 0.88, 0.0, 0.12);
        });
        normalize(g, {
          height: (typeof def.height === 'number' && def.height > 0) ? def.height : 16.0,
          yaw: def.yaw || 0
        });
        if (def.stretchX) g.scale.x *= def.stretchX;
        finalPlace(g, def);
        groups.push(g);
      } catch (e) {
        try { groups.push(g); } catch (e2) {}
      }
    }
    return groups;
  }

  // =========================================================================
  // 5) TENEMENT DOORS
  // =========================================================================

  function placeDoors(src, scene) {
    if (!src || !hasTHREE()) return null;
    _currentScene = scene || _currentScene;

    var defs = [
      { x: 12.74, y: 0.13, z: 16.2, yaw: Math.PI },
      { x: 12.74, y: 0.13, z: -4.5, yaw: Math.PI },
      { x: -12.74, y: 0.13, z: 3.5, yaw: 0 },
      { x: -12.74, y: 0.13, z: 17.5, yaw: 0 }
    ];

    var groups = [];
    for (var i = 0; i < defs.length; i++) {
      var def = defs[i];
      var g = cloneSource(src);
      if (!g) continue;
      try {
        setShadowsOff(g);
        cloneMaterials(g, function (mat) {
          multiplyMatColor(mat, 0.58, 0.55, 0.5);
          setMatProps(mat, 0.85, 0.0, 0.2);
        });
        normalize(g, { height: 3.5, yaw: def.yaw || 0 });
        finalPlace(g, def);
        groups.push(g);
      } catch (e) {
        try { groups.push(g); } catch (e2) {}
      }
    }
    return groups;
  }

  // =========================================================================
  // 6) PAINT-MASK TINT (r147 onBeforeCompile shader patch)
  // =========================================================================

  function applyPaintMaskTint(material, maskTexture, tintRGB) {
    if (!material) return material;
    tintRGB = tintRGB || [1, 1, 1];

    if (!maskTexture || typeof material.onBeforeCompile !== 'function') {
      try {
        if (material.color && material.color.isColor) material.color.setRGB(tintRGB[0], tintRGB[1], tintRGB[2]);
      } catch (e) {}
      return material;
    }

    try {
      material.onBeforeCompile = function (shader) {
        shader.uniforms.uPaintMask = { value: maskTexture };
        shader.uniforms.uPaintTint = { value: new THREE.Vector3(tintRGB[0], tintRGB[1], tintRGB[2]) };
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <common>',
          '#include <common>\n uniform sampler2D uPaintMask;\n uniform vec3 uPaintTint;'
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          '#include <map_fragment>\n float noirPm = smoothstep(0.30, 0.70, texture2D(uPaintMask, vUv).r);\n diffuseColor.rgb *= mix(vec3(1.0), uPaintTint, noirPm);'
        );
      };
      material.customProgramCacheKey = function () { return 'noirPaintMask'; };
      material.needsUpdate = true;
    } catch (e) {
      try {
        if (material.color && material.color.isColor) material.color.setRGB(tintRGB[0], tintRGB[1], tintRGB[2]);
      } catch (e2) {}
    }
    return material;
  }

  // =========================================================================
  // CAR SHARED BITS (lights, TAXI roof sign)
  // =========================================================================

  function makeLightSphere(radius, color) {
    var geo = new THREE.SphereGeometry(radius, 12, 10);
    var mat = new THREE.MeshBasicMaterial({ color: color, fog: false });
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = false;
    m.receiveShadow = false;
    return m;
  }

  function addCarLights(grp, cfg) {
    if (!grp || !hasTHREE()) return;
    try {
      var headCol = new THREE.Color(1.55, 1.15, 0.72);
      var tailCol = new THREE.Color(1.6, 0.12, 0.07);
      var hx = cfg.headX, tx = cfg.tailX;
      var hy = cfg.headY, hz = cfg.headZ;
      var ty = cfg.tailY, tz = cfg.tailZ;
      var hr = cfg.headR || 0.08, tr = cfg.tailR || 0.065;
      var a = makeLightSphere(hr, headCol); a.position.set(-hx, hy, hz); grp.add(a);
      var b = makeLightSphere(hr, headCol); b.position.set(hx, hy, hz); grp.add(b);
      var c = makeLightSphere(tr, tailCol); c.position.set(-tx, ty, tz); grp.add(c);
      var d = makeLightSphere(tr, tailCol); d.position.set(tx, ty, tz); grp.add(d);
    } catch (e) {}
  }

  function getTaxiSignTexture() {
    if (_taxiSignTex) return _taxiSignTex;
    if (!hasTHREE() || typeof document === 'undefined') return null;
    try {
      var cv = document.createElement('canvas');
      cv.width = 256; cv.height = 96;
      var ctx = cv.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#0a0906'; ctx.fillRect(0, 0, 256, 96);
      var gl = ctx.createRadialGradient(128, 48, 6, 128, 48, 140);
      gl.addColorStop(0, 'rgba(255,190,90,0.22)');
      gl.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, 256, 96);
      ctx.strokeStyle = '#ffb43c'; ctx.lineWidth = 5; ctx.strokeRect(6, 6, 244, 84);
      ctx.font = 'bold 60px Arial, Helvetica, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd27a';
      ctx.fillText('TAXI', 128, 52);
      var tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      _taxiSignTex = tex;
      return tex;
    } catch (e) { return null; }
  }

  function makeTaxiSign() {
    if (!hasTHREE()) return null;
    try {
      var grp = new THREE.Group();
      grp.name = 'TaxiSign';
      var tex = getTaxiSignTexture();
      var mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.3, 0.8), map: tex || null, fog: false, side: THREE.FrontSide });
      var geo = new THREE.PlaneGeometry(0.62, 0.20);
      var front = new THREE.Mesh(geo, mat); front.castShadow = false; front.receiveShadow = false;
      var back = new THREE.Mesh(geo, mat); back.castShadow = false; back.receiveShadow = false;
      back.rotation.y = Math.PI; back.position.z = -0.004;
      grp.add(front); grp.add(back);
      return grp;
    } catch (e) { return null; }
  }

  // =========================================================================
  // 6b) CADILLAC 1953 TAXI
  // =========================================================================

  var CADILLAC_DIMS = { halfWidth: 0.93, halfLength: 2.83, headZ: 2.80, tailZ: -2.82, headY: 0.84, tailY: 0.86, halfTrack: 0.77 };

  function buildCadillac(src, opts) {
    if (!src || !hasTHREE()) return null;
    opts = opts || {};
    var taxi = !!opts.taxi;
    var tintRGB = opts.tintRGB || (taxi ? [1.30, 0.72, 0.08] : [0.10, 0.11, 0.14]);
    var mask = opts.maskTexture || opts.taxiMaskTexture || null;

    var g = cloneSource(src);
    if (!g) return null;
    var grp = null;
    try {
      setShadowsOff(g);
      cloneMaterials(g, function (mat) {
        try {
          var useMask = !!(taxi && mask && typeof mat.onBeforeCompile === 'function');
          if (useMask) {
            applyPaintMaskTint(mat, mask, [5.2, 2.9, 0.5]);
            if (mat.color && mat.color.isColor) mat.color.setRGB(1, 1, 1);
          } else if (mat.color && mat.color.isColor) {
            mat.color.setRGB(tintRGB[0], tintRGB[1], tintRGB[2]);
          }
          setMatProps(mat, 0.38, 0.55, 0.9);
        } catch (e) {}
      });
      normalize(g, { height: 1.605, yaw: 0 });
      grp = new THREE.Group();
      grp.name = taxi ? 'Cadillac53_Taxi' : 'Cadillac53';
      grp.add(g);
      addCarLights(grp, { headX: 0.77, tailX: 0.72, headY: 0.84, headZ: 2.80, tailY: 0.86, tailZ: -2.82, headR: 0.085, tailR: 0.07 });
      if (taxi) {
        var sign = makeTaxiSign();
        if (sign) { sign.position.set(0, 1.72, -0.30); grp.add(sign); }
      }
      grp.userData.dims = { halfWidth: 0.93, halfLength: 2.83, headZ: 2.80, tailZ: -2.82, headY: 0.84, tailY: 0.86, halfTrack: 0.77 };
      addTris(g);
      return grp;
    } catch (e) { return grp || g; }
  }

  // =========================================================================
  // 7) CORD 812
  // =========================================================================

  function buildCord(src, opts) {
    if (!src || !hasTHREE()) return null;
    opts = opts || {};
    var taxi = !!opts.taxi;
    var tintRGB = opts.tintRGB || null;

    var g = cloneSource(src);
    if (!g) return null;
    var grp = null;
    try {
      setShadowsOff(g);
      cloneMaterials(g, function (mat) {
        try {
          var nm = (mat.name || '').toLowerCase();
          if (nm === 'red_paint') {
            if (mat.color && mat.color.isColor) {
              if (taxi) mat.color.setRGB(1.30, 0.72, 0.08);
              else mat.color.setRGB(0.42, 0.035, 0.04);
            }
            mat.roughness = 0.35; mat.metalness = 0.15; mat.envMapIntensity = 0.9;
            return;
          }
          if (nm === 'glass') {
            mat.transmission = 0;
            mat.transparent = true;
            mat.opacity = 0.42;
            mat.depthWrite = false;
            if (mat.color && mat.color.isColor) mat.color.setRGB(0.012, 0.018, 0.025);
            mat.roughness = 0.08; mat.metalness = 0.65; mat.envMapIntensity = 1.3;
            return;
          }
          if (nm === 'chrome_main') {
            if (mat.color && mat.color.isColor) mat.color.setRGB(1, 1, 1);
            mat.metalness = 1.0; mat.roughness = 0.22; mat.envMapIntensity = 1.25;
            return;
          }
          if (nm === 'tyre' || nm.indexOf('black') === 0) {
            mat.roughness = 0.9; mat.metalness = 0.0; mat.envMapIntensity = 0.2;
            return;
          }
          if (nm.indexOf('leather') === 0 || nm.indexOf('seat') === 0) {
            mat.roughness = 0.7; mat.envMapIntensity = 0.3;
            return;
          }
          if (nm.indexOf('tail_light') === 0 || nm.indexOf('tail_llight') === 0) {
            if (mat.emissive && mat.emissive.isColor) mat.emissive.setRGB(0.6, 0.05, 0.03);
            mat.emissiveIntensity = 0.9; mat.envMapIntensity = 0.6;
            return;
          }
          if (typeof mat.envMapIntensity === 'number') mat.envMapIntensity = 0.8;
          if (typeof mat.roughness === 'number') mat.roughness = Math.max(mat.roughness, 0.4);
        } catch (e) {}
      });
      normalize(g, { height: 1.66, yaw: 0 });
      grp = new THREE.Group();
      grp.name = taxi ? 'Cord812_Taxi' : 'Cord812';
      grp.add(g);
      addCarLights(grp, { headX: 0.66, tailX: 0.70, headY: 0.88, headZ: 2.30, tailY: 0.90, tailZ: -2.24, headR: 0.075, tailR: 0.06 });
      if (taxi) {
        var sign = makeTaxiSign();
        if (sign) { sign.position.set(0, 1.62, -0.15); grp.add(sign); }
      }
      grp.userData.dims = { halfWidth: 0.96, halfLength: 2.37, headZ: 2.30, tailZ: -2.24, headY: 0.88, tailY: 0.90, halfTrack: 0.68 };
      addTris(g);
      return grp;
    } catch (e) { return grp || g; }
  }

  // =========================================================================
  // 8) FORD MODEL A
  // =========================================================================

  function buildFordA(src, opts) {
    if (!src || !hasTHREE()) return null;
    opts = opts || {};
    var taxi = !!opts.taxi;

    var g = cloneSource(src);
    if (!g) return null;
    var grp = null;
    try {
      setShadowsOff(g);
      cloneMaterials(g, function (mat) {
        try {
          var nm = (mat.name || '').toLowerCase();
          if (nm === 'body_1') {
            if (mat.color && mat.color.isColor) {
              if (taxi) mat.color.setRGB(1.30, 0.74, 0.08);
              else mat.color.setRGB(0.55, 0.05, 0.055);
            }
            mat.roughness = 0.32; mat.metalness = 0.2; mat.envMapIntensity = 0.85;
            return;
          }
          if (nm === 'body_2') { mat.roughness = 0.32; mat.metalness = 0.2; mat.envMapIntensity = 0.85; return; }
          if (nm === 'glass') {
            mat.transparent = true; mat.opacity = 0.45; mat.depthWrite = false;
            if (mat.color && mat.color.isColor) mat.color.setRGB(0.012, 0.018, 0.025);
            mat.roughness = 0.08; mat.metalness = 0.6; mat.envMapIntensity = 1.3;
            return;
          }
          if (nm === 'metal' || nm === 'headlight_metal') { mat.metalness = 0.95; mat.roughness = 0.25; mat.envMapIntensity = 1.2; return; }
          if (nm === 'tyre') { mat.roughness = 0.9; mat.metalness = 0.0; mat.envMapIntensity = 0.2; return; }
          if (nm === 'white_wall') {
            if (mat.color && mat.color.isColor) mat.color.setRGB(0.75, 0.66, 0.55);
            mat.envMapIntensity = 0.6;
            return;
          }
          if (nm === 'spokes') {
            if (mat.color && mat.color.isColor) mat.color.setRGB(0.8, 0.52, 0.22);
            mat.roughness = 0.3; mat.metalness = 0.6; mat.envMapIntensity = 0.9;
            return;
          }
          if (nm === 'tail_llight_red' || nm === 'tail_light_red') {
            if (mat.emissive && mat.emissive.isColor) mat.emissive.setRGB(0.6, 0.05, 0.03);
            mat.emissiveIntensity = 0.9; mat.envMapIntensity = 0.6;
            return;
          }
          if (nm === 'headlight_glass') {
            if (mat.emissive && mat.emissive.isColor) mat.emissive.setRGB(1.2, 0.9, 0.55);
            mat.emissiveIntensity = 1.2; mat.transparent = true; mat.opacity = 0.85; mat.envMapIntensity = 1.0;
            return;
          }
          if (typeof mat.envMapIntensity === 'number') mat.envMapIntensity = 0.8;
        } catch (e) {}
      });
      normalize(g, { height: 1.85, yaw: 0 });
      grp = new THREE.Group();
      grp.name = taxi ? 'FordModelA_Taxi' : 'FordModelA';
      grp.add(g);
      addCarLights(grp, { headX: 0.62, tailX: 0.58, headY: 0.82, headZ: 1.82, tailY: 0.88, tailZ: -1.82, headR: 0.07, tailR: 0.055 });
      if (taxi) {
        var sign = makeTaxiSign();
        if (sign) { sign.position.set(0, 1.70, -0.55); grp.add(sign); }
      }
      grp.userData.dims = { halfWidth: 0.90, halfLength: 1.88, headZ: 1.82, tailZ: -1.82, headY: 0.82, tailY: 0.88, halfTrack: 0.60 };
      addTris(g);
      return grp;
    } catch (e) { return grp || g; }
  }

  // =========================================================================
  // 9) R142 SUBWAY — PROCEDURAL WINDOW TEXTURES
  // =========================================================================

  function makeSubwayWindowTextures(count) {
    var out = [];
    if (!hasTHREE() || typeof document === 'undefined') return out;
    var n = (typeof count === 'number' && count > 0) ? Math.floor(count) : 6;
    var W = 512, H = 256;

    for (var idx = 0; idx < n; idx++) {
      try {
        var cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        var ctx = cv.getContext('2d');
        if (!ctx) continue;
        var rnd = mulberry32(9100 + idx * 77);
        var bright = 0.85 + rnd() * 0.30; // 0.85 .. 1.15

        // --- dark interior base gradient
        var bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0.00, '#2c1e0e');
        bg.addColorStop(0.18, '#1e160b');
        bg.addColorStop(0.45, '#12100d');
        bg.addColorStop(0.72, '#0a0c0d');
        bg.addColorStop(1.00, '#05080a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // --- warm ceiling light glow (bright warm band near top, fading down)
        var glow = ctx.createLinearGradient(0, 0, 0, 196);
        glow.addColorStop(0.00, 'rgba(217,160,74,' + (0.92 * bright).toFixed(3) + ')');
        glow.addColorStop(0.12, 'rgba(214,155,70,' + (0.70 * bright).toFixed(3) + ')');
        glow.addColorStop(0.38, 'rgba(150,102,48,' + (0.30 * bright).toFixed(3) + ')');
        glow.addColorStop(0.70, 'rgba(70,52,32,' + (0.12 * bright).toFixed(3) + ')');
        glow.addColorStop(1.00, 'rgba(20,18,14,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, 196);

        // --- subtle vertical warm light pools (ceiling fixtures)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var pools = 2 + Math.floor(rnd() * 2);
        for (var p = 0; p < pools; p++) {
          var px = 60 + rnd() * (W - 120);
          var pg = ctx.createRadialGradient(px, 26, 4, px, 26, 150);
          pg.addColorStop(0, 'rgba(255,190,105,' + (0.16 * bright).toFixed(3) + ')');
          pg.addColorStop(0.5, 'rgba(180,120,60,' + (0.07 * bright).toFixed(3) + ')');
          pg.addColorStop(1, 'rgba(60,40,20,0)');
          ctx.fillStyle = pg;
          ctx.fillRect(px - 150, 0, 300, 200);
        }
        ctx.restore();

        // --- small bright ceiling light dots + reflector rectangles
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var dots = 3 + Math.floor(rnd() * 3);
        for (var d = 0; d < dots; d++) {
          var dx = 50 + rnd() * (W - 100);
          var dy = 12 + rnd() * 14;
          var dr = 3 + rnd() * 3;
          var dg = ctx.createRadialGradient(dx, dy, 0, dx, dy, dr * 4.5);
          dg.addColorStop(0, 'rgba(255,240,210,' + (0.95 * bright).toFixed(3) + ')');
          dg.addColorStop(0.35, 'rgba(255,210,140,' + (0.55 * bright).toFixed(3) + ')');
          dg.addColorStop(1, 'rgba(255,180,90,0)');
          ctx.fillStyle = dg;
          ctx.beginPath(); ctx.arc(dx, dy, dr * 4.5, 0, Math.PI * 2); ctx.fill();
        }
        var refl = 2 + Math.floor(rnd() * 2);
        for (var r = 0; r < refl; r++) {
          var rx = 40 + rnd() * (W - 140);
          var ry = 30 + rnd() * 8;
          ctx.fillStyle = 'rgba(255,232,190,' + (0.35 * bright).toFixed(3) + ')';
          ctx.fillRect(rx, ry, 36 + rnd() * 30, 4);
        }
        ctx.restore();

        // --- 3-4 hanging strap loops
        var straps = 3 + Math.floor(rnd() * 2);
        ctx.lineCap = 'round';
        for (var s = 0; s < straps; s++) {
          var sx = 46 + (s + 0.2 + rnd() * 0.6) * ((W - 92) / straps);
          var slen = 30 + rnd() * 26;
          var sy = 16;
          ctx.strokeStyle = 'rgba(196,196,186,' + (0.42 + rnd() * 0.18).toFixed(3) + ')';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(sx - 6, sy);
          ctx.lineTo(sx - 6, sy + slen);
          ctx.quadraticCurveTo(sx - 6, sy + slen + 9, sx, sy + slen + 9);
          ctx.quadraticCurveTo(sx + 6, sy + slen + 9, sx + 6, sy + slen);
          ctx.lineTo(sx + 6, sy);
          ctx.stroke();
        }
        ctx.lineCap = 'butt';

        // --- 2-3 seated/standing passenger head+shoulder silhouettes
        var pax = 2 + Math.floor(rnd() * 2);
        for (var q = 0; q < pax; q++) {
          var hx = 60 + (q + 0.25 + rnd() * 0.5) * ((W - 120) / pax);
          var hr = 13 + rnd() * 7;
          var hy = 118 + rnd() * 34;
          ctx.fillStyle = 'rgba(5,6,8,' + (0.82 + rnd() * 0.12).toFixed(3) + ')';
          ctx.save();
          ctx.translate(hx, hy + hr * 2.1);
          ctx.scale(1, 0.55);
          ctx.beginPath(); ctx.arc(0, 0, hr * 2.4, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(hx - hr * 0.35, hy + hr * 0.7, hr * 0.7, hr * 0.9);
          ctx.strokeStyle = 'rgba(230,170,90,' + (0.16 + rnd() * 0.12).toFixed(3) + ')';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(hx, hy, hr - 1, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        }

        // --- 2 dark vertical mullions -> 3 panes
        var mw = 9;
        var mxs = [Math.round(W / 3) - 4, Math.round(2 * W / 3) - 4];
        for (var mm = 0; mm < mxs.length; mm++) {
          var mx = mxs[mm];
          var mg = ctx.createLinearGradient(mx - 2, 0, mx + mw + 2, 0);
          mg.addColorStop(0, 'rgba(0,0,0,0)');
          mg.addColorStop(0.25, 'rgba(8,8,10,0.92)');
          mg.addColorStop(0.75, 'rgba(8,8,10,0.92)');
          mg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = mg;
          ctx.fillRect(mx - 2, 0, mw + 4, H);
          ctx.fillStyle = 'rgba(150,120,80,0.10)';
          ctx.fillRect(mx + mw, 0, 1.5, H);
        }

        // --- top frame rail + bottom frame
        ctx.fillStyle = '#07070a'; ctx.fillRect(0, 0, W, 10);
        var railHi = ctx.createLinearGradient(0, 10, 0, 16);
        railHi.addColorStop(0, 'rgba(190,150,95,0.30)');
        railHi.addColorStop(1, 'rgba(190,150,95,0)');
        ctx.fillStyle = railHi; ctx.fillRect(0, 10, W, 6);
        ctx.fillStyle = '#050608'; ctx.fillRect(0, H - 8, W, 8);

        // --- faint diagonal glass streak reflections
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var streaks = 3 + Math.floor(rnd() * 3);
        for (var st = 0; st < streaks; st++) {
          var sxp = -80 + rnd() * (W + 80);
          var sw = 8 + rnd() * 14;
          var sa = 0.05 + rnd() * 0.05;
          var bend = 110 + rnd() * 70;
          for (var kk = 0; kk < 3; kk++) {
            ctx.strokeStyle = 'rgba(170,215,225,' + (sa / (1 + kk * 1.6)).toFixed(3) + ')';
            ctx.lineWidth = sw * (1 + kk * 0.9);
            ctx.beginPath(); ctx.moveTo(sxp, -20); ctx.lineTo(sxp + bend, H + 20); ctx.stroke();
          }
        }
        ctx.restore();

        // --- dark tinted edges + corner vignette
        var vg = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 330);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(0.55, 'rgba(0,0,0,0.16)');
        vg.addColorStop(1, 'rgba(0,0,0,0.78)');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
        var egL = ctx.createLinearGradient(0, 0, 46, 0);
        egL.addColorStop(0, 'rgba(0,0,0,0.72)'); egL.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = egL; ctx.fillRect(0, 0, 46, H);
        var egR = ctx.createLinearGradient(W, 0, W - 46, 0);
        egR.addColorStop(0, 'rgba(0,0,0,0.72)'); egR.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = egR; ctx.fillRect(W - 46, 0, 46, H);
        var egB = ctx.createLinearGradient(0, H, 0, H - 34);
        egB.addColorStop(0, 'rgba(0,0,0,0.75)'); egB.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = egB; ctx.fillRect(0, H - 34, W, 34);

        // --- subtle film grain noise
        try {
          var img = ctx.getImageData(0, 0, W, H);
          var data = img.data;
          for (var i2 = 0; i2 < data.length; i2 += 4) {
            var nz = (rnd() - 0.5) * 16;
            var r0 = data[i2] + nz;
            var g0 = data[i2 + 1] + nz;
            var b0 = data[i2 + 2] + nz;
            data[i2] = r0 < 0 ? 0 : (r0 > 255 ? 255 : r0);
            data[i2 + 1] = g0 < 0 ? 0 : (g0 > 255 ? 255 : g0);
            data[i2 + 2] = b0 < 0 ? 0 : (b0 > 255 ? 255 : b0);
          }
          ctx.putImageData(img, 0, 0);
        } catch (eGrain) {}

        var tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;
        out.push(tex);
      } catch (e) {}
    }
    return out;
  }

  // =========================================================================
  // 9b) R142 SUBWAY CAR
  // =========================================================================

  function buildSubwayCar(src, windowTextures) {
    if (!src || !hasTHREE()) return null;
    var g = cloneSource(src);
    if (!g) return null;
    var carGroup = null;
    try {
      setShadowsOff(g);
      cloneMaterials(g, function (mat) {
        try {
          var nm = mat.name || '';
          if (nm === 'Train' || nm === 'train') {
            mat.emissiveIntensity = 1.6;
            mat.envMapIntensity = 0.45;
            multiplyMatColor(mat, 0.72, 0.72, 0.72);
          } else {
            multiplyMatColor(mat, 0.55, 0.58, 0.62);
            if (typeof mat.envMapIntensity === 'number') mat.envMapIntensity = 0.5;
            if (typeof mat.roughness === 'number') mat.roughness = Math.max(mat.roughness, 0.35);
          }
        } catch (e) {}
      });
      normalize(g, { height: 3.526, yaw: 0 });
      carGroup = new THREE.Group();
      carGroup.name = 'R142_Car';
      carGroup.add(g);

      var texs = windowTextures;
      if (!texs || !texs.length) texs = makeSubwayWindowTextures(6);
      var n = texs ? texs.length : 0;
      var zs = [-4.75, -0.10, 4.55];
      var wgeo = new THREE.PlaneGeometry(1.55, 0.62);
      var idx = 0;
      for (var side = 0; side < 2; side++) {
        var sx = side === 0 ? 1.435 : -1.435;
        var ry = side === 0 ? Math.PI / 2 : -Math.PI / 2;
        for (var k = 0; k < zs.length; k++) {
          if (!n) break;
          var tex = texs[idx % n];
          var wmat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.12, 1.02, 0.92), side: THREE.DoubleSide });
          var quad = new THREE.Mesh(wgeo, wmat);
          quad.position.set(sx, 2.28, zs[k]);
          quad.rotation.y = ry;
          quad.castShadow = false;
          quad.receiveShadow = false;
          carGroup.add(quad);
          idx++;
        }
      }
      addTris(g);
      return carGroup;
    } catch (e) { return carGroup || g; }
  }

  // =========================================================================
  // 9c) R142 TRAIN (3 cars + head/tail sprites)
  // =========================================================================

  function buildTrain(src, haloTexture) {
    if (!src || !hasTHREE()) return null;
    var group = new THREE.Group();
    group.name = 'R142_Train';
    try {
      var winTex = makeSubwayWindowTextures(6);
      var offsets = [-19.6, 0, 19.6];
      for (var i = 0; i < offsets.length; i++) {
        var car = buildSubwayCar(src, winTex);
        if (car) {
          car.position.set(offsets[i], 0, 0);
          car.rotation.y = Math.PI / 2;
          group.add(car);
        }
      }
      var headMat = new THREE.SpriteMaterial({ map: haloTexture || null, color: new THREE.Color(2.2, 1.6, 0.9), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true });
      var tailMat = new THREE.SpriteMaterial({ map: haloTexture || null, color: new THREE.Color(2.2, 0.15, 0.08), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true });
      var sp;
      sp = new THREE.Sprite(headMat); sp.position.set(29.6, 1.15, 0.75); sp.scale.set(1.5, 1.5, 1); group.add(sp);
      sp = new THREE.Sprite(headMat); sp.position.set(29.6, 1.15, -0.75); sp.scale.set(1.5, 1.5, 1); group.add(sp);
      sp = new THREE.Sprite(tailMat); sp.position.set(-29.6, 1.15, 0.75); sp.scale.set(1.2, 1.2, 1); group.add(sp);
      sp = new THREE.Sprite(tailMat); sp.position.set(-29.6, 1.15, -0.75); sp.scale.set(1.2, 1.2, 1); group.add(sp);
    } catch (e) {}
    return { group: group, spacing: 19.6, halfLength: 29.3, carHalfLength: 9.76, CAR_WINDOWS_Z: [-4.75, -0.10, 4.55] };
  }

  // =========================================================================
  // 10) UMBRELLA PERSON
  // =========================================================================

  function buildPerson(src, opts) {
    if (!src || !hasTHREE()) return null;
    opts = opts || {};
    var g = cloneSource(src);
    if (!g) return null;
    try {
      setShadowsOff(g);
      normalize(g, { height: 2.05, yaw: opts.yaw || 0 });
      var shared = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.035, 0.045, 0.055), roughness: 0.30, metalness: 0.05, envMapIntensity: 1.4 });
      shared.name = 'NoirPerson';
      g.traverse(function (o) {
        if (o && o.isMesh) { o.material = shared; o.castShadow = false; o.receiveShadow = false; }
      });
      addTris(g);
      return g;
    } catch (e) { return g; }
  }

  // =========================================================================
  // 11) VOLUMETRIC LAMP CONE + SOFT POOL TEXTURES (no hard edges)
  // =========================================================================

  function makeFeatheredConeTexture() {
    if (_coneTexCache) return _coneTexCache;
    if (!hasTHREE() || typeof document === 'undefined') return null;
    try {
      var W = 128, H = 256;
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      if (!ctx) return null;
      var img = ctx.createImageData(W, H);
      var data = img.data;
      function sstep(e0, e1, x) {
        var t = (x - e0) / (e1 - e0);
        if (t < 0) t = 0; else if (t > 1) t = 1;
        return t * t * (3 - 2 * t);
      }
      for (var y = 0; y < H; y++) {
        var v = (y + 0.5) / H; // 0 top (apex at lamp) .. 1 bottom
        var vt = 1 - v;
        var vert = Math.pow(vt, 0.95) * sstep(0.0, 0.16, vt);
        for (var x = 0; x < W; x++) {
          var u = (x + 0.5) / W;
          var dx = (u - 0.5) * 2;
          var adx = Math.abs(dx);
          var gauss = Math.exp(-(dx * dx) / (2 * 0.36 * 0.36));
          var edge = sstep(1.0, 0.62, adx);
          var hx = gauss * edge;
          var cdy = (v - 0.05) / 0.16;
          var core = Math.exp(-(dx * dx * 2.6 + cdy * cdy));
          var a = 0.55 * vert * hx + 0.10 * core * hx;
          if (a > 1) a = 1; if (a < 0) a = 0;
          var warm = vt * 0.55 + core * 0.85;
          if (warm > 1) warm = 1; if (warm < 0) warm = 0;
          var o = (y * W + x) * 4;
          data[o] = 255;
          data[o + 1] = Math.round(176 + 40 * warm);
          data[o + 2] = Math.round(92 + 56 * warm);
          data[o + 3] = Math.round(a * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
      var tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      _coneTexCache = tex;
      return tex;
    } catch (e) { return null; }
  }

  function makeSoftPoolTexture() {
    if (_poolTexCache) return _poolTexCache;
    if (!hasTHREE() || typeof document === 'undefined') return null;
    try {
      var W = 256, H = 256;
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      if (!ctx) return null;
      var img = ctx.createImageData(W, H);
      var data = img.data;
      for (var y = 0; y < H; y++) {
        var dy = ((y + 0.5) / H - 0.5) * 2;
        for (var x = 0; x < W; x++) {
          var dx = ((x + 0.5) / W - 0.5) * 2;
          var d2 = dx * dx * 1.9 + dy * dy * 3.4;
          var a = Math.exp(-d2);
          var ex = 1 - dx * dx; if (ex < 0) ex = 0;
          var ey = 1 - dy * dy; if (ey < 0) ey = 0;
          a *= Math.sqrt(ex) * Math.sqrt(ey);
          a *= 0.92;
          if (a < 0) a = 0; if (a > 1) a = 1;
          var warm = Math.pow(a, 0.55);
          var o = (y * W + x) * 4;
          data[o] = 255;
          data[o + 1] = Math.round(150 + 60 * warm);
          data[o + 2] = Math.round(70 + 62 * warm);
          data[o + 3] = Math.round(a * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
      var tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      _poolTexCache = tex;
      return tex;
    } catch (e) { return null; }
  }

  // =========================================================================
  // 12) PATHS, LIST, EXPORTS
  // =========================================================================

  NoirV4.paths = {
    Brownstone: 'assets/models/Brownstone_mr.glb',
    FacadeBrno: 'assets/models/FacadeBrno_mr.glb',
    OldHouseFacade: 'assets/models/OldHouseFacade.glb',
    NYStreetCorner: 'assets/models/NYStreetCorner.glb',
    TenementDoors: 'assets/models/TenementDoors.glb',
    Cadillac53: 'assets/models/Cadillac53_opaque.glb',
    Cord812: 'assets/models/Cord812.glb',
    FordModelA: 'assets/models/FordModelA.glb',
    R142: 'assets/models/R142.glb',
    UmbrellaPerson: 'assets/models/UmbrellaPerson.glb'
  };
  NoirV4.list = ['Brownstone', 'FacadeBrno', 'OldHouseFacade', 'NYStreetCorner', 'TenementDoors', 'Cadillac53', 'Cord812', 'FordModelA', 'R142', 'UmbrellaPerson'];
  NoirV4.CAR_WINDOWS_Z = [-4.75, -0.10, 4.55];
  NoirV4.CADILLAC_DIMS = { halfWidth: 0.93, halfLength: 2.83, headZ: 2.80, tailZ: -2.82, headY: 0.84, tailY: 0.86, halfTrack: 0.77 };

  NoirV4.clamp = clamp;
  NoirV4.mulberry32 = mulberry32;
  NoirV4.hasTHREE = hasTHREE;
  NoirV4.setShadowsOff = setShadowsOff;
  NoirV4.cloneMaterials = cloneMaterials;
  NoirV4.multiplyMatColor = multiplyMatColor;
  NoirV4.setMatProps = setMatProps;
  NoirV4.countTriangles = countTriangles;
  NoirV4.addTris = addTris;
  NoirV4.addToScene = addToScene;
  NoirV4.cloneSource = cloneSource;
  NoirV4.normalize = normalize;
  NoirV4.finalPlace = finalPlace;
  NoirV4.addBuildingCollider = addBuildingCollider;
  NoirV4.placeBrownstones = placeBrownstones;
  NoirV4.placeFacades = placeFacades;
  NoirV4.placeOldHouses = placeOldHouses;
  NoirV4.placeStreetCorner = placeStreetCorner;
  NoirV4.placeDoors = placeDoors;
  NoirV4.buildCadillac = buildCadillac;
  NoirV4.buildCord = buildCord;
  NoirV4.buildFordA = buildFordA;
  NoirV4.buildSubwayCar = buildSubwayCar;
  NoirV4.buildTrain = buildTrain;
  NoirV4.buildPerson = buildPerson;
  NoirV4.makeSubwayWindowTextures = makeSubwayWindowTextures;
  NoirV4.makeFeatheredConeTexture = makeFeatheredConeTexture;
  NoirV4.makeSoftPoolTexture = makeSoftPoolTexture;
  NoirV4.applyPaintMaskTint = applyPaintMaskTint;

  NoirV4.ready = true;
  root.NoirV4 = NoirV4;

})(typeof window !== 'undefined' ? window : this);
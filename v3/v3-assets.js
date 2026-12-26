(function (root) {
  'use strict';

  var NoirV3 = root.NoirV3 || {};
  if (typeof NoirV3.tris !== 'number' || !isFinite(NoirV3.tris)) {
    NoirV3.tris = 0;
  }

  var MODEL_KEYS = [
    'Brownstone',
    'FacadeBrno',
    'TenementDoors',
    'Cadillac53',
    'R142',
    'UmbrellaPerson'
  ];

  var CADILLAC_DIMS = {
    halfWidth: 0.93,
    halfLength: 2.83,
    headZ: 2.80,
    tailZ: -2.82
  };

  var CAR_WINDOWS_Z = [-4.75, -0.10, 4.55];

  function hasTHREE() {
    return typeof THREE !== 'undefined' && THREE !== null;
  }

  function setShadowsOff(obj) {
    if (!obj || typeof obj.traverse !== 'function') return;
    obj.traverse(function (child) {
      if (child && (child.isMesh || child.isSprite)) {
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });
  }

  function cloneMaterials(obj, transform) {
    if (!obj || typeof obj.traverse !== 'function') return;

    var originals = [];
    var clones = [];

    function getClone(mat) {
      if (!mat) return mat;

      var idx = originals.indexOf(mat);
      if (idx !== -1) return clones[idx];

      var cloned = (typeof mat.clone === 'function') ? mat.clone() : mat;
      originals.push(mat);
      clones.push(cloned);

      if (typeof transform === 'function') {
        transform(cloned, mat);
      }
      return cloned;
    }

    obj.traverse(function (child) {
      if (!child || !child.isMesh || !child.material) return;

      if (Array.isArray(child.material)) {
        var arr = [];
        for (var i = 0; i < child.material.length; i++) {
          arr.push(getClone(child.material[i]));
        }
        child.material = arr;
      } else {
        child.material = getClone(child.material);
      }
    });
  }

  function multiplyMatColor(mat, r, g, b) {
    if (!mat || !mat.color) return;
    if (typeof mat.color.r === 'number') mat.color.r *= r;
    if (typeof mat.color.g === 'number') mat.color.g *= g;
    if (typeof mat.color.b === 'number') mat.color.b *= b;
  }

  function setMatProps(mat, roughness, metalness, envMapIntensity) {
    if (!mat) return;
    if (typeof roughness === 'number' && isFinite(roughness)) {
      mat.roughness = roughness;
    }
    if (typeof metalness === 'number' && isFinite(metalness)) {
      mat.metalness = metalness;
    }
    if (typeof envMapIntensity === 'number' && isFinite(envMapIntensity)) {
      mat.envMapIntensity = envMapIntensity;
    }
  }

  function countTriangles(obj) {
    var total = 0;
    if (!obj || typeof obj.traverse !== 'function') return 0;

    obj.traverse(function (child) {
      if (!child || !child.isMesh || !child.geometry) return;

      var geom = child.geometry;
      var tris = 0;

      if (geom.index && typeof geom.index.count === 'number') {
        tris = geom.index.count / 3;
      } else if (
        geom.attributes &&
        geom.attributes.position &&
        typeof geom.attributes.position.count === 'number'
      ) {
        tris = geom.attributes.position.count / 3;
      }

      tris = Math.floor(tris);

      if (child.isInstancedMesh && typeof child.count === 'number') {
        tris *= child.count;
      }

      total += tris;
    });

    return total;
  }

  function addTris(obj) {
    var n = countTriangles(obj);
    if (typeof NoirV3.tris !== 'number' || !isFinite(NoirV3.tris)) {
      NoirV3.tris = 0;
    }
    NoirV3.tris += n;
    return n;
  }

  function addToScene(scene, obj) {
    if (scene && typeof scene.add === 'function' && obj) {
      scene.add(obj);
    }
  }

  function addBuildingCollider(fn, minX, maxX, minZ, maxZ, minY, maxY) {
    if (typeof fn !== 'function') return;

    var box = {
      minX: minX,
      maxX: maxX,
      minZ: minZ,
      maxZ: maxZ,
      minY: minY,
      maxY: maxY,
      x: minX,
      z: minZ,
      w: maxX - minX,
      d: maxZ - minZ
    };

    if (hasTHREE()) {
      box.min = new THREE.Vector3(minX, minY, minZ);
      box.max = new THREE.Vector3(maxX, maxY, maxZ);
    }

    try {
      if (fn.length >= 4) {
        fn(minX, maxX, minZ, maxZ, minY, maxY);
      } else if (fn.length === 2) {
        fn(box.min || box, box.max || box);
      } else {
        fn(box);
      }
    } catch (e) {
      // Ignore collider callback errors.
    }
  }

  function normalize(rootObj, opts) {
    if (!rootObj || !hasTHREE()) return null;

    opts = opts || {};

    var height =
      typeof opts.height === 'number' && isFinite(opts.height) && opts.height > 0
        ? opts.height
        : null;

    var yaw =
      typeof opts.yaw === 'number' && isFinite(opts.yaw)
        ? opts.yaw
        : 0;

    try {
      rootObj.updateMatrixWorld(true);

      var box = new THREE.Box3().setFromObject(rootObj);
      if (box.isEmpty()) return null;

      var size = box.getSize(new THREE.Vector3());

      if (height !== null && size.y > 0) {
        var scale = height / size.y;
        if (isFinite(scale) && scale > 0) {
          rootObj.scale.multiplyScalar(scale);
        }
      }

      rootObj.rotation.y = yaw;
      rootObj.updateMatrixWorld(true);

      box = new THREE.Box3().setFromObject(rootObj);
      if (box.isEmpty()) return null;

      var center = box.getCenter(new THREE.Vector3());

      rootObj.position.x -= center.x;
      rootObj.position.z -= center.z;
      rootObj.position.y -= box.min.y;

      rootObj.updateMatrixWorld(true);

      box = new THREE.Box3().setFromObject(rootObj);
      var finalSize = box.getSize(new THREE.Vector3());

      return {
        size: finalSize,
        box: box
      };
    } catch (e) {
      return null;
    }
  }

  function cloneSource(src) {
    if (!src || typeof src.clone !== 'function') return null;
    try {
      return src.clone(true);
    } catch (e) {
      return null;
    }
  }

  function makeBrownstone(src, x, z, yaw, index) {
    var g = cloneSource(src);
    if (!g) return null;

    setShadowsOff(g);

    var mult = 0.78 + (((index * 7) % 18) / 100);

    cloneMaterials(g, function (mat) {
      multiplyMatColor(mat, mult, mult, mult);
      setMatProps(mat, 0.86, 0.0, 0.15);
    });

    var res = normalize(g, { height: 12.05, yaw: yaw });
    if (!res) return null;

    g.position.x += x;
    g.position.z += z;
    g.updateMatrixWorld(true);

    addTris(g);
    return g;
  }

  function placeBrownstones(src, scene, addCollider) {
    if (!src || !hasTHREE()) return null;

    try {
      var groups = [];
      /* NOTE (integration fix): the Brownstone bbox includes a 9.28 x 12.86 m ground slab
         while the brick building itself is 4.9 m wide x 10.7 m deep: its main front wall sits at
         local z = +3.57 (the stoop steps protrude to +4.89, the slab to +6.43). Fronts must sit on
         x = +-13.85, so centre x = +- (13.85 + 3.57) = +-17.42 and the 5 rowhouses per side are
         spaced 4.95 m apart. y = 0 keeps the slab buried in the 0.15 m sidewalk. */
      var westZ = [37.6, 42.55, 47.5, 52.45, 57.4];
      var eastZ = [39.0, 43.95, 48.9, 53.85, 58.8];
      var index = 0;
      var i;

      for (i = 0; i < westZ.length; i++) {
        var gw = makeBrownstone(src, -17.42, westZ[i], Math.PI / 2, index);
        if (gw) {
          groups.push(gw);
          addToScene(scene, gw);
          addBuildingCollider(
            addCollider,
            -27,
            -13.7,
            westZ[i] - 2.55,
            westZ[i] + 2.55,
            0,
            12.05
          );
        }
        index++;
      }

      for (i = 0; i < eastZ.length; i++) {
        var ge = makeBrownstone(src, 17.42, eastZ[i], -Math.PI / 2, index);
        if (ge) {
          groups.push(ge);
          addToScene(scene, ge);
          addBuildingCollider(
            addCollider,
            13.7,
            27,
            eastZ[i] - 2.55,
            eastZ[i] + 2.55,
            0,
            12.05
          );
        }
        index++;
      }

      return groups;
    } catch (e) {
      return null;
    }
  }

  function placeFacades(src, scene) {
    if (!src || !hasTHREE()) return null;

    try {
      var groups = [];
      var defs = [
        { x: -13.90, z: -46, yaw: Math.PI / 2 },
        { x: 13.90, z: -50, yaw: -Math.PI / 2 }
      ];
      var i;

      for (i = 0; i < defs.length; i++) {
        var g = cloneSource(src);
        if (!g) continue;

        setShadowsOff(g);

        cloneMaterials(g, function (mat) {
          multiplyMatColor(mat, 0.42, 0.47, 0.56);
          setMatProps(mat, 0.9, undefined, 0.12);
        });

        var res = normalize(g, { height: 17.6, yaw: defs[i].yaw });
        if (!res) continue;

        g.position.x += defs[i].x;
        g.position.z += defs[i].z;
        g.updateMatrixWorld(true);

        addTris(g);
        addToScene(scene, g);
        groups.push(g);
      }

      return groups;
    } catch (e) {
      return null;
    }
  }

  function placeDoors(src, scene) {
    if (!src || !hasTHREE()) return null;

    try {
      var groups = [];
      /* NOTE (integration fix): TenementDoors faces +x (not +z): its wall sits at local
         x = -1.26 after centring and the tiled apron runs 2.55 m out toward the street.
         East doors therefore use yaw = PI (door faces -x / the street), west doors yaw = 0;
         wall plane lands on x = +-14.0, apron over the sidewalk; y = 0.13 sits on the sidewalk top. */
      var defs = [
        { x: 12.74, y: 0.13, z: 16.2, yaw: Math.PI },
        { x: 12.74, y: 0.13, z: -4.5, yaw: Math.PI },
        { x: -12.74, y: 0.13, z: 3.5, yaw: 0 },
        { x: -12.74, y: 0.13, z: 17.5, yaw: 0 }
      ];
      var i;

      for (i = 0; i < defs.length; i++) {
        var g = cloneSource(src);
        if (!g) continue;

        setShadowsOff(g);

        cloneMaterials(g, function (mat) {
          multiplyMatColor(mat, 0.58, 0.55, 0.5);
          setMatProps(mat, 0.85, undefined, 0.2);
        });

        var res = normalize(g, { height: 3.5, yaw: defs[i].yaw });
        if (!res) continue;

        g.position.x += defs[i].x;
        g.position.y += defs[i].y;
        g.position.z += defs[i].z;
        g.updateMatrixWorld(true);

        addTris(g);
        addToScene(scene, g);
        groups.push(g);
      }

      return groups;
    } catch (e) {
      return null;
    }
  }

  function createTaxiTexture() {
    if (
      !hasTHREE() ||
      typeof document === 'undefined' ||
      !document.createElement
    ) {
      return null;
    }

    try {
      var canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 96;

      var ctx = canvas.getContext ? canvas.getContext('2d') : null;

      if (ctx) {
        ctx.fillStyle = '#0b0703';
        ctx.fillRect(0, 0, 256, 96);

        ctx.strokeStyle = '#ffb469';
        ctx.lineWidth = 6;
        ctx.strokeRect(6, 6, 244, 84);

        ctx.fillStyle = '#ffc27a';
        ctx.font = 'bold 64px Arial, Helvetica, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('TAXI', 128, 50);
      }

      var tex = new THREE.CanvasTexture(canvas);

      if (THREE.sRGBEncoding !== undefined) {
        tex.encoding = THREE.sRGBEncoding;
      }
      if (THREE.LinearFilter !== undefined) {
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
      }

      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      return tex;
    } catch (e) {
      return null;
    }
  }

  function buildCadillac(src, opts) {
    if (!src || !hasTHREE()) return null;

    try {
      opts = opts || {};

      var tint = opts.tintRGB;
      var tr;
      var tg;
      var tb;

      if (
        tint &&
        typeof tint.r === 'number' &&
        typeof tint.g === 'number' &&
        typeof tint.b === 'number'
      ) {
        tr = tint.r;
        tg = tint.g;
        tb = tint.b;
      } else if (tint && typeof tint.length === 'number' && tint.length >= 3) {
        tr = (typeof tint[0] === 'number' && isFinite(tint[0])) ? tint[0] : 1;
        tg = (typeof tint[1] === 'number' && isFinite(tint[1])) ? tint[1] : 1;
        tb = (typeof tint[2] === 'number' && isFinite(tint[2])) ? tint[2] : 1;
      } else {
        tr = opts.taxi ? 5.2 : 1;
        tg = opts.taxi ? 2.9 : 1;
        tb = opts.taxi ? 0.5 : 1;
      }

      var car = cloneSource(src);
      if (!car) return null;

      setShadowsOff(car);

      cloneMaterials(car, function (mat) {
        if (mat.color && typeof mat.color.setRGB === 'function') {
          mat.color.setRGB(tr, tg, tb);
        }
        setMatProps(mat, 0.38, 0.55, 0.9);
      });

      var res = normalize(car, { height: 1.605, yaw: 0 });
      if (!res) return null;

      var group = new THREE.Group();
      group.name = opts.taxi ? 'Cadillac53_Taxi' : 'Cadillac53';
      group.add(car);

      addTris(car);

      var headMat = new THREE.MeshBasicMaterial();
      headMat.color.setRGB(1.5, 1.05, 0.55);

      var headGeo = new THREE.SphereGeometry(0.085, 12, 8);
      var headX = [-0.77, 0.77];
      var i;

      for (i = 0; i < headX.length; i++) {
        var head = new THREE.Mesh(headGeo, headMat);
        head.position.set(headX[i], 0.84, 2.80);
        head.castShadow = false;
        head.receiveShadow = false;
        group.add(head);
      }

      var tailMat = new THREE.MeshBasicMaterial();
      tailMat.color.setRGB(2.2, 0.15, 0.08);

      var tailGeo = new THREE.SphereGeometry(0.07, 10, 6);
      var tailX = [-0.72, 0.72];

      for (i = 0; i < tailX.length; i++) {
        var tail = new THREE.Mesh(tailGeo, tailMat);
        tail.position.set(tailX[i], 0.86, -2.82);
        tail.castShadow = false;
        tail.receiveShadow = false;
        group.add(tail);
      }

      if (opts.taxi) {
        var signMat = new THREE.MeshBasicMaterial();
        signMat.color.setRGB(1.6, 1.3, 0.8);
        signMat.side = THREE.DoubleSide;

        var taxiTex = createTaxiTexture();
        if (taxiTex) signMat.map = taxiTex;

        var signGeo = new THREE.PlaneGeometry(0.62, 0.20);
        var sign = new THREE.Mesh(signGeo, signMat);
        sign.position.set(0, 1.72, -0.296);
        sign.castShadow = false;
        sign.receiveShadow = false;
        group.add(sign);
        /* second face so TAXI reads correctly from both ends of the cab */
        signMat.side = THREE.FrontSide;
        var signB = new THREE.Mesh(signGeo, signMat);
        signB.position.set(0, 1.72, -0.304);
        signB.rotation.y = Math.PI;
        signB.castShadow = false;
        signB.receiveShadow = false;
        group.add(signB);
      }

      return group;
    } catch (e) {
      return null;
    }
  }

  function buildSubwayCar(src) {
    if (!src || !hasTHREE()) return null;

    try {
      var carModel = cloneSource(src);
      if (!carModel) return null;

      setShadowsOff(carModel);

      cloneMaterials(carModel, function (mat) {
        if (mat.name === 'Train') {
          mat.emissiveIntensity = 1.6;
        }
        mat.envMapIntensity = 0.45;
        /* night-tone the daylight silver body so the amber windows read warm */
        multiplyMatColor(mat, 0.72, 0.72, 0.72);
      });

      var res = normalize(carModel, { height: 3.526, yaw: 0 });
      if (!res) return null;

      var carGroup = new THREE.Group();
      carGroup.name = 'R142_Car';
      carGroup.add(carModel);

      addTris(carModel);

      var winGeo = new THREE.PlaneGeometry(1.55, 0.62);
      var variations = [0.94, 1.06, 0.98, 1.02, 0.92, 1.08];
      var sides = [
        { x: 1.435, ry: Math.PI / 2 },
        { x: -1.435, ry: -Math.PI / 2 }
      ];

      var idx = 0;
      var s;
      var zi;

      for (s = 0; s < sides.length; s++) {
        for (zi = 0; zi < CAR_WINDOWS_Z.length; zi++) {
          var v = variations[idx % variations.length];

          var winMat = new THREE.MeshBasicMaterial();
          winMat.color.setRGB(1.05 * v, 0.46 * v, 0.12 * v);

          var win = new THREE.Mesh(winGeo, winMat);
          win.position.set(sides[s].x, 2.28, CAR_WINDOWS_Z[zi]);
          win.rotation.y = sides[s].ry;
          win.castShadow = false;
          win.receiveShadow = false;

          carGroup.add(win);
          idx++;
        }
      }

      return carGroup;
    } catch (e) {
      return null;
    }
  }

  function makeTrainSprite(haloTexture, x, z, color, scale) {
    var mat = new THREE.SpriteMaterial();
    mat.map = haloTexture || null;
    mat.color.copy(color);
    mat.blending = THREE.AdditiveBlending;
    mat.depthWrite = false;
    mat.fog = false;
    mat.transparent = true;

    var sprite = new THREE.Sprite(mat);
    sprite.position.set(x, 1.15, z);
    sprite.scale.set(scale, scale, 1);
    sprite.castShadow = false;
    sprite.receiveShadow = false;
    return sprite;
  }

  function buildTrain(src, haloTexture) {
    if (!src || !hasTHREE()) return null;

    try {
      var group = new THREE.Group();
      group.name = 'R142_Train';

      var offsets = [-19.6, 0, 19.6];
      var i;

      for (i = 0; i < offsets.length; i++) {
        var car = buildSubwayCar(src);
        if (!car) continue;

        car.position.x = offsets[i];
        car.position.y = 0;
        car.rotation.y = Math.PI / 2;
        car.updateMatrixWorld(true);

        group.add(car);
      }

      var headColor = new THREE.Color().setRGB(2.2, 1.6, 0.9);
      var tailColor = new THREE.Color().setRGB(2.2, 0.15, 0.08);

      group.add(makeTrainSprite(haloTexture, 29.6, 0.75, headColor, 1.5));
      group.add(makeTrainSprite(haloTexture, 29.6, -0.75, headColor, 1.5));
      group.add(makeTrainSprite(haloTexture, -29.6, 0.75, tailColor, 1.2));
      group.add(makeTrainSprite(haloTexture, -29.6, -0.75, tailColor, 1.2));

      return {
        group: group,
        spacing: 19.6,
        halfLength: 29.3,
        carHalfLength: 9.76,
        CAR_WINDOWS_Z: [-4.75, -0.10, 4.55]
      };
    } catch (e) {
      return null;
    }
  }

  function buildPerson(src, opts) {
    if (!src || !hasTHREE()) return null;

    try {
      opts = opts || {};

      var yaw =
        typeof opts.yaw === 'number' && isFinite(opts.yaw)
          ? opts.yaw
          : 0;

      var g = cloneSource(src);
      if (!g) return null;

      setShadowsOff(g);

      var mat = new THREE.MeshStandardMaterial();
      mat.color.setRGB(0.035, 0.045, 0.055);
      mat.roughness = 0.30;
      mat.metalness = 0.05;
      mat.envMapIntensity = 1.4;

      g.traverse(function (child) {
        if (child && child.isMesh) {
          child.material = mat;
          child.castShadow = false;
          child.receiveShadow = false;
        }
      });

      var res = normalize(g, { height: 2.05, yaw: yaw });
      if (!res) return null;

      addTris(g);
      return g;
    } catch (e) {
      return null;
    }
  }

  NoirV3.normalize = normalize;
  NoirV3.placeBrownstones = placeBrownstones;
  NoirV3.placeFacades = placeFacades;
  NoirV3.placeDoors = placeDoors;
  NoirV3.buildCadillac = buildCadillac;
  NoirV3.buildSubwayCar = buildSubwayCar;
  NoirV3.buildTrain = buildTrain;
  NoirV3.buildPerson = buildPerson;

  NoirV3.CADILLAC_DIMS = CADILLAC_DIMS;
  NoirV3.CAR_WINDOWS_Z = CAR_WINDOWS_Z;
  NoirV3.list = MODEL_KEYS;

  NoirV3.paths = {
    Brownstone: 'assets/models/Brownstone_mr.glb',
    FacadeBrno: 'assets/models/FacadeBrno_mr.glb',
    TenementDoors: 'assets/models/TenementDoors.glb',
    Cadillac53: 'assets/models/Cadillac53_opaque.glb',
    R142: 'assets/models/R142.glb',
    UmbrellaPerson: 'assets/models/UmbrellaPerson.glb'
  };

  NoirV3.ready = true;
  root.NoirV3 = NoirV3;
})(typeof window !== 'undefined' ? window : this);
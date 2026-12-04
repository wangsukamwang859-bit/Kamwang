import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from './geom-utils.js';

/**
 * Generates high-resolution (512x1024) botanical petal diffuse & micro-ribbed bump maps.
 * Designed for rich, luminous, velvety Gerbera color without plastic specular glare.
 */
function createPetalTextures(variant) {
  const w = 512;
  const h = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, variant.petalBase);
  grad.addColorStop(0.28, variant.petalMid);
  grad.addColorStop(0.78, variant.petalTip);
  grad.addColorStop(1.0, variant.petalTip);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Organic pigment mottling for natural cellular depth
  for (let i = 0; i < 65; i++) {
    const px = ((i * 73) % 100) / 100 * w;
    const py = ((i * 41) % 100) / 100 * h;
    const rad = 28 + (i % 5) * 16;
    const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, variant.petalGlow);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = g;
    ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }

  // Fine longitudinal vascular striations / petal veins
  for (let i = 0; i < 64; i++) {
    const x = (i / 63) * w;
    ctx.strokeStyle = i % 3 === 0 ? variant.petalVein : variant.petalTip;
    ctx.globalAlpha = i % 3 === 0 ? 0.14 : 0.08;
    ctx.lineWidth = i % 4 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + (x - w * 0.5) * 0.3, h);
    ctx.quadraticCurveTo(x, h * 0.46, w * 0.5 + (x - w * 0.5) * 0.84, 0);
    ctx.stroke();
  }

  // Subtle sunlit translucent rim along petal sides & tip
  ctx.globalAlpha = 0.22;
  const edgeGrad = ctx.createLinearGradient(0, 0, w, 0);
  edgeGrad.addColorStop(0.0, '#ffffff');
  edgeGrad.addColorStop(0.14, 'rgba(255,255,255,0)');
  edgeGrad.addColorStop(0.86, 'rgba(255,255,255,0)');
  edgeGrad.addColorStop(1.0, '#ffffff');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, w, h);

  // Micro-ribbed bump map for realistic velvety surface scattering
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 52; i++) {
    const x = (i / 51) * w;
    bctx.strokeStyle = i % 2 === 0 ? '#bcbcbc' : '#525252';
    bctx.globalAlpha = 0.42;
    bctx.lineWidth = 4.2;
    bctx.beginPath();
    bctx.moveTo(w * 0.5 + (x - w * 0.5) * 0.3, h);
    bctx.quadraticCurveTo(x, h * 0.46, w * 0.5 + (x - w * 0.5) * 0.84, 0);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}

function createPaperTexture(primaryColor, secondaryColor) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = secondaryColor;
  ctx.globalAlpha = 0.09;
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Generates a realistic warm cream-rose travertine tabletop texture & soft radial fade alpha map.
 */
function createMarbleTableTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const baseGrad = ctx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#f4e8ea');
  baseGrad.addColorStop(0.5, '#fbf4f5');
  baseGrad.addColorStop(1, '#ecdce0');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * size;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * size;
    const r = 40 + (i % 9) * 26;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(255,250,252,0.22)' : 'rgba(204,168,180,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  ctx.strokeStyle = 'rgba(182, 146, 158, 0.16)';
  for (let v = 0; v < 18; v++) {
    ctx.lineWidth = 1.2 + (v % 3) * 0.8;
    ctx.beginPath();
    let x = (v / 18) * size;
    let y = 0;
    ctx.moveTo(x, y);
    for (let step = 1; step <= 12; step++) {
      x += Math.sin(step * 1.1 + v) * 32;
      y = (step / 12) * size;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 8;
  return tex;
}

function createTableAlphaMap() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size * 0.49);
  g.addColorStop(0.0, '#ffffff');
  g.addColorStop(0.62, '#dcdcdc');
  g.addColorStop(1.0, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function createGlowSpriteTexture(warm = false) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  if (warm) {
    g.addColorStop(0.0, 'rgba(255, 246, 249, 0.95)');
    g.addColorStop(0.30, 'rgba(250, 198, 218, 0.52)');
    g.addColorStop(0.64, 'rgba(244, 172, 198, 0.14)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  } else {
    g.addColorStop(0.0, 'rgba(255, 252, 250, 0.95)');
    g.addColorStop(0.28, 'rgba(255, 224, 236, 0.65)');
    g.addColorStop(0.60, 'rgba(245, 192, 214, 0.16)');
    g.addColorStop(1.0, 'rgba(245, 192, 214, 0.0)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSinglePetalGeometry(length, width, archLift, droop, cupDepth, twist = 0) {
  const segX = 5;
  const segY = 12;
  const geom = new THREE.PlaneGeometry(width, length, segX, segY);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const rawX = pos.getX(i);
    const rawY = pos.getY(i);
    const t = (rawY + length * 0.5) / length;
    const u = rawX / (width * 0.5 || 1);

    let taper = 0.24 + 0.96 * Math.sin(Math.pow(t, 0.6) * Math.PI * 0.91);
    if (t > 0.89) {
      const tipT = (t - 0.89) / 0.11;
      taper *= 1.0 - 0.38 * tipT * tipT;
    }

    const tipNotch = t > 0.92 ? -0.016 * length * (1 - u * u) * ((t - 0.92) / 0.08) : 0;
    const cup = (u * u * cupDepth - Math.abs(u) * cupDepth * 0.2) * Math.sin(t * Math.PI * 0.92);
    const yArch = Math.sin(t * Math.PI * 0.76) * archLift - Math.pow(t, 2.3) * droop;

    pos.setXYZ(i, rawX * taper, yArch + cup + Math.sin(t * Math.PI) * twist * u, t * length + tipNotch);
  }

  geom.computeVertexNormals();
  return geom;
}

function buildGerberaHeadTemplate(variant, seedOffset = 0) {
  let s = 1337 + seedOffset * 97;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // 4 staggered concentric rings including inner corona collar
  const petalParts = [];
  const rings = [
    { count: 38, radius: 0.12, len: 0.48, width: 0.086, lift: 0.036, droop: 0.075, tilt: 0.06, cup: 0.017 },
    { count: 30, radius: 0.11, len: 0.41, width: 0.078, lift: 0.048, droop: 0.045, tilt: -0.1, cup: 0.015 },
    { count: 24, radius: 0.095, len: 0.3, width: 0.064, lift: 0.056, droop: 0.016, tilt: -0.26, cup: 0.013 },
    { count: 26, radius: 0.082, len: 0.16, width: 0.044, lift: 0.045, droop: 0.004, tilt: -0.46, cup: 0.011 },
  ];

  rings.forEach((ring, rIdx) => {
    const phase = rIdx * 0.47;
    for (let i = 0; i < ring.count; i++) {
      const angle = (i / ring.count) * Math.PI * 2 + phase + (rand() - 0.5) * 0.04;
      const len = ring.len * (0.93 + rand() * 0.14);
      const width = ring.width * (0.92 + rand() * 0.15);
      const twist = (rand() - 0.5) * 0.02;
      const pGeom = buildSinglePetalGeometry(len, width, ring.lift, ring.droop, ring.cup, twist);

      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(ring.tilt + (rand() - 0.5) * 0.07, angle, (rand() - 0.5) * 0.05, 'YXZ')
      );
      const pos = new THREE.Vector3(Math.sin(angle) * ring.radius, rIdx * 0.01, Math.cos(angle) * ring.radius);
      m.compose(pos, q, new THREE.Vector3(1, 1, 1));
      pGeom.applyMatrix4(m);
      petalParts.push(pGeom);
    }
  });

  const petalsGeometry = mergeGeometries(petalParts);

  const discParts = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const floretCount = 310;
  const maxDiscR = 0.138;

  const cCenter = new THREE.Color(variant.discCenter);
  const cRing = new THREE.Color(variant.discRing);
  const cPollen = new THREE.Color(variant.pollen);

  const cushion = new THREE.SphereGeometry(maxDiscR * 0.94, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  cushion.scale(1, 0.34, 1);
  cushion.translate(0, 0.005, 0);
  const cCount = cushion.attributes.position.count;
  const cColors = new Float32Array(cCount * 3);
  for (let i = 0; i < cCount; i++) {
    cColors[i * 3] = cCenter.r;
    cColors[i * 3 + 1] = cCenter.g;
    cColors[i * 3 + 2] = cCenter.b;
  }
  cushion.setAttribute('color', new THREE.BufferAttribute(cColors, 3));
  discParts.push(cushion);

  for (let i = 0; i < floretCount; i++) {
    const frac = Math.sqrt((i + 0.5) / floretCount);
    const r = frac * maxDiscR;
    const theta = i * goldenAngle;
    const domeY = Math.cos(frac * Math.PI * 0.45) * 0.045;

    const isPollenBand = frac > 0.34 && frac < 0.8;
    const fRadius = isPollenBand ? 0.0082 : 0.0068;
    const fHeight = isPollenBand ? 0.025 : 0.017;
    const fGeom = new THREE.ConeGeometry(fRadius, fHeight, 5, 1);
    fGeom.translate(0, fHeight * 0.5, 0);

    const fPos = new THREE.Vector3(Math.sin(theta) * r, domeY, Math.cos(theta) * r);
    const normal = new THREE.Vector3(Math.sin(theta) * frac * 0.72, 1.0, Math.cos(theta) * frac * 0.72).normalize();
    const fq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
    const fm = new THREE.Matrix4().compose(fPos, fq, new THREE.Vector3(1, 1, 1));
    fGeom.applyMatrix4(fm);

    const col = new THREE.Color();
    if (frac < 0.32) {
      col.copy(cCenter);
    } else if (frac < 0.5) {
      col.copy(cRing).lerp(cPollen, (frac - 0.32) / 0.18);
    } else if (frac < 0.78) {
      col.copy(cPollen).lerp(cRing, ((frac - 0.5) / 0.28) * 0.28);
    } else {
      col.copy(cRing).lerp(cCenter, 0.3);
    }
    col.offsetHSL(0, 0, (rand() - 0.5) * 0.04);

    const vCount = fGeom.attributes.position.count;
    const cols = new Float32Array(vCount * 3);
    for (let v = 0; v < vCount; v++) {
      cols[v * 3] = col.r;
      cols[v * 3 + 1] = col.g;
      cols[v * 3 + 2] = col.b;
    }
    fGeom.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    discParts.push(fGeom);
  }
  const discGeometry = mergeGeometries(discParts);

  const calyxParts = [];
  const receptacle = new THREE.ConeGeometry(0.115, 0.125, 14, 1);
  receptacle.rotateX(Math.PI);
  receptacle.translate(0, -0.055, 0);
  calyxParts.push(receptacle);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const sepal = new THREE.ConeGeometry(0.026, 0.13, 4, 1);
    sepal.scale(1.0, 1.0, 0.3);
    sepal.translate(0, 0.062, 0);
    const sq = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.18, a, 0, 'YXZ'));
    const sm = new THREE.Matrix4().compose(
      new THREE.Vector3(Math.sin(a) * 0.074, -0.025, Math.cos(a) * 0.074),
      sq,
      new THREE.Vector3(1, 1, 1)
    );
    sepal.applyMatrix4(sm);
    calyxParts.push(sepal);
  }
  const calyxGeometry = mergeGeometries(calyxParts);

  return { petalsGeometry, discGeometry, calyxGeometry };
}

function buildBouquetWrap(waistY) {
  const wrapGroup = new THREE.Group();

  const outerPaperTex = createPaperTexture('#15294a', '#355c96');
  const outerPaperMat = new THREE.MeshPhysicalMaterial({
    map: outerPaperTex,
    roughness: 0.78,
    metalness: 0.02,
    sheen: 0.35,
    sheenColor: new THREE.Color('#7ca8e6'),
    side: THREE.DoubleSide,
  });

  const innerPaperTex = createPaperTexture('#f3f7fc', '#c7d8ee');
  const innerPaperMat = new THREE.MeshPhysicalMaterial({
    map: innerPaperTex,
    roughness: 0.65,
    metalness: 0.0,
    sheen: 0.4,
    sheenColor: new THREE.Color('#ffffff'),
    side: THREE.DoubleSide,
  });

  const createPaperCone = (height, topR, botR, yOffset, foldAmp, foldFreq, phase, openFront = false) => {
    const radSeg = 64;
    const hSeg = 18;
    const thetaLen = openFront ? Math.PI * 1.62 : Math.PI * 2;
    const thetaStart = openFront ? Math.PI * 0.19 : 0;
    const geom = new THREE.CylinderGeometry(topR, botR, height, radSeg, hSeg, true, thetaStart, thetaLen);
    const pos = geom.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = (y + height * 0.5) / height;
      const angle = Math.atan2(x, z);
      const r = Math.sqrt(x * x + z * z);

      const waistFactor = Math.exp(-Math.pow((t - 0.35) * 4.5, 2));
      const waistPinch = 1.0 - 0.54 * waistFactor;
      const pleats =
        (Math.sin(angle * foldFreq + phase) * foldAmp * (0.25 + 0.75 * t) +
          Math.cos(angle * (foldFreq + 3) - phase) * foldAmp * 0.35 * t) *
        (1.0 - 0.75 * waistFactor);

      const backLift = Math.max(0, -Math.cos(angle)) * 0.62 * t;
      const frontDip = Math.max(0, Math.cos(angle)) * 0.38 * t;
      const newR = r * waistPinch + pleats;

      pos.setXYZ(i, Math.sin(angle) * newR, y + yOffset + backLift - frontDip, Math.cos(angle) * newR + 0.06 * t);
    }
    geom.computeVertexNormals();
    return geom;
  };

  const outerCone = new THREE.Mesh(createPaperCone(3.1, 2.02, 0.36, waistY + 0.44, 0.1, 7, 0.4, true), outerPaperMat);
  outerCone.castShadow = true;
  outerCone.receiveShadow = true;
  wrapGroup.add(outerCone);

  const secondSheet = new THREE.Mesh(
    createPaperCone(2.92, 1.88, 0.33, waistY + 0.38, 0.09, 6, 2.1, false),
    outerPaperMat
  );
  secondSheet.rotation.y = 0.35;
  secondSheet.castShadow = true;
  secondSheet.receiveShadow = true;
  wrapGroup.add(secondSheet);

  const tissueCone = new THREE.Mesh(
    createPaperCone(2.85, 2.08, 0.3, waistY + 0.58, 0.12, 9, 1.2, false),
    innerPaperMat
  );
  tissueCone.castShadow = true;
  tissueCone.receiveShadow = true;
  wrapGroup.add(tissueCone);

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1351d8'),
    roughness: 0.32,
    metalness: 0.06,
    sheen: 0.9,
    sheenRoughness: 0.25,
    sheenColor: new THREE.Color('#9cd0ff'),
    side: THREE.DoubleSide,
  });

  const ribbonBand = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.53, 0.22, 36, 1, true), ribbonMat);
  ribbonBand.position.set(0, waistY - 0.02, 0.02);
  ribbonBand.castShadow = true;
  wrapGroup.add(ribbonBand);

  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, waistY - 0.02, 0.54);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), ribbonMat);
  knot.scale.set(1.1, 0.9, 0.75);
  bowGroup.add(knot);

  [-1, 1].forEach((side) => {
    const loopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.32, 0.16, 0.08),
      new THREE.Vector3(side * 0.42, 0.02, -0.02),
      new THREE.Vector3(side * 0.22, -0.1, -0.02),
      new THREE.Vector3(0, -0.02, 0),
    ]);
    const loopGeom = new THREE.TubeGeometry(loopCurve, 24, 0.055, 10, false);
    loopGeom.scale(1, 1, 0.45);
    const loopMesh = new THREE.Mesh(loopGeom, ribbonMat);
    loopMesh.castShadow = true;
    bowGroup.add(loopMesh);

    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.04, -0.02, 0.02),
      new THREE.Vector3(side * 0.18, -0.45, 0.14),
      new THREE.Vector3(side * 0.28, -0.95, 0.08),
      new THREE.Vector3(side * 0.22, -1.42, 0.18),
    ]);
    const tailGeom = new THREE.TubeGeometry(tailCurve, 20, 0.046, 8, false);
    tailGeom.scale(1, 1, 0.22);
    const tailMesh = new THREE.Mesh(tailGeom, ribbonMat);
    tailMesh.castShadow = true;
    bowGroup.add(tailMesh);
  });

  wrapGroup.add(bowGroup);
  return wrapGroup;
}

function buildFoliageGroup(foliageItems) {
  const group = new THREE.Group();

  const eucMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#6a968b'),
    roughness: 0.7,
    sheen: 0.35,
    sheenColor: new THREE.Color('#cae3dc'),
    side: THREE.DoubleSide,
  });

  const salalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1f4f32'),
    roughness: 0.46,
    sheen: 0.3,
    sheenColor: new THREE.Color('#6ba67d'),
    side: THREE.DoubleSide,
  });

  const stemMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3b6442'),
    roughness: 0.72,
  });

  const eucLeafGeom = new THREE.CircleGeometry(0.16, 14);
  eucLeafGeom.scale(0.95, 1.1, 1);

  const salalLeafGeom = new THREE.PlaneGeometry(0.42, 0.64, 4, 6);
  const sPos = salalLeafGeom.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const t = (y + 0.32) / 0.64;
    const widthScale = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const curveZ = -Math.pow(t, 1.8) * 0.12 + x * x * 0.25;
    sPos.setXYZ(i, x * widthScale, y, curveZ);
  }
  salalLeafGeom.computeVertexNormals();

  foliageItems.forEach((item) => {
    const sprig = new THREE.Group();
    const start = new THREE.Vector3(...item.waistPos);
    const tip = new THREE.Vector3(...item.tipPos);
    const mid = start.clone().lerp(tip, 0.55);
    mid.y += 0.25;

    const curve = new THREE.CatmullRomCurve3([start, mid, tip]);
    const twig = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.018, 6, false), stemMat);
    sprig.add(twig);

    if (item.kind === 'eucalyptus') {
      const pairs = 6;
      for (let p = 1; p <= pairs; p++) {
        const u = 0.35 + (p / pairs) * 0.62;
        const pt = curve.getPoint(u);
        const tan = curve.getTangent(u);
        const sideVec = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();

        [-1, 1].forEach((side) => {
          const leaf = new THREE.Mesh(eucLeafGeom, eucMat);
          const sc = (1.15 - p * 0.1) * item.scale;
          leaf.scale.set(sc, sc, sc);
          leaf.position.copy(pt).addScaledVector(sideVec, side * 0.09 * sc);
          leaf.rotation.set(0.4 + p * 0.05, item.roll + side * 0.5, side * 0.45);
          leaf.castShadow = true;
          sprig.add(leaf);
        });
      }
    } else {
      const leaf = new THREE.Mesh(salalLeafGeom, salalMat);
      leaf.position.copy(tip);
      leaf.scale.setScalar(item.scale);
      leaf.lookAt(tip.clone().add(new THREE.Vector3(tip.x, 1.2, tip.z + 0.5)));
      leaf.rotateX(0.45);
      leaf.castShadow = true;
      sprig.add(leaf);
    }

    sprig.userData.swayPhase = item.swayPhase;
    group.add(sprig);
  });

  return group;
}

function buildBabysBreathGroup(clusters) {
  const group = new THREE.Group();
  const blossomGeom = new THREE.IcosahedronGeometry(0.028, 1);
  const blossomMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    roughness: 0.5,
    emissive: new THREE.Color('#e6f1ff'),
    emissiveIntensity: 0.25,
  });

  const twigMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4f7a4e'),
    roughness: 0.78,
  });

  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  clusters.forEach((c) => {
    const clusterGroup = new THREE.Group();
    const origin = new THREE.Vector3(...c.pos);
    clusterGroup.position.copy(origin);

    for (let i = 0; i < c.sprigCount; i++) {
      const offset = new THREE.Vector3(
        (rand() - 0.5) * 0.42 * c.scale,
        (rand() - 0.25) * 0.36 * c.scale,
        (rand() - 0.5) * 0.42 * c.scale
      );
      const twigLine = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.22, 0), offset.clone().multiplyScalar(0.5), offset]);
      const twig = new THREE.Mesh(new THREE.TubeGeometry(twigLine, 6, 0.005, 4, false), twigMat);
      clusterGroup.add(twig);

      const dot = new THREE.Mesh(blossomGeom, blossomMat);
      dot.position.copy(offset);
      dot.scale.setScalar(0.75 + rand() * 0.55);
      clusterGroup.add(dot);
    }

    clusterGroup.userData.swayPhase = c.swayPhase;
    group.add(clusterGroup);
  });

  return group;
}

export class GerberaBouquetScene {
  constructor(container, { onPhotoClick } = {}) {
    this.container = container;
    this.onPhotoClick = onPhotoClick;
    this.clock = new THREE.Clock();
    this.flowerNodes = [];
    this.polaroidMeshes = [];
    this.foliageGroup = null;
    this.gypsoGroup = null;
    this.bouquetRoot = new THREE.Group();
    this.tableGroup = new THREE.Group();
    this.motes = null;
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };
    this.animFrameId = null;

    this._initRenderer();
    this._initScene();
    this._initLighting();
    this._initParticles();
    this._bindEvents();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);
  }

  _initScene() {
    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.65;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      38,
      this.container.clientWidth / this.container.clientHeight,
      0.1,
      120
    );
    this.camera.position.set(0.35, 2.35, 7.3);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 1.0, 0.15);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.minDistance = 2.5;
    this.controls.maxDistance = 11.8;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.32;

    this.controls.addEventListener('start', () => {
      this.controls.autoRotate = false;
    });

    // Soft rose-cream travertine tabletop with feathered alpha edge melting into the Sakura sky
    const tableY = -2.18;
    const tableGeom = new THREE.CircleGeometry(6.8, 72);
    tableGeom.rotateX(-Math.PI / 2);
    const tableMat = new THREE.MeshPhysicalMaterial({
      map: createMarbleTableTexture(),
      alphaMap: createTableAlphaMap(),
      transparent: true,
      roughness: 0.42,
      metalness: 0.02,
      clearcoat: 0.16,
      clearcoatRoughness: 0.45,
    });
    const table = new THREE.Mesh(tableGeom, tableMat);
    table.position.y = tableY;
    table.receiveShadow = true;
    this.tableGroup.add(table);

    // Soft blush-ivory linen mat draped under the wrapped bouquet stems
    const linenGeom = new THREE.CircleGeometry(2.35, 48);
    linenGeom.rotateX(-Math.PI / 2);
    const linenMat = new THREE.MeshPhysicalMaterial({
      map: createPaperTexture('#fcf0f3', '#ead4dc'),
      roughness: 0.92,
      sheen: 0.35,
      sheenColor: new THREE.Color('#fff7fa'),
    });
    const linen = new THREE.Mesh(linenGeom, linenMat);
    linen.position.set(0, tableY + 0.006, 0.15);
    linen.receiveShadow = true;
    this.tableGroup.add(linen);

    this.scene.add(this.tableGroup);
    this.scene.add(this.bouquetRoot);
  }

  _initLighting() {
    // Soft Sakura sky & rose-petal ambient bounce
    const hemi = new THREE.HemisphereLight(0xfff6f9, 0xf2bfd0, 1.18);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7f0, 2.35);
    keyLight.position.set(4.8, 7.2, 5.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -5.0;
    keyLight.shadow.camera.right = 5.0;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -4.0;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    // Subtle pastel Sakura pink fill light
    const fillLight = new THREE.DirectionalLight(0xffc2d7, 1.05);
    fillLight.position.set(-5.4, 3.2, 3.2);
    this.scene.add(fillLight);

    // Soft rose-ivory back rim light
    const rimLight = new THREE.SpotLight(0xffe6ef, 18.0, 20, Math.PI * 0.36, 0.65, 1.4);
    rimLight.position.set(-2.2, 5.5, -5.2);
    rimLight.target.position.set(0, 1.2, 0);
    this.scene.add(rimLight);
    this.scene.add(rimLight.target);
  }

  _initParticles() {
    const makeLayer = (count, size, warm, opacity) => {
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 12.0;
        positions[i * 3 + 1] = -1.6 + Math.random() * 6.5;
        positions[i * 3 + 2] = -6.0 + Math.random() * 10.0;
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        size,
        map: createGlowSpriteTexture(warm),
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      return new THREE.Points(geom, mat);
    };

    this.motes = new THREE.Group();
    this.motes.add(makeLayer(55, 0.18, false, 0.48));
    this.motes.add(makeLayer(35, 0.34, true, 0.28));
    this.scene.add(this.motes);
  }

  _bindEvents() {
    this._onResize = () => {
      if (!this.container) return;
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    dom.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6 || this.polaroidMeshes.length === 0) return;

      const rect = dom.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.polaroidMeshes, false);
      if (hits.length > 0 && this.onPhotoClick) {
        const index = hits[0].object.userData.photoIndex ?? 0;
        this.onPhotoClick(index);
      }
    });
  }

  loadPhotosOnTable(photos) {
    this.polaroidMeshes.forEach((m) => {
      if (m.parent) this.tableGroup.remove(m.parent);
    });
    this.polaroidMeshes = [];

    if (!photos || photos.length === 0) return;

    const loader = new THREE.TextureLoader();
    const tableY = -2.18;
    const placements = [
      { x: -1.68, z: 1.48, rotY: 0.32, y: tableY + 0.018 },
      { x: -2.25, z: 0.65, rotY: 0.62, y: tableY + 0.024 },
      { x: 1.55, z: 1.52, rotY: -0.34, y: tableY + 0.018 },
    ];

    photos.slice(0, 3).forEach((photo, idx) => {
      const spot = placements[idx];
      const cardGroup = new THREE.Group();
      cardGroup.position.set(spot.x, spot.y, spot.z);
      cardGroup.rotation.y = spot.rotY;

      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.78, 0.014, 0.94),
        new THREE.MeshStandardMaterial({ color: 0xf8f6f2, roughness: 0.85 })
      );
      frame.castShadow = true;
      frame.receiveShadow = true;
      cardGroup.add(frame);

      const tex = loader.load(photo.url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;

      const picPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.68),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48 })
      );
      picPlane.rotation.x = -Math.PI / 2;
      picPlane.position.set(0, 0.0085, -0.055);
      picPlane.userData.photoIndex = idx;
      cardGroup.add(picPlane);
      this.polaroidMeshes.push(picPlane);

      this.tableGroup.add(cardGroup);
    });
  }

  loadBlueprint(blueprint) {
    while (this.bouquetRoot.children.length > 0) {
      this.bouquetRoot.remove(this.bouquetRoot.children[0]);
    }
    this.flowerNodes = [];

    const variantMaterials = {};
    const variantTemplates = {};

    Object.entries(blueprint.variants).forEach(([key, v]) => {
      const { map, bumpMap } = createPetalTextures(v);
      const isBlue = key !== 'ivory_white' && key !== 'pearl_white';
      variantMaterials[key] = {
        petal: new THREE.MeshPhysicalMaterial({
          map,
          bumpMap,
          bumpScale: 0.014,
          roughness: 0.64,
          metalness: 0.0,
          emissive: new THREE.Color(v.petalGlow),
          emissiveMap: map,
          emissiveIntensity: isBlue ? 0.3 : 0.22,
          sheen: 0.92,
          sheenRoughness: 0.52,
          sheenColor: new THREE.Color(v.petalTip),
          clearcoat: 0.0,
          side: THREE.DoubleSide,
        }),
        disc: new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.88,
          metalness: 0.0,
        }),
      };

      variantTemplates[key] = [
        buildGerberaHeadTemplate(v, key.length * 13 + 1),
        buildGerberaHeadTemplate(v, key.length * 29 + 2),
      ];
    });

    const calyxMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3a6e32'),
      roughness: 0.72,
    });

    const stemMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#396f34'),
      roughness: 0.68,
      sheen: 0.25,
      sheenColor: new THREE.Color('#a0cf92'),
    });

    blueprint.flowers.forEach((f, idx) => {
      const mats = variantMaterials[f.variant];
      const templates = variantTemplates[f.variant];
      const tpl = templates[idx % templates.length];

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(...f.stemBase),
        new THREE.Vector3(...f.stemWaist),
        new THREE.Vector3(...f.stemMid),
        new THREE.Vector3(...f.headPos),
      ]);
      const stemGeom = new THREE.TubeGeometry(curve, 22, 0.036, 8, false);
      const stemMesh = new THREE.Mesh(stemGeom, stemMat);
      stemMesh.castShadow = true;
      stemMesh.receiveShadow = true;
      this.bouquetRoot.add(stemMesh);

      const headPivot = new THREE.Group();
      headPivot.position.set(...f.headPos);

      const targetNormal = new THREE.Vector3(...f.normal).normalize();
      const alignQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), targetNormal);
      headPivot.quaternion.copy(alignQuat);
      headPivot.rotateY(f.roll);
      headPivot.scale.setScalar(f.scale);

      const petalsMesh = new THREE.Mesh(tpl.petalsGeometry, mats.petal);
      petalsMesh.castShadow = true;
      petalsMesh.receiveShadow = true;

      const discMesh = new THREE.Mesh(tpl.discGeometry, mats.disc);
      discMesh.castShadow = true;
      discMesh.receiveShadow = true;

      const calyxMesh = new THREE.Mesh(tpl.calyxGeometry, calyxMat);
      calyxMesh.castShadow = true;

      headPivot.add(petalsMesh, discMesh, calyxMesh);
      headPivot.userData = {
        baseQuat: headPivot.quaternion.clone(),
        swayPhase: f.swayPhase,
        swaySpeed: f.swaySpeed,
        swayAmp: f.swayAmp,
      };

      this.bouquetRoot.add(headPivot);
      this.flowerNodes.push(headPivot);
    });

    this.foliageGroup = buildFoliageGroup(blueprint.foliage);
    this.bouquetRoot.add(this.foliageGroup);

    this.gypsoGroup = buildBabysBreathGroup(blueprint.babysBreath);
    this.bouquetRoot.add(this.gypsoGroup);

    const wrap = buildBouquetWrap(blueprint.waistY);
    this.bouquetRoot.add(wrap);
  }

  setCameraPreset(preset) {
    if (preset === 'front') {
      this.camera.position.set(0.35, 2.35, 7.3);
      this.controls.target.set(0, 1.0, 0.15);
    } else if (preset === 'closeup') {
      this.camera.position.set(0.15, 2.75, 4.0);
      this.controls.target.set(0, 1.68, 0.25);
    } else if (preset === 'top') {
      this.camera.position.set(0.0, 5.4, 3.2);
      this.controls.target.set(0, 1.35, 0.12);
    }
    this.controls.update();
  }

  toggleAutoRotate() {
    this.controls.autoRotate = !this.controls.autoRotate;
    return this.controls.autoRotate;
  }

  zoomBy(scale) {
    const dir = new THREE.Vector3().subVectors(this.camera.position, this.controls.target);
    const nextLen = THREE.MathUtils.clamp(dir.length() * scale, this.controls.minDistance, this.controls.maxDistance);
    dir.setLength(nextLen);
    this.camera.position.copy(this.controls.target).add(dir);
    this.controls.update();
  }

  start() {
    const animate = () => {
      this.animFrameId = requestAnimationFrame(animate);
      const t = this.clock.getElapsedTime();

      this.bouquetRoot.rotation.z = Math.sin(t * 0.45) * 0.012;
      this.bouquetRoot.rotation.x = Math.cos(t * 0.35) * 0.008;

      for (let i = 0; i < this.flowerNodes.length; i++) {
        const node = this.flowerNodes[i];
        const { baseQuat, swayPhase, swaySpeed, swayAmp } = node.userData;
        const rx = Math.sin(t * swaySpeed + swayPhase) * swayAmp;
        const rz = Math.cos(t * swaySpeed * 0.82 + swayPhase) * swayAmp;
        node.quaternion.copy(baseQuat);
        node.rotateX(rx);
        node.rotateZ(rz);
      }

      if (this.motes) {
        this.motes.children.forEach((layer, idx) => {
          const pos = layer.geometry.attributes.position;
          const speed = idx === 0 ? 0.0026 : 0.0014;
          for (let i = 0; i < pos.count; i++) {
            let y = pos.getY(i) + speed;
            if (y > 4.6) y = -1.6;
            pos.setY(i, y);
          }
          pos.needsUpdate = true;
          layer.rotation.y = t * (idx === 0 ? 0.025 : -0.015);
        });
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }

  dispose() {
    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    window.removeEventListener('resize', this._onResize);
    this.controls.dispose();
    this.renderer.dispose();
  }
}

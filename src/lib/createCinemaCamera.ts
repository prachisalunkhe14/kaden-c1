import * as THREE from "three";
import {
  createBrushedMetalTexture,
  createDiamondKnurlBump,
  createLeatheretteBump,
  createLensBarrelTexture,
  createRearScreenTexture,
  createSensorTexture,
  createTopDialTexture,
} from "./textures";

export interface ExplodedPart {
  group: THREE.Group;
  baseZ: number;
  explodeZ: number;
  baseY: number;
  explodeY?: number;
  spinOffset?: number;
}

export interface CinemaCameraRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  lensAssembly: THREE.Group;
  explodedParts: ExplodedPart[];
  apertureBlades: THREE.Group[];
  focusRingGroup: THREE.Group;
  sensorGlowMat: THREE.MeshStandardMaterial;
  tallyRingMat: THREE.MeshStandardMaterial;
  tallyLedMat: THREE.MeshStandardMaterial;
  shutterButton: THREE.Mesh;
  lightCone: THREE.Mesh;
  lightConeMat: THREE.ShaderMaterial;
  floorRingMat: THREE.MeshBasicMaterial;
  particles: THREE.Points;
  lensAxis: THREE.Vector3;
  dispose: () => void;
}

/** Build a smooth rounded-rectangle 2D shape for beveled CNC ExtrudeGeometry */
function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/** Build a hollow cylindrical gear ring with real 0.8-MOD cinema focus teeth */
function createGearRing(
  innerR: number,
  outerR: number,
  width: number,
  toothCount: number,
  toothDepth: number,
  material: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / toothCount;
  for (let i = 0; i < toothCount; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.25;
    const a2 = a0 + step * 0.5;
    const a3 = a0 + step * 0.75;
    const rOut = outerR + toothDepth;
    if (i === 0) shape.moveTo(Math.cos(a0) * outerR, Math.sin(a0) * outerR);
    else shape.lineTo(Math.cos(a0) * outerR, Math.sin(a0) * outerR);
    shape.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
    shape.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 48,
  });
  geo.translate(0, 0, -width / 2);
  return new THREE.Mesh(geo, material);
}

/** Build a hollow machined ring/collar */
function createHollowRing(
  innerR: number,
  outerR: number,
  width: number,
  material: THREE.Material,
  bevel = 0.018
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 64,
  });
  geo.translate(0, 0, -width / 2);
  return new THREE.Mesh(geo, material);
}

/** Build a curved multi-coated optical glass element via LatheGeometry */
function createLensElement(
  radius: number,
  centerThick: number,
  edgeThick: number,
  frontCurve: number,
  rearCurve: number,
  material: THREE.Material
): THREE.Mesh {
  const pts: THREE.Vector2[] = [];
  const segs = 18;
  // Front surface (center -> edge)
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = Math.max(0.002, t * radius);
    const z = centerThick / 2 - frontCurve * t * t;
    pts.push(new THREE.Vector2(r, z));
  }
  // Rear surface (edge -> center)
  for (let i = segs; i >= 0; i--) {
    const t = i / segs;
    const r = Math.max(0.002, t * radius);
    const z = -(centerThick / 2 - rearCurve * t * t) - (edgeThick * 0.1 * (1 - t));
    pts.push(new THREE.Vector2(r, z));
  }
  pts.push(pts[0].clone());

  const geo = new THREE.LatheGeometry(pts, 64);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

/** Procedural offline studio softbox PMREM environment for crisp metallic & optical reflections */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x050507);

  // Soft overhead cinema softbox
  const topBox = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.45, 2.65), side: THREE.DoubleSide })
  );
  topBox.position.set(0, 8, 2);
  topBox.rotation.x = Math.PI / 2;
  envScene.add(topBox);

  // Crisp cool key strip right
  const rightStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 2.2, 2.4), side: THREE.DoubleSide })
  );
  rightStrip.position.set(10, 2, 5);
  rightStrip.lookAt(0, 0, 0);
  envScene.add(rightStrip);

  // Signature crimson-red rim light strip left
  const redRim = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 14),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 0.55, 0.42), side: THREE.DoubleSide })
  );
  redRim.position.set(-10, 1.5, 2);
  redRim.lookAt(0, 0, 0);
  envScene.add(redRim);

  // Subtle rear edge highlight for back silhouette
  const backBar = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.45, 1.6), side: THREE.DoubleSide })
  );
  backBar.position.set(0, 4.5, -10);
  backBar.lookAt(0, 0, 0);
  envScene.add(backBar);

  // Soft emerald/warm fill bounce panels for glass lens glints
  const warmFill = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 3),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.9, 0.72), side: THREE.DoubleSide })
  );
  warmFill.position.set(4, -5, 8);
  warmFill.lookAt(0, 0, 0);
  envScene.add(warmFill);

  const coolFill = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.9, 0.8), side: THREE.DoubleSide })
  );
  coolFill.position.set(-5, 3, 9);
  coolFill.lookAt(0, 0, 0);
  envScene.add(coolFill);

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return rt.texture;
}

export function createCinemaCamera(): CinemaCameraRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const lensAssembly = new THREE.Group();
  root.add(bodyGroup);

  const lensAxis = new THREE.Vector3(0.32, -0.06, 0);
  lensAssembly.position.copy(lensAxis);
  root.add(lensAssembly);

  // Textures
  const brushedTex = createBrushedMetalTexture();
  const leatherTex = createLeatheretteBump();
  const knurlTex = createDiamondKnurlBump();
  const barrelTex = createLensBarrelTexture();
  const dialTex = createTopDialTexture();
  const sensorTex = createSensorTexture();
  const screenTex = createRearScreenTexture();

  // Shared high-craft PBR Materials
  const graphiteBodyMat = new THREE.MeshStandardMaterial({
    color: 0x2d3036,
    metalness: 0.82,
    roughness: 0.34,
    roughnessMap: brushedTex,
    bumpMap: brushedTex,
    bumpScale: 0.008,
    envMapIntensity: 1.35,
  });

  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    metalness: 0.78,
    roughness: 0.38,
    bumpMap: brushedTex,
    bumpScale: 0.005,
    envMapIntensity: 1.2,
  });

  const rawTitaniumMat = new THREE.MeshStandardMaterial({
    color: 0x7c8089,
    metalness: 0.94,
    roughness: 0.24,
    roughnessMap: brushedTex,
    envMapIntensity: 1.5,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x111215,
    metalness: 0.08,
    roughness: 0.86,
    bumpMap: leatherTex,
    bumpScale: 0.022,
    envMapIntensity: 0.45,
  });

  const knurlMat = new THREE.MeshStandardMaterial({
    color: 0x353942,
    metalness: 0.88,
    roughness: 0.32,
    bumpMap: knurlTex,
    bumpScale: 0.032,
    envMapIntensity: 1.4,
  });

  const redAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0xd42c22,
    metalness: 0.74,
    roughness: 0.28,
    envMapIntensity: 1.5,
  });

  const tallyRingMat = new THREE.MeshStandardMaterial({
    color: 0xd42c22,
    emissive: new THREE.Color(0xe03a2d),
    emissiveIntensity: 0.15,
    metalness: 0.65,
    roughness: 0.26,
  });

  const tallyLedMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: new THREE.Color(0xff2e20),
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xb86d43,
    metalness: 0.92,
    roughness: 0.28,
  });

  const goldPinMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    metalness: 0.96,
    roughness: 0.22,
  });

  const matteRubberMat = new THREE.MeshStandardMaterial({
    color: 0x0d0e11,
    metalness: 0.04,
    roughness: 0.94,
  });

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x15171b,
    metalness: 0.58,
    roughness: 0.48,
    side: THREE.DoubleSide,
  });

  const barrelScaleMat = new THREE.MeshStandardMaterial({
    map: barrelTex,
    metalness: 0.72,
    roughness: 0.38,
    envMapIntensity: 1.15,
  });

  const dialFaceMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    metalness: 0.76,
    roughness: 0.3,
  });

  const glassOpticalMat = new THREE.MeshPhysicalMaterial({
    color: 0xdaf4ee,
    metalness: 0.05,
    roughness: 0.04,
    transmission: 0.88,
    ior: 1.62,
    thickness: 0.42,
    iridescence: 0.92,
    iridescenceIOR: 1.38,
    iridescenceThicknessRange: [180, 520],
    envMapIntensity: 1.85,
    transparent: true,
    opacity: 0.94,
  });

  const glassFrontMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f0ff,
    metalness: 0.04,
    roughness: 0.03,
    transmission: 0.9,
    ior: 1.68,
    thickness: 0.52,
    iridescence: 1.0,
    iridescenceIOR: 1.45,
    iridescenceThicknessRange: [220, 620],
    envMapIntensity: 2.1,
    transparent: true,
    opacity: 0.92,
  });

  const sensorGlowMat = new THREE.MeshStandardMaterial({
    map: sensorTex,
    metalness: 0.86,
    roughness: 0.14,
    emissive: new THREE.Color(0x236f7d),
    emissiveMap: sensorTex,
    emissiveIntensity: 0.35,
    envMapIntensity: 2.0,
  });

  // ── 1. MAIN MACHINED GRAPHITE CHASSIS ───────────────────────────────────
  const chassisShape = roundedRectShape(3.5, 2.08, 0.22);
  const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
    depth: 1.02,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 5,
    curveSegments: 24,
  });
  chassisGeo.translate(0, 0, -0.51);
  const chassis = new THREE.Mesh(chassisGeo, graphiteBodyMat);
  bodyGroup.add(chassis);

  // Subtle recessed top chamfer plate
  const topPlateGeo = new THREE.ExtrudeGeometry(roundedRectShape(3.32, 0.88, 0.12), {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  topPlateGeo.rotateX(Math.PI / 2);
  const topPlate = new THREE.Mesh(topPlateGeo, graphiteBodyMat);
  topPlate.position.set(0, 1.13, 0);
  bodyGroup.add(topPlate);

  // Bottom tripod baseplate
  const basePlateGeo = new THREE.ExtrudeGeometry(roundedRectShape(3.26, 0.96, 0.14), {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  basePlateGeo.rotateX(Math.PI / 2);
  const basePlate = new THREE.Mesh(basePlateGeo, darkAnodizedMat);
  basePlate.position.set(0, -1.07, 0);
  bodyGroup.add(basePlate);

  // Leatherette waist wrap around left & right flanks
  const rightWrapGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.84, 1.68, 0.12), {
    depth: 0.92,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  rightWrapGeo.translate(0, 0, -0.46);
  const rightWrap = new THREE.Mesh(rightWrapGeo, leatherMat);
  rightWrap.position.set(1.38, -0.06, 0);
  bodyGroup.add(rightWrap);

  // ── 2. ERGONOMIC SCULPTED GRIP (viewer-left, -X) ────────────────────────
  const gripShape = roundedRectShape(0.92, 1.88, 0.28);
  const gripGeo = new THREE.ExtrudeGeometry(gripShape, {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 6,
    curveSegments: 24,
  });
  const grip = new THREE.Mesh(gripGeo, leatherMat);
  grip.position.set(-1.32, -0.06, 0.34);
  bodyGroup.add(grip);

  // Brushed graphite top cap over grip
  const gripCapGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.86, 0.56, 0.18), {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 4,
  });
  gripCapGeo.rotateX(Math.PI / 2);
  const gripCap = new THREE.Mesh(gripCapGeo, graphiteBodyMat);
  gripCap.position.set(-1.32, 1.06, 0.54);
  bodyGroup.add(gripCap);

  // Front command wheel tucked beneath shutter button
  const frontWheel = createGearRing(0.14, 0.2, 0.09, 28, 0.014, knurlMat);
  frontWheel.rotation.x = Math.PI / 2;
  frontWheel.position.set(-1.32, 0.68, 0.88);
  bodyGroup.add(frontWheel);

  // ── 3. TOP COMMAND DECK (dials, shutter button, cold shoe, EVF) ─────────
  // Iconic anodized crimson-red concave record/shutter button
  const shutterCollar = createHollowRing(0.14, 0.21, 0.06, graphiteBodyMat, 0.014);
  shutterCollar.rotation.x = Math.PI / 2;
  shutterCollar.position.set(-1.32, 1.13, 0.62);
  bodyGroup.add(shutterCollar);

  const shutterBtnGeo = new THREE.CylinderGeometry(0.132, 0.142, 0.11, 48);
  const shutterButton = new THREE.Mesh(shutterBtnGeo, redAnodizedMat);
  shutterButton.position.set(-1.32, 1.175, 0.62);
  bodyGroup.add(shutterButton);

  // Front micro tally LED beside grip
  const tallyLedGeo = new THREE.SphereGeometry(0.036, 16, 16);
  const tallyLed = new THREE.Mesh(tallyLedGeo, tallyLedMat);
  tallyLed.position.set(-0.76, 0.72, 0.61);
  bodyGroup.add(tallyLed);

  // Primary Mode / FPS Dial (diamond knurled)
  const dial1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.2, 64), knurlMat);
  dial1.position.set(-0.68, 1.24, -0.02);
  bodyGroup.add(dial1);
  const dial1Top = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.018, 64), dialFaceMat);
  dial1Top.position.set(-0.68, 1.345, -0.02);
  bodyGroup.add(dial1Top);

  // Secondary ISO / Shutter Angle Dial
  const dial2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.16, 48), knurlMat);
  dial2.position.set(-1.32, 1.22, -0.08);
  bodyGroup.add(dial2);
  const dial2Top = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 48), rawTitaniumMat);
  dial2Top.position.set(-1.32, 1.3, -0.08);
  bodyGroup.add(dial2Top);

  // Small anodized red lock pip dial
  const dial3 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 32), darkAnodizedMat);
  dial3.position.set(-0.96, 1.19, 0.36);
  bodyGroup.add(dial3);
  const dial3Dot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), redAnodizedMat);
  dial3Dot.position.set(-0.96, 1.245, 0.36);
  bodyGroup.add(dial3Dot);

  // Cold-shoe cinema accessory rail (centered over optical axis)
  const shoeBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.56), darkAnodizedMat);
  shoeBase.position.set(0.32, 1.2, -0.08);
  bodyGroup.add(shoeBase);
  const shoeRailL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.56), rawTitaniumMat);
  shoeRailL.position.set(0.02, 1.245, -0.08);
  const shoeRailR = shoeRailL.clone();
  shoeRailR.position.x = 0.62;
  bodyGroup.add(shoeRailL, shoeRailR);

  // Right shoulder function button + knurled strap lugs
  const lugGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.14, 24);
  lugGeo.rotateZ(Math.PI / 2);
  const lugL = new THREE.Mesh(lugGeo, rawTitaniumMat);
  lugL.position.set(-1.84, 0.72, -0.06);
  const lugR = lugL.clone();
  lugR.position.x = 1.84;
  bodyGroup.add(lugL, lugR);

  // Side CFexpress door seam
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.1, 0.62), darkAnodizedMat);
  door.position.set(-1.8, -0.18, 0.04);
  bodyGroup.add(door);

  // Lens release button
  const releaseBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.09, 32), darkAnodizedMat);
  releaseBtn.rotation.x = Math.PI / 2;
  releaseBtn.position.set(-0.76, -0.58, 0.61);
  bodyGroup.add(releaseBtn);

  // ── 4. ELECTRONIC VIEWFINDER (EVF) + REAR TILT OLED MONITOR ─────────────
  const evfGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.06, 0.62, 0.1), {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  evfGeo.translate(0, 0, -0.21);
  const evf = new THREE.Mesh(evfGeo, graphiteBodyMat);
  evf.position.set(1.12, 0.94, -0.45);
  bodyGroup.add(evf);

  // Matte rubber eyecup
  const eyecup = createHollowRing(0.18, 0.27, 0.18, matteRubberMat, 0.03);
  eyecup.position.set(1.12, 0.86, -0.78);
  bodyGroup.add(eyecup);

  const evfGlass = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), glassFrontMat);
  evfGlass.rotation.y = Math.PI;
  evfGlass.position.set(1.12, 0.86, -0.73);
  bodyGroup.add(evfGlass);

  // Rear tilt OLED monitor frame
  const screenBezel = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 1.5, 0.09),
    darkAnodizedMat
  );
  screenBezel.position.set(0.1, -0.14, -0.66);
  bodyGroup.add(screenBezel);

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: screenTex,
    emissiveIntensity: 0.72,
    roughness: 0.18,
    metalness: 0.1,
  });
  const screenFace = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 1.32), screenMat);
  screenFace.rotation.y = Math.PI;
  screenFace.position.set(0.1, -0.14, -0.71);
  bodyGroup.add(screenFace);

  // Rear thumb control buttons
  const rearBtnPositions = [
    [-1.42, 0.22],
    [-1.42, -0.18],
    [-1.42, -0.58],
  ];
  rearBtnPositions.forEach(([bx, by], idx) => {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.07, 24),
      idx === 0 ? redAnodizedMat : darkAnodizedMat
    );
    btn.rotation.x = Math.PI / 2;
    btn.position.set(bx, by, -0.63);
    bodyGroup.add(btn);
  });

  // ── 5. TITANIUM MOUNT FLANGE & STACKED 8K CMOS SENSOR CAVITY ────────────
  const mountGroup = new THREE.Group();
  mountGroup.position.copy(lensAxis);
  bodyGroup.add(mountGroup);

  // Dark inner recess well (behind flange)
  const cavityBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.96, 0.96, 0.34, 64),
    matteRubberMat
  );
  cavityBack.rotation.x = Math.PI / 2;
  cavityBack.position.z = 0.44;
  mountGroup.add(cavityBack);

  // Copper thermal heatsink fins lining top & bottom of sensor cavity
  for (let i = -8; i <= 8; i++) {
    const finTop = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.1, 0.12), copperMat);
    finTop.position.set(i * 0.068, 0.44, 0.56);
    const finBot = finTop.clone();
    finBot.position.y = -0.44;
    mountGroup.add(finTop, finBot);
  }

  // Stacked 8K Full-Frame BSI CMOS Sensor Silicon Die (36x24mm ratio)
  const sensorBackplate = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.72, 0.06), darkAnodizedMat);
  sensorBackplate.position.z = 0.58;
  mountGroup.add(sensorBackplate);

  const sensorDie = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.62), sensorGlowMat);
  sensorDie.position.z = 0.618;
  mountGroup.add(sensorDie);

  // Optical low-pass crystal plate hovering slightly over sensor
  const olpf = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.66), glassOpticalMat);
  olpf.position.z = 0.642;
  mountGroup.add(olpf);

  // Brushed Titanium Flange Ring
  const flange = createHollowRing(0.84, 1.12, 0.14, rawTitaniumMat, 0.018);
  flange.position.z = 0.66;
  mountGroup.add(flange);

  // Inner matte light-baffle step ring
  const baffleInner = createHollowRing(0.76, 0.85, 0.1, darkAnodizedMat, 0.008);
  baffleInner.position.z = 0.65;
  mountGroup.add(baffleInner);

  // 4 machined flange Torx bolts
  [0.78, 2.35, 3.92, 5.5].forEach((a) => {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 12), darkAnodizedMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a) * 0.99, Math.sin(a) * 0.99, 0.735);
    mountGroup.add(bolt);
  });

  // 10 Gold electronic lens contact pins curving across top & bottom inner mount
  for (let i = 0; i < 6; i++) {
    const ang = 1.12 + (i / 5) * 0.9;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 12), goldPinMat);
    pin.position.set(Math.cos(ang) * 0.78, Math.sin(ang) * 0.78, 0.71);
    mountGroup.add(pin);
  }
  for (let i = 0; i < 4; i++) {
    const ang = 4.35 + (i / 3) * 0.72;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 12), goldPinMat);
    pin.position.set(Math.cos(ang) * 0.78, Math.sin(ang) * 0.78, 0.71);
    mountGroup.add(pin);
  }

  // Signature anodized red alignment dot on mount flange
  const alignDot = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 16), redAnodizedMat);
  alignDot.rotation.x = Math.PI / 2;
  alignDot.position.set(0, 1.0, 0.738);
  mountGroup.add(alignDot);

  // ── 6. 35mm T1.4 CINEMA PRIME LENS (9 EXPLODABLE OPTICAL GROUPS) ────────
  const explodedParts: ExplodedPart[] = [];
  const registerPart = (group: THREE.Group, baseZ: number, explodeZ: number, spinOffset = 0) => {
    group.position.z = baseZ;
    lensAssembly.add(group);
    explodedParts.push({ group, baseZ, explodeZ, baseY: 0, spinOffset });
  };

  // Part 1: Rear Bayonet Lock Ring
  const rearLock = new THREE.Group();
  rearLock.add(createHollowRing(0.72, 0.94, 0.16, rawTitaniumMat, 0.015));
  const rearBaffle = createHollowRing(0.62, 0.73, 0.14, darkAnodizedMat, 0.01);
  rearBaffle.position.z = 0.04;
  rearLock.add(rearBaffle);
  registerPart(rearLock, 0.8, 1.48);

  // Part 2: Rear Doublet Glass Group
  const rearGlass = new THREE.Group();
  rearGlass.add(createHollowRing(0.58, 0.72, 0.14, darkAnodizedMat, 0.012));
  rearGlass.add(createLensElement(0.6, 0.22, 0.06, 0.1, 0.08, glassOpticalMat));
  registerPart(rearGlass, 0.96, 2.08);

  // Part 3: Signature Anodized Crimson Tally / Spacer Ring
  const redRingGroup = new THREE.Group();
  redRingGroup.add(createHollowRing(0.84, 0.99, 0.12, tallyRingMat, 0.016));
  registerPart(redRingGroup, 1.11, 2.7);

  // Part 4: Mechanical 9-Blade Aperture Iris Assembly
  const irisGroup = new THREE.Group();
  const irisHousing = createHollowRing(0.7, 0.96, 0.12, darkAnodizedMat, 0.012);
  irisGroup.add(irisHousing);
  const apertureBlades: THREE.Group[] = [];
  const bladeCount = 9;
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.45, 0.08, 0.72, 0.42);
  bladeShape.lineTo(0.55, 0.62);
  bladeShape.quadraticCurveTo(0.24, 0.35, -0.02, 0.12);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.015, bevelEnabled: false });

  for (let i = 0; i < bladeCount; i++) {
    const pivot = new THREE.Group();
    const ang = (i / bladeCount) * Math.PI * 2;
    pivot.position.set(Math.cos(ang) * 0.68, Math.sin(ang) * 0.68, 0);
    pivot.rotation.z = ang + 1.95;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    pivot.add(blade);
    irisGroup.add(pivot);
    apertureBlades.push(pivot);
  }
  registerPart(irisGroup, 1.24, 3.35, 0.25);

  // Part 5: Mid-Barrel with 0.8-MOD Cinema Gear Teeth
  const midBarrel = new THREE.Group();
  midBarrel.add(createHollowRing(0.85, 0.99, 0.36, darkAnodizedMat, 0.014));
  midBarrel.add(createGearRing(0.95, 1.03, 0.26, 62, 0.042, knurlMat));
  registerPart(midBarrel, 1.44, 4.05);

  // Part 6: Center Aspherical Meniscus Glass Element
  const midGlass = new THREE.Group();
  midGlass.add(createHollowRing(0.66, 0.84, 0.14, darkAnodizedMat, 0.014));
  midGlass.add(createLensElement(0.68, 0.28, 0.08, 0.18, 0.06, glassFrontMat));
  registerPart(midGlass, 1.66, 4.78);

  // Part 7: Front Focus Barrel with Printed Scale & 0.8-MOD Gear Ring
  const focusRingGroup = new THREE.Group();
  const barrelShellGeo = new THREE.CylinderGeometry(1.01, 1.0, 0.52, 72, 1, true);
  barrelShellGeo.rotateX(Math.PI / 2);
  const barrelShell = new THREE.Mesh(barrelShellGeo, barrelScaleMat);
  // Rotate so markings face nicely upward/front-right
  barrelShell.rotation.z = Math.PI * 0.38;
  focusRingGroup.add(barrelShell);

  const frontInnerWall = createHollowRing(0.84, 0.99, 0.5, darkAnodizedMat, 0.015);
  focusRingGroup.add(frontInnerWall);

  const frontGear = createGearRing(0.97, 1.05, 0.22, 66, 0.04, darkAnodizedMat);
  frontGear.position.z = -0.14;
  focusRingGroup.add(frontGear);

  // Thin crisp crimson trim ring near front barrel edge
  const frontRedTrim = createHollowRing(0.97, 1.03, 0.04, redAnodizedMat, 0.008);
  frontRedTrim.position.z = 0.23;
  focusRingGroup.add(frontRedTrim);
  registerPart(focusRingGroup, 1.92, 5.55);

  // Part 8: Front Objective Large Convex Doublet Glass Element
  const frontGlass = new THREE.Group();
  frontGlass.add(createHollowRing(0.77, 0.96, 0.18, rawTitaniumMat, 0.016));
  const objLens = createLensElement(0.79, 0.34, 0.1, 0.24, 0.04, glassFrontMat);
  objLens.position.z = 0.02;
  frontGlass.add(objLens);
  registerPart(frontGlass, 2.22, 6.32);

  // Part 9: Matte Flared Cinema Lens Hood
  const hoodGroup = new THREE.Group();
  const hoodPts = [
    new THREE.Vector2(0.96, -0.22),
    new THREE.Vector2(1.06, -0.22),
    new THREE.Vector2(1.16, 0.22),
    new THREE.Vector2(1.12, 0.24),
    new THREE.Vector2(1.02, -0.14),
    new THREE.Vector2(0.94, -0.14),
  ];
  const hoodGeo = new THREE.LatheGeometry(hoodPts, 72);
  hoodGeo.rotateX(Math.PI / 2);
  hoodGeo.computeVertexNormals();
  const hoodMesh = new THREE.Mesh(hoodGeo, darkAnodizedMat);
  hoodGroup.add(hoodMesh);

  // Subtle ribbed inner baffle rings inside hood
  const baffle1 = createHollowRing(0.97, 1.02, 0.03, matteRubberMat, 0.004);
  baffle1.position.z = -0.02;
  const baffle2 = createHollowRing(1.02, 1.08, 0.03, matteRubberMat, 0.004);
  baffle2.position.z = 0.1;
  hoodGroup.add(baffle1, baffle2);
  registerPart(hoodGroup, 2.48, 7.12);

  // ── 7. VOLUMETRIC PROJECTION LIGHT CONE (Chapter 05 Ignition) ───────────
  const coneGeo = new THREE.ConeGeometry(2.6, 7.5, 48, 1, true);
  coneGeo.rotateX(-Math.PI / 2);
  coneGeo.translate(0, 0, 3.75);
  const lightConeMat = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0.0 },
      uColor: { value: new THREE.Color(0xff5b4a) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.8);
        float fade = smoothstep(0.0, 0.85, 1.0 - vUv.y) * smoothstep(0.0, 0.18, vUv.y);
        float a = edge * fade * uOpacity * 0.42;
        gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.92, 0.88), vUv.y * 0.55), a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const lightCone = new THREE.Mesh(coneGeo, lightConeMat);
  lightCone.position.set(0, 0, 2.38);
  lensAssembly.add(lightCone);

  // ── 8. SUBTLE GROUNDED STUDIO RING ──────────────────────────────────────
  const floorRingMat = new THREE.MeshBasicMaterial({
    color: 0xe03a2d,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const floorRing = new THREE.Mesh(new THREE.RingGeometry(2.55, 2.58, 96), floorRingMat);
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.set(0, -1.62, 0.4);
  root.add(floorRing);

  // Subtle dark reflective outer halo disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 64),
    new THREE.MeshBasicMaterial({
      color: 0x0c0c12,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.set(0, -1.63, 0.4);
  root.add(shadowDisc);

  // ── 9. FLOATING CINEMA DUST MOTES ───────────────────────────────────────
  const moteCount = 190;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const r = 3.2 + Math.random() * 8.5;
    const theta = Math.random() * Math.PI * 2;
    motePos[i * 3] = Math.cos(theta) * r;
    motePos[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
    motePos[i * 3 + 2] = Math.sin(theta) * r;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xf4eee6,
    size: 0.035,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const particles = new THREE.Points(moteGeo, moteMat);
  root.add(particles);

  const dispose = () => {
    const textures = [brushedTex, leatherTex, knurlTex, barrelTex, dialTex, sensorTex, screenTex];
    textures.forEach((t) => t.dispose());
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return {
    root,
    bodyGroup,
    lensAssembly,
    explodedParts,
    apertureBlades,
    focusRingGroup,
    sensorGlowMat,
    tallyRingMat,
    tallyLedMat,
    shutterButton,
    lightCone,
    lightConeMat,
    floorRingMat,
    particles,
    lensAxis,
    dispose,
  };
}

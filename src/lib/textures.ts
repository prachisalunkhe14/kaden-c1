import * as THREE from "three";

/**
 * Procedural PBR & artwork CanvasTextures — zero external network fetches,
 * crisp metallic grain, diamond knurling, leatherette grip, lens barrel scale,
 * stacked CMOS silicon grid, and rear cinema OLED viewfinder UI.
 */

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y++) {
    const shade = 110 + Math.floor(Math.sin(y * 0.43) * 10 + (Math.random() - 0.5) * 38);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 512, 1);
  }
  // Subtle micro streaks
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 40 + Math.random() * 200;
    const v = Math.random() > 0.5 ? 168 : 88;
    ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    ctx.fillRect(x, y, len, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createLeatheretteBump(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#222222";
  ctx.fillRect(0, 0, 512, 512);

  // Organic pebbled leatherette cells
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const rx = 2.5 + Math.random() * 3.8;
    const ry = 2.0 + Math.random() * 3.2;
    const grad = ctx.createRadialGradient(x, y, 0.2, x, y, Math.max(rx, ry));
    const bright = 140 + Math.floor(Math.random() * 90);
    grad.addColorStop(0, `rgb(${bright},${bright},${bright})`);
    grad.addColorStop(0.7, `rgb(${Math.floor(bright * 0.55)},${Math.floor(bright * 0.55)},${Math.floor(bright * 0.55)})`);
    grad.addColorStop(1, "rgba(15,15,15,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createDiamondKnurlBump(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = "#181818";
  ctx.fillRect(0, 0, 512, 128);

  const step = 12;
  ctx.lineWidth = 3.2;
  for (let i = -128; i < 640; i += step) {
    ctx.strokeStyle = "#d8d8d8";
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

export function createLensBarrelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 256);
  ctx.fillStyle = "#14161a";
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle brushed horizontal lines
  for (let y = 0; y < 256; y += 2) {
    const a = 0.03 + Math.random() * 0.04;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.fillRect(0, y, 1024, 1);
  }

  // Distance scale markings
  ctx.fillStyle = "rgba(244,242,239,0.88)";
  ctx.font = "500 22px monospace";
  ctx.textAlign = "center";
  const marks = [
    { x: 110, label: "0.3m" },
    { x: 205, label: "0.5" },
    { x: 300, label: "0.8" },
    { x: 390, label: "1.2" },
    { x: 485, label: "2" },
    { x: 575, label: "5" },
    { x: 665, label: "∞" },
  ];
  for (const m of marks) {
    ctx.fillRect(m.x - 1, 72, 2, 22);
    ctx.fillText(m.label, m.x, 56);
  }

  // Fine minor ticks
  ctx.fillStyle = "rgba(244,242,239,0.4)";
  for (let x = 110; x <= 665; x += 22) {
    ctx.fillRect(x, 80, 1, 14);
  }

  // Engraved brand & focal specs on top of barrel
  ctx.fillStyle = "rgba(244,242,239,0.92)";
  ctx.font = "600 28px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("KADEN  OPTICS", 72, 180);

  ctx.fillStyle = "#e03a2d";
  ctx.font = "600 26px monospace";
  ctx.fillText("35mm  T1.4  ASPH", 360, 180);

  ctx.fillStyle = "rgba(244,242,239,0.55)";
  ctx.font = "500 20px monospace";
  ctx.fillText("Ø77  FF", 760, 180);

  // Anodized crimson index marker diamond
  ctx.fillStyle = "#e03a2d";
  ctx.beginPath();
  ctx.moveTo(390, 108);
  ctx.lineTo(398, 122);
  ctx.lineTo(382, 122);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createTopDialTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#1d2026";
  ctx.fillRect(0, 0, 512, 512);

  // Circular brushed concentric sheen
  for (let r = 20; r < 252; r += 2) {
    const shade = 26 + Math.floor(Math.sin(r * 0.3) * 4 + Math.random() * 6);
    ctx.strokeStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Labels around outer ring
  const labels = ["24", "30", "48", "60", "120", "A", "C1", "C2"];
  ctx.font = "600 30px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  labels.forEach((lbl, idx) => {
    const ang = (idx / labels.length) * Math.PI * 2 - Math.PI / 2;
    const x = 256 + Math.cos(ang) * 182;
    const y = 256 + Math.sin(ang) * 182;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = lbl === "24" ? "#e03a2d" : "rgba(244,242,239,0.85)";
    ctx.fillText(lbl, 0, 0);
    ctx.restore();
  });

  // Inner red pip
  ctx.fillStyle = "#e03a2d";
  ctx.beginPath();
  ctx.arc(256, 130, 6, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSensorTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 340);

  // Iridescent silicon wafer diagonal gradient
  const grad = ctx.createLinearGradient(0, 0, 512, 340);
  grad.addColorStop(0.0, "#101b24");
  grad.addColorStop(0.22, "#194f5e");
  grad.addColorStop(0.45, "#4c1a24");
  grad.addColorStop(0.68, "#183e49");
  grad.addColorStop(0.85, "#4c3518");
  grad.addColorStop(1.0, "#12131c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 340);

  // Micro-lens silicon Bayer grid lines
  ctx.strokeStyle = "rgba(180,235,255,0.12)";
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 340);
    ctx.stroke();
  }
  for (let y = 0; y < 340; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Diagonal specular shimmer bar
  const sheen = ctx.createLinearGradient(120, 0, 380, 340);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.45, "rgba(224,58,45,0.28)");
  sheen.addColorStop(0.55, "rgba(120,240,255,0.34)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 340);

  // Inner active area frame border
  ctx.strokeStyle = "rgba(218,175,90,0.45)";
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, 492, 320);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRearScreenTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 432);

  // Deep moody cinema scene inside viewfinder preview
  const bg = ctx.createLinearGradient(0, 0, 768, 432);
  bg.addColorStop(0, "#0b0e14");
  bg.addColorStop(0.5, "#191c26");
  bg.addColorStop(0.76, "#2c1718");
  bg.addColorStop(1, "#07080a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 432);

  // Subtle anamorphic horizon glow
  const glow = ctx.createRadialGradient(384, 210, 20, 384, 210, 290);
  glow.addColorStop(0, "rgba(224, 58, 45, 0.28)");
  glow.addColorStop(0.5, "rgba(255, 190, 130, 0.08)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 768, 432);

  // 2.39:1 cinema letterbox frame guides
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, 0, 768, 56);
  ctx.fillRect(0, 376, 768, 56);
  ctx.strokeStyle = "rgba(244,242,239,0.28)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 56, 732, 320);

  // Center crosshair
  ctx.strokeStyle = "rgba(244,242,239,0.45)";
  ctx.beginPath();
  ctx.moveTo(368, 216);
  ctx.lineTo(400, 216);
  ctx.moveTo(384, 200);
  ctx.lineTo(384, 232);
  ctx.stroke();

  // Top telemetry bar
  ctx.fillStyle = "#e03a2d";
  ctx.beginPath();
  ctx.arc(38, 29, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f4f2ef";
  ctx.font = "600 18px monospace";
  ctx.fillText("REC", 56, 35);
  ctx.fillStyle = "rgba(244,242,239,0.75)";
  ctx.fillText("8K RAW  2.39:1  24.000", 130, 35);
  ctx.fillStyle = "#f4f2ef";
  ctx.textAlign = "right";
  ctx.fillText("TC 01:14:22:08", 740, 35);

  // Bottom telemetry bar
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(244,242,239,0.72)";
  ctx.font = "500 17px monospace";
  ctx.fillText("T1.4    180.0°    ISO 800    5600K", 30, 408);

  // Battery icon right
  ctx.strokeStyle = "rgba(244,242,239,0.75)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(692, 396, 42, 16);
  ctx.fillStyle = "#e03a2d";
  ctx.fillRect(695, 399, 28, 10);
  ctx.fillStyle = "rgba(244,242,239,0.75)";
  ctx.fillRect(734, 400, 4, 8);

  // Tiny waveform graph bottom left corner of frame
  ctx.strokeStyle = "rgba(120,235,200,0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 0; x < 110; x += 3) {
    const wy = 354 - Math.sin(x * 0.14) * 14 - Math.abs(Math.cos(x * 0.31)) * 18;
    if (x === 0) ctx.moveTo(34 + x, wy);
    else ctx.lineTo(34 + x, wy);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

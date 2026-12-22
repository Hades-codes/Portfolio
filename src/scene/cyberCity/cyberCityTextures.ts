import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTex(canvas: HTMLCanvasElement, anisotropy = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Skyscraper emissive window facade with colorful neon strip clusters.
 */
export function createSkyscraperFacadeTexture(variant: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#090814';
  ctx.fillRect(0, 0, 256, 512);

  const palettes = [
    ['#22D3EE', '#818CF8', '#A855F7', '#F472B6'],
    ['#FF0033', '#A855F7', '#38BDF8', '#E2E8F0'],
    ['#34D399', '#22D3EE', '#6366F1', '#FBBF24'],
    ['#C084FC', '#F472B6', '#60A5FA', '#E0F2FE'],
  ];
  const pal = palettes[variant % palettes.length];
  let seed = (variant + 1) * 9173;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Faint structural mullions
  ctx.fillStyle = '#141226';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 2, 512);
  }
  for (let y = 0; y < 512; y += 16) {
    ctx.fillRect(0, y, 256, 1);
  }

  // Lit windows with floor density bands
  for (let row = 1; row < 31; row++) {
    const bandActive = rand() > 0.22;
    for (let col = 0; col < 8; col++) {
      if (!bandActive && rand() > 0.12) continue;
      if (rand() > 0.56) continue;
      const color = pal[Math.floor(rand() * pal.length)];
      const alpha = 0.28 + rand() * 0.65;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(col * 32 + 5, row * 16 + 4, 22, 8);
    }
  }
  ctx.globalAlpha = 1;

  // Vertical neon edge strip on alternating variants
  if (variant % 2 === 0) {
    const stripColor = pal[0];
    ctx.fillStyle = stripColor;
    ctx.shadowColor = stripColor;
    ctx.shadowBlur = 12;
    ctx.fillRect(variant % 4 === 0 ? 6 : 244, 0, 5, 512);
    ctx.shadowBlur = 0;
  }

  const tex = finalizeTex(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Giant central hero cyberpunk billboard inspired by the central exhibition marquee.
 */
export function createHeroCenterBillboardTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  const bg = ctx.createLinearGradient(0, 0, 1024, 512);
  bg.addColorStop(0, '#0C0818');
  bg.addColorStop(0.5, '#190B24');
  bg.addColorStop(1, '#091628');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle diagonal stripes & circuit frame
  ctx.strokeStyle = 'rgba(255, 0, 51, 0.22)';
  ctx.lineWidth = 2;
  for (let i = -512; i < 1536; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 260, 512);
    ctx.stroke();
  }

  // Outer glowing border
  ctx.strokeStyle = '#FF0033';
  ctx.lineWidth = 5;
  ctx.shadowColor = '#FF0033';
  ctx.shadowBlur = 18;
  ctx.strokeRect(20, 20, 984, 472);
  ctx.shadowBlur = 0;

  // Cyan inner crosshair ticks
  ctx.strokeStyle = '#22D3EE';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 952, 440);

  // Giant bold title
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = '#22D3EE';
  ctx.shadowBlur = 24;
  ctx.font = '800 132px "Orbitron", "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VINEET', 512, 224);
  ctx.shadowBlur = 0;

  // Red cyber tag bar
  ctx.fillStyle = '#FF0033';
  ctx.fillRect(292, 314, 440, 44);
  ctx.fillStyle = '#07060D';
  ctx.font = '700 24px "Chakra Petch", sans-serif';
  ctx.fillText('FULL-STACK  //  AI SYSTEMS', 512, 336);

  // Quiet bottom telemetry strip
  ctx.fillStyle = '#22D3EE';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText('05 INTERACTIVE EXHIBITIONS  ·  VIT PUNE  ·  2026', 512, 412);

  return finalizeTex(c, 8);
}

/**
 * Sound-system / spectrum analyzer holographic panel (inspired by Screenshot 3 left billboard).
 */
export function createSpectrumBillboardTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 768);
  ctx.fillStyle = 'rgba(8, 22, 48, 0.92)';
  ctx.fillRect(0, 0, 512, 768);

  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 10;
  ctx.shadowColor = '#38BDF8';
  ctx.shadowBlur = 18;
  ctx.strokeRect(16, 16, 480, 736);
  ctx.shadowBlur = 0;

  // Top equalizer bars
  const barCount = 14;
  for (let i = 0; i < barCount; i++) {
    const h = 40 + Math.abs(Math.sin(i * 0.72 + 0.4)) * 180;
    ctx.fillStyle = i % 3 === 0 ? '#67E8F9' : '#3B82F6';
    for (let y = 0; y < h; y += 16) {
      ctx.fillRect(48 + i * 30, 260 - y, 22, 11);
    }
  }

  // Dual speaker rings
  for (const cx of [140, 372]) {
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, 380, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, 380, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, 380, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#E0F2FE';
    ctx.fill();
  }

  ctx.fillStyle = '#BAE6FD';
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.fillText('NEURAL AUDIO', 48, 520);
  ctx.fillStyle = '#38BDF8';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText('STT -> LLM -> TTS', 48, 560);
  ctx.fillText('BARGE-IN GUARD: ON', 48, 598);

  // Horizontal wave bars
  ctx.fillStyle = '#22D3EE';
  for (let row = 0; row < 5; row++) {
    ctx.fillRect(48, 636 + row * 18, 180 + ((row * 97) % 220), 8);
  }

  return finalizeTex(c, 8);
}

/**
 * Tall vertical neon signage strip (inspired by dense Japanese/cyber alley signs).
 */
export function createVerticalSignTexture(
  label: string,
  sub: string,
  primaryHex: string,
  secondaryHex: string,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 768);
  ctx.fillStyle = 'rgba(10, 8, 22, 0.88)';
  ctx.fillRect(0, 0, 256, 768);

  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 8;
  ctx.shadowColor = primaryHex;
  ctx.shadowBlur = 16;
  ctx.strokeRect(12, 12, 232, 744);
  ctx.shadowBlur = 0;

  // Vertical glyphs stacked down the sign
  ctx.fillStyle = primaryHex;
  ctx.font = '700 66px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = label.slice(0, 8).split('');
  const step = Math.min(76, 560 / Math.max(1, chars.length));
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, 128, 110 + idx * step);
  });

  ctx.fillStyle = secondaryHex;
  ctx.fillRect(28, 660, 200, 62);
  ctx.fillStyle = '#07060D';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(sub, 128, 691);

  return finalizeTex(c, 4);
}

/**
 * Wide cyan/white retro matrix terminal billboard (like Screenshot 2 & 3 'VIRTUAL' / 'USER FONT').
 */
export function createMatrixBillboardTexture(
  headline: string,
  lines: string[],
  accentHex: string,
  secondaryHex: string,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 384);
  ctx.fillStyle = 'rgba(7, 12, 24, 0.88)';
  ctx.fillRect(0, 0, 768, 384);

  // Subtle horizontal wireframe horizon
  ctx.strokeStyle = `${accentHex}33`;
  ctx.lineWidth = 1.5;
  for (let y = 220; y < 384; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(768, y);
    ctx.stroke();
  }
  for (let x = -120; x < 900; x += 64) {
    ctx.beginPath();
    ctx.moveTo(384 + (x - 384) * 0.25, 220);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 16;
  ctx.strokeRect(14, 14, 740, 356);
  ctx.shadowBlur = 0;

  // Caution diagonal stripe header corner
  ctx.fillStyle = secondaryHex;
  ctx.fillRect(520, 32, 210, 32);
  ctx.fillStyle = '#07060D';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('NEXUS // 2026', 625, 54);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 18;
  ctx.font = '800 84px "Orbitron", "Chakra Petch", sans-serif';
  ctx.fillText(headline, 44, 134);
  ctx.shadowBlur = 0;

  ctx.fillStyle = accentHex;
  ctx.font = '500 24px "JetBrains Mono", monospace';
  lines.forEach((line, i) => {
    ctx.fillText(line, 46, 198 + i * 38);
  });

  // Barcode accent
  ctx.fillStyle = '#E2E8F0';
  for (let x = 520; x < 720; x += 7) {
    if ((x * 13) % 5 !== 0) {
      ctx.fillRect(x, 286, (x % 3) + 2, 54);
    }
  }

  return finalizeTex(c, 8);
}

/**
 * Floating red neon tutorial keycap texture ('W', 'A', 'S', 'D', 'SPACE').
 */
export function createKeycapTexture(label: string, wide = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(wide ? 512 : 256, 256);
  ctx.clearRect(0, 0, c.width, c.height);

  const pad = 20;
  const r = 34;
  const w = c.width - pad * 2;
  const h = c.height - pad * 2;

  ctx.strokeStyle = '#FF0033';
  ctx.lineWidth = 14;
  ctx.shadowColor = '#FF0033';
  ctx.shadowBlur = 22;

  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(pad + w - r, pad);
  ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r);
  ctx.lineTo(pad + w, pad + h - r);
  ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h);
  ctx.lineTo(pad + r, pad + h);
  ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - r);
  ctx.lineTo(pad, pad + r);
  ctx.quadraticCurveTo(pad, pad, pad + r, pad);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 0, 51, 0.08)';
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FF0033';
  ctx.font = wide
    ? '700 84px "Chakra Petch", sans-serif'
    : '700 120px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, c.width / 2, c.height / 2 + 4);

  return finalizeTex(c, 4);
}

/**
 * Station guardian badge texture ('!' when undiscovered, checkmark when visited).
 */
export function createGuardianBadgeTexture(visited: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = visited ? '#22D3EE' : '#FF0033';
  ctx.shadowBlur = 28;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = visited ? '#0EA5E9' : '#FF0033';
  ctx.strokeStyle = visited ? '#0EA5E9' : '#FF0033';
  if (visited) {
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(82, 132);
    ctx.lineTo(116, 166);
    ctx.lineTo(176, 94);
    ctx.stroke();
  } else {
    ctx.font = '800 144px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 128, 136);
  }

  return finalizeTex(c, 4);
}

/**
 * Dedicated About hologram canvas showing profile credentials and portrait frame.
 * Draws the user's real monochrome portrait asynchronously onto the texture when loaded.
 */
export function createAboutHologramTexture(portraitUrl: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(640, 820);

  const drawFrame = (img?: HTMLImageElement) => {
    ctx.fillStyle = '#090713';
    ctx.fillRect(0, 0, 640, 820);

    // Outer neon border
    ctx.strokeStyle = '#FF0033';
    ctx.lineWidth = 8;
    ctx.shadowColor = '#FF0033';
    ctx.shadowBlur = 18;
    ctx.strokeRect(14, 14, 612, 792);
    ctx.shadowBlur = 0;

    // Portrait frame
    ctx.save();
    ctx.beginPath();
    ctx.rect(48, 48, 544, 520);
    ctx.clip();
    if (img) {
      const scale = Math.max(544 / img.width, 520 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, 48 + (544 - dw) / 2, 48 + (520 - dh) * 0.35, dw, dh);
      // subtle cool-monochrome scan tint
      ctx.fillStyle = 'rgba(10, 6, 20, 0.18)';
      ctx.fillRect(48, 48, 544, 520);
    } else {
      ctx.fillStyle = '#151226';
      ctx.fillRect(48, 48, 544, 520);
      ctx.fillStyle = '#FF0033';
      ctx.font = '700 42px "Orbitron", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VINEET W.', 320, 310);
    }
    ctx.restore();

    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, 544, 520);

    // Info footer
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FF0033';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('06 // PROFILE & DOSSIER', 48, 616);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 38px "Chakra Petch", sans-serif';
    ctx.fillText('VINEET WATHURKAR', 48, 668);

    ctx.fillStyle = '#22D3EE';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText('VIT PUNE · B.TECH IT · CGPA 8.41', 48, 712);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '500 20px "DM Sans", sans-serif';
    ctx.fillText('Ex-Intern @ MAA Meditation & Wellness', 48, 754);
  };

  drawFrame();
  const tex = finalizeTex(c, 8);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    drawFrame(img);
    tex.needsUpdate = true;
  };
  img.src = portraitUrl;

  return tex;
}

/**
 * Framed project hologram card combining the high-res procedural project plate
 * with crisp neon header/footer bars inside the 3D world.
 */
export function createStationHoloScreenTexture(
  plateCanvas: HTMLCanvasElement,
  sequence: string,
  title: string,
  category: string,
  accentHex: string,
  statusLabel: string,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 680);
  ctx.fillStyle = '#080712';
  ctx.fillRect(0, 0, 1024, 680);

  // Outer glowing neon bezel
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 18;
  ctx.strokeRect(14, 14, 996, 652);
  ctx.shadowBlur = 0;

  // Header strip
  ctx.fillStyle = accentHex;
  ctx.fillRect(30, 30, 108, 44);
  ctx.fillStyle = '#07060D';
  ctx.font = '800 26px "Orbitron", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sequence, 84, 52);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 32px "Chakra Petch", sans-serif';
  ctx.fillText(title.toUpperCase(), 158, 52);

  ctx.textAlign = 'right';
  ctx.fillStyle = accentHex;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(statusLabel, 992, 52);

  // Embedded procedural system plate
  ctx.drawImage(plateCanvas, 30, 92, 964, 500);
  ctx.strokeStyle = `${accentHex}88`;
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 92, 964, 500);

  // Footer CTA bar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(category.toUpperCase(), 34, 628);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Chakra Petch", sans-serif';
  ctx.fillText('PRESS [E] TO INSPECT ->', 990, 628);

  return finalizeTex(c, 8);
}

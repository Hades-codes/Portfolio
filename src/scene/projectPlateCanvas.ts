import type { ProjectRecord } from '../data/projects';

const PLATE_WIDTH = 1600;
const PLATE_HEIGHT = 900;

function drawHairlineGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  step = 80,
  alpha = 0.055,
) {
  ctx.save();
  ctx.strokeStyle = `rgba(242, 243, 247, ${alpha})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

function drawCornerTicks(ctx: CanvasRenderingContext2D, w: number, h: number, accent: string) {
  const m = 48;
  const len = 22;
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(m, m + len);
  ctx.lineTo(m, m);
  ctx.lineTo(m + len, m);
  // Top-right
  ctx.moveTo(w - m - len, m);
  ctx.lineTo(w - m, m);
  ctx.lineTo(w - m, m + len);
  // Bottom-left
  ctx.moveTo(m, h - m - len);
  ctx.lineTo(m, h - m);
  ctx.lineTo(m + len, h - m);
  // Bottom-right
  ctx.moveTo(w - m - len, h - m);
  ctx.lineTo(w - m, h - m);
  ctx.lineTo(w - m, h - m - len);
  ctx.stroke();
  ctx.restore();
}

function drawPlateChrome(ctx: CanvasRenderingContext2D, w: number, h: number, project: ProjectRecord) {
  ctx.save();
  // Top hairline metadata
  ctx.fillStyle = 'rgba(242, 243, 247, 0.72)';
  ctx.font = '500 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`${project.sequence}  /  ${project.content.domainCode}`, 84, 92);

  ctx.fillStyle = 'rgba(155, 162, 180, 0.85)';
  ctx.textAlign = 'right';
  ctx.fillText(project.content.category.toUpperCase(), w - 84, 92);
  ctx.textAlign = 'left';

  // Horizontal rule under header
  ctx.strokeStyle = 'rgba(242, 243, 247, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(84, 114);
  ctx.lineTo(w - 84, 114);
  ctx.stroke();

  // Bottom honest provenance label
  ctx.strokeStyle = 'rgba(242, 243, 247, 0.12)';
  ctx.beginPath();
  ctx.moveTo(84, h - 110);
  ctx.lineTo(w - 84, h - 110);
  ctx.stroke();

  ctx.fillStyle = 'rgba(242, 243, 247, 0.92)';
  ctx.font = '600 32px "Bricolage Grotesque", ui-sans-serif, sans-serif';
  ctx.fillText(project.content.title, 84, h - 62);

  ctx.fillStyle = 'rgba(155, 162, 180, 0.85)';
  ctx.font = '400 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText('CONCEPTUAL SYSTEM PLATE · VERIFIED CAPTURES PENDING', w - 84, h - 64);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawSignalWavePlate(ctx: CanvasRenderingContext2D, w: number, h: number, accent: string, secondary: string) {
  // Architectural dark gradient backdrop
  const bg = ctx.createRadialGradient(w * 0.52, h * 0.48, 80, w * 0.5, h * 0.5, w * 0.62);
  bg.addColorStop(0, '#18131E');
  bg.addColorStop(0.55, '#0D0F16');
  bg.addColorStop(1, '#07080B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  drawHairlineGrid(ctx, w, h, 80, 0.05);

  const midY = h * 0.48;
  // Horizontal dialogue lane rules
  ctx.strokeStyle = 'rgba(242, 243, 247, 0.1)';
  ctx.lineWidth = 1;
  [-155, -78, 0, 78, 155].forEach((offset) => {
    ctx.beginPath();
    ctx.moveTo(140, midY + offset);
    ctx.lineTo(w - 140, midY + offset);
    ctx.stroke();
  });

  // Assistant output wave (dampened on right of interruption gate)
  const gateX = w * 0.56;
  ctx.save();
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2.6;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  for (let x = 140; x <= w - 140; x += 4) {
    const t = (x - 140) / (w - 280);
    const damp = x > gateX ? Math.exp(-(x - gateX) / 95) : 1;
    const amp = (42 + 46 * Math.sin(t * Math.PI)) * damp;
    const y = midY - 78 + Math.sin(x * 0.022) * amp * Math.cos(x * 0.0085);
    if (x === 140) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Subtle echo harmonic
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  for (let x = 140; x <= gateX + 90; x += 4) {
    const damp = x > gateX ? Math.exp(-(x - gateX) / 55) : 1;
    const y = midY - 78 + Math.sin(x * 0.036 + 1.2) * 32 * damp;
    if (x === 140) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  // User interruption impulse wave (activates sharply at gate)
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 140; x <= w - 140; x += 4) {
    const env = x < gateX - 60 ? 0.08 : Math.min(1, (x - (gateX - 60)) / 90);
    const pulse = Math.sin((x - gateX) * 0.048) * Math.exp(-Math.pow((x - (gateX + 165)) / 240, 2));
    const y = midY + 78 + pulse * 96 * env;
    if (x === 140) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  // Interruption Gate vertical cut
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(gateX, 180);
  ctx.lineTo(gateX, h - 180);
  ctx.stroke();
  ctx.setLineDash([]);

  // Soft vertical highlight strip at gate
  const strip = ctx.createLinearGradient(gateX - 60, 0, gateX + 60, 0);
  strip.addColorStop(0, 'rgba(225, 29, 72, 0)');
  strip.addColorStop(0.5, 'rgba(225, 29, 72, 0.14)');
  strip.addColorStop(1, 'rgba(225, 29, 72, 0)');
  ctx.fillStyle = strip;
  ctx.fillRect(gateX - 60, 180, 120, h - 360);

  // Lane Labels
  ctx.fillStyle = 'rgba(212, 228, 247, 0.78)';
  ctx.font = '500 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('ACTIVE RESPONSE STREAM', 148, midY - 122);
  ctx.fillStyle = 'rgba(255, 164, 180, 0.9)';
  ctx.fillText('BARGE-IN OVERRIDE SIGNAL', 148, midY + 132);
  ctx.fillStyle = accent;
  ctx.fillText('INTERRUPTION GATE', gateX + 16, 206);
  ctx.restore();

  // Gate marker ring
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(gateX, midY, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#07080B';
  ctx.beginPath();
  ctx.arc(gateX, midY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawNodeArchitecturePlate(ctx: CanvasRenderingContext2D, w: number, h: number, accent: string, secondary: string) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0C1018');
  bg.addColorStop(0.5, '#0F131D');
  bg.addColorStop(1, '#07080B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  drawHairlineGrid(ctx, w, h, 64, 0.048);

  // Three architectural tiers
  const cols = [
    { x: 220, title: 'INTAKE', nodes: ['Policy Query', 'Claim Record', 'Document Ref'] },
    { x: 640, title: 'VALIDATION', nodes: ['Schema Check', 'Category Route', 'Priority Queue'] },
    { x: 1060, title: 'REVIEW', nodes: ['Analyst Desk', 'Audit Log'] },
  ];

  // Draw crisp orthogonal routing lines first
  ctx.save();
  ctx.strokeStyle = 'rgba(212, 228, 247, 0.28)';
  ctx.lineWidth = 1.6;
  const colYs = [
    [300, 445, 590],
    [300, 445, 590],
    [372, 518],
  ];
  const cardW = 290;
  const cardH = 88;

  // Intake -> Validation
  for (let i = 0; i < 3; i++) {
    const startX = cols[0].x + cardW;
    const startY = colYs[0][i] + cardH / 2;
    const endX = cols[1].x;
    const endY = colYs[1][i] + cardH / 2;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + 64, startY);
    ctx.lineTo(endX - 64, endY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }
  // Cross highlight path
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cols[0].x + cardW, colYs[0][1] + cardH / 2);
  ctx.lineTo(cols[0].x + cardW + 64, colYs[0][1] + cardH / 2);
  ctx.lineTo(cols[1].x - 64, colYs[1][1] + cardH / 2);
  ctx.lineTo(cols[1].x, colYs[1][1] + cardH / 2);
  ctx.lineTo(cols[1].x + cardW, colYs[1][1] + cardH / 2);
  ctx.lineTo(cols[1].x + cardW + 64, colYs[1][1] + cardH / 2);
  ctx.lineTo(cols[2].x - 64, colYs[2][0] + cardH / 2);
  ctx.lineTo(cols[2].x, colYs[2][0] + cardH / 2);
  ctx.stroke();

  // Validation -> Review
  ctx.strokeStyle = 'rgba(212, 228, 247, 0.24)';
  ctx.lineWidth = 1.6;
  const edges: [number, number][] = [
    [0, 0],
    [2, 1],
    [1, 1],
  ];
  for (const [from, to] of edges) {
    const startX = cols[1].x + cardW;
    const startY = colYs[1][from] + cardH / 2;
    const endX = cols[2].x;
    const endY = colYs[2][to] + cardH / 2;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + 64, startY);
    ctx.lineTo(endX - 64, endY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }
  ctx.restore();

  // Draw cards
  cols.forEach((col, cIdx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(155, 162, 180, 0.85)';
    ctx.font = '500 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`0${cIdx + 1} · ${col.title}`, col.x, 250);
    ctx.restore();

    col.nodes.forEach((label, nIdx) => {
      const y = colYs[cIdx][nIdx];
      const isHighlight = (cIdx === 0 && nIdx === 1) || (cIdx === 1 && nIdx === 1) || (cIdx === 2 && nIdx === 0);
      ctx.save();
      ctx.fillStyle = isHighlight ? '#161B26' : '#0E121B';
      ctx.strokeStyle = isHighlight ? accent : 'rgba(242, 243, 247, 0.16)';
      ctx.lineWidth = isHighlight ? 2 : 1;
      ctx.fillRect(col.x, y, cardW, cardH);
      ctx.strokeRect(col.x, y, cardW, cardH);

      ctx.fillStyle = isHighlight ? '#F2F3F7' : 'rgba(242, 243, 247, 0.78)';
      ctx.font = '500 22px "Bricolage Grotesque", ui-sans-serif, sans-serif';
      ctx.fillText(label, col.x + 26, y + 48);

      ctx.fillStyle = isHighlight ? secondary : 'rgba(155, 162, 180, 0.6)';
      ctx.font = '400 13px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`STAGE 0${cIdx + 1}.${nIdx + 1}`, col.x + 26, y + 70);
      ctx.restore();
    });
  });

  // Subtle architectural band
  ctx.save();
  ctx.strokeStyle = 'rgba(212, 228, 247, 0.08)';
  ctx.strokeRect(160, 195, w - 320, 520);
  ctx.restore();
}

function drawPipelineMatrixPlate(ctx: CanvasRenderingContext2D, w: number, h: number, accent: string, secondary: string) {
  const bg = ctx.createLinearGradient(0, h, w, 0);
  bg.addColorStop(0, '#07080B');
  bg.addColorStop(0.55, '#0D121D');
  bg.addColorStop(1, '#121826');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  drawHairlineGrid(ctx, w, h, 80, 0.045);

  const lanes = [
    { name: 'SAVED', x: 140, bars: [0.15, 0.35, 0.62, 0.44] },
    { name: 'APPLIED', x: 475, bars: [0.22, 0.58, 0.74, 0.3, 0.52] },
    { name: 'INTERVIEW', x: 810, bars: [0.46, 0.82, 0.6] },
    { name: 'RESOLVED', x: 1145, bars: [0.38, 0.54] },
  ];
  const laneW = 305;

  lanes.forEach((lane, lIdx) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 243, 247, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(lane.x, 190, laneW, 520);

    // Header band
    ctx.fillStyle = lIdx === 2 ? 'rgba(147, 197, 253, 0.12)' : 'rgba(242, 243, 247, 0.04)';
    ctx.fillRect(lane.x, 190, laneW, 52);

    ctx.fillStyle = lIdx === 2 ? accent : 'rgba(242, 243, 247, 0.84)';
    ctx.font = '500 16px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(lane.name, lane.x + 20, 222);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(155, 162, 180, 0.75)';
    ctx.fillText(`0${lIdx + 1}`, lane.x + laneW - 20, 222);
    ctx.textAlign = 'left';

    // Schematic role rows (abstract bars — zero fake companies)
    lane.bars.forEach((len, bIdx) => {
      const cardY = 266 + bIdx * 84;
      ctx.fillStyle = lIdx === 2 && bIdx === 1 ? '#182132' : '#0F1420';
      ctx.strokeStyle = lIdx === 2 && bIdx === 1 ? secondary : 'rgba(242, 243, 247, 0.1)';
      ctx.lineWidth = lIdx === 2 && bIdx === 1 ? 1.8 : 1;
      ctx.fillRect(lane.x + 18, cardY, laneW - 36, 66);
      ctx.strokeRect(lane.x + 18, cardY, laneW - 36, 66);

      // Abstract progress & title lines
      ctx.fillStyle = lIdx === 2 && bIdx === 1 ? '#F2F3F7' : 'rgba(242, 243, 247, 0.42)';
      ctx.fillRect(lane.x + 34, cardY + 20, (laneW - 88) * Math.max(0.35, len), 6);
      ctx.fillStyle = lIdx === 2 && bIdx === 1 ? accent : 'rgba(155, 162, 180, 0.28)';
      ctx.fillRect(lane.x + 34, cardY + 38, (laneW - 88) * Math.max(0.22, len * 0.65), 4);
    });
    ctx.restore();
  });

  // Transition arc from APPLIED -> INTERVIEW
  ctx.save();
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(475 + laneW - 18, 382);
  ctx.bezierCurveTo(790, 340, 795, 382, 810 + 18, 382);
  ctx.stroke();
  ctx.restore();
}

function drawSpectralOpticsPlate(ctx: CanvasRenderingContext2D, w: number, h: number, accent: string, secondary: string) {
  const bg = ctx.createRadialGradient(w * 0.36, h * 0.5, 40, w * 0.42, h * 0.5, w * 0.68);
  bg.addColorStop(0, '#0D1E1A');
  bg.addColorStop(0.5, '#091012');
  bg.addColorStop(1, '#07080B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  drawHairlineGrid(ctx, w, h, 72, 0.048);

  // Stylized geometric leaf venation blueprint (left-center)
  const cx = w * 0.35;
  const cy = h * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.42);

  // Outer leaf contour
  ctx.beginPath();
  ctx.moveTo(-250, 0);
  ctx.bezierCurveTo(-150, -190, 120, -210, 265, 0);
  ctx.bezierCurveTo(120, 210, -150, 190, -250, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(110, 231, 183, 0.06)';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Midrib
  ctx.beginPath();
  ctx.moveTo(-290, 0);
  ctx.lineTo(265, 0);
  ctx.strokeStyle = 'rgba(212, 228, 247, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Lateral veins
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.45)';
  ctx.lineWidth = 1.2;
  for (let i = -180; i <= 180; i += 52) {
    const reach = (1 - Math.abs(i) / 285) * 140;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.quadraticCurveTo(i + 35, -reach * 0.55, i + 68, -reach);
    ctx.moveTo(i, 0);
    ctx.quadraticCurveTo(i + 35, reach * 0.55, i + 68, reach);
    ctx.stroke();
  }

  // Sampling reticle squares (inspection regions)
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 1.5;
  [
    { x: -42, y: -56, s: 76 },
    { x: 64, y: 20, s: 58 },
  ].forEach((r) => {
    ctx.strokeRect(r.x - r.s / 2, r.y - r.s / 2, r.s, r.s);
    ctx.fillStyle = 'rgba(212, 228, 247, 0.08)';
    ctx.fillRect(r.x - r.s / 2, r.y - r.s / 2, r.s, r.s);
  });
  ctx.restore();

  // Right side: Conceptual feature-channel / spectral band grid
  const gx = 920;
  const gy = 230;
  ctx.save();
  ctx.fillStyle = 'rgba(155, 162, 180, 0.85)';
  ctx.font = '500 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('CONVOLUTIONAL FEATURE MAPS (SCHEMATIC)', gx, gy - 22);

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const bx = gx + col * 132;
      const by = gy + row * 126;
      ctx.fillStyle = '#0D1416';
      ctx.strokeStyle = 'rgba(242, 243, 247, 0.14)';
      ctx.lineWidth = 1;
      ctx.fillRect(bx, by, 112, 104);
      ctx.strokeRect(bx, by, 112, 104);

      // Subtle inner tonal pattern
      const alpha = 0.08 + ((row * 4 + col) % 5) * 0.07;
      ctx.fillStyle = row === 1 && col === 2 ? `rgba(110, 231, 183, 0.36)` : `rgba(110, 231, 183, ${alpha})`;
      ctx.fillRect(bx + 14, by + 14, 84, 76);

      ctx.strokeStyle = 'rgba(212, 228, 247, 0.25)';
      ctx.beginPath();
      ctx.arc(bx + 56, by + 52, 18 + (col % 3) * 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.fillStyle = 'rgba(155, 162, 180, 0.72)';
  ctx.font = '400 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('EVALUATION METRICS OMITTED UNTIL DATASET AUDIT', gx, gy + 412);
  ctx.restore();
}

function drawMorphometricPlate(ctx: CanvasRenderingContext2D, w: number, h: number, accent: string, secondary: string) {
  const bg = ctx.createRadialGradient(w * 0.45, h * 0.5, 60, w * 0.5, h * 0.5, w * 0.68);
  bg.addColorStop(0, '#1B160D');
  bg.addColorStop(0.55, '#0E0F14');
  bg.addColorStop(1, '#07080B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  drawHairlineGrid(ctx, w, h, 80, 0.05);

  const cx = 560;
  const cy = h * 0.49;

  // Precision concentric caliper rings
  ctx.save();
  ctx.strokeStyle = 'rgba(242, 243, 247, 0.1)';
  ctx.lineWidth = 1;
  [120, 185, 250].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Crosshair axes
  ctx.beginPath();
  ctx.moveTo(cx - 320, cy);
  ctx.lineTo(cx + 320, cy);
  ctx.moveTo(cx, cy - 280);
  ctx.lineTo(cx, cy + 280);
  ctx.stroke();

  // Seed contour ellipse
  ctx.translate(cx, cy);
  ctx.rotate(-0.24);
  ctx.beginPath();
  ctx.ellipse(0, 0, 175, 112, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.07)';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Major & minor caliper dimension brackets
  ctx.strokeStyle = 'rgba(212, 228, 247, 0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  // Major axis bracket
  ctx.moveTo(-175, -148);
  ctx.lineTo(175, -148);
  ctx.moveTo(-175, -160);
  ctx.lineTo(-175, -134);
  ctx.moveTo(175, -160);
  ctx.lineTo(175, -134);
  // Minor axis bracket
  ctx.moveTo(212, -112);
  ctx.lineTo(212, 112);
  ctx.moveTo(200, -112);
  ctx.lineTo(224, -112);
  ctx.moveTo(200, 112);
  ctx.lineTo(224, 112);
  ctx.stroke();

  ctx.fillStyle = '#F2F3F7';
  ctx.font = '500 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MAJOR AXIS (a)', 0, -168);
  ctx.textAlign = 'left';
  ctx.fillText('MINOR (b)', 234, 6);
  ctx.restore();

  // Right side: Distribution histogram & pending-audit note
  const hx = 1020;
  const hy = 580;
  const barHeights = [38, 72, 134, 210, 265, 228, 148, 86, 42];
  ctx.save();
  ctx.fillStyle = 'rgba(155, 162, 180, 0.88)';
  ctx.font = '500 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('SIZE DISTRIBUTION (ILLUSTRATIVE)', hx, 250);

  ctx.strokeStyle = 'rgba(242, 243, 247, 0.22)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + 460, hy);
  ctx.stroke();

  barHeights.forEach((bh, i) => {
    const bx = hx + 18 + i * 48;
    const isPeak = i === 4;
    ctx.fillStyle = isPeak ? accent : 'rgba(251, 191, 36, 0.26)';
    ctx.fillRect(bx, hy - bh, 32, bh);
  });

  // Explicit transparent note matching QA report
  ctx.fillStyle = 'rgba(242, 243, 247, 0.92)';
  ctx.font = '600 44px "Bricolage Grotesque", ui-sans-serif, sans-serif';
  ctx.fillText('97.5%*', hx, 668);

  ctx.fillStyle = secondary;
  ctx.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('*PENDING AUDIT · METHODOLOGY NOT YET VERIFIED', hx + 158, 660);
  ctx.restore();
}

export interface PlateRenderOptions {
  width?: number;
  height?: number;
}

export function renderProjectPlateCanvas(
  project: ProjectRecord,
  options: PlateRenderOptions = {},
): HTMLCanvasElement {
  const targetWidth = Math.max(320, Math.round(options.width ?? PLATE_WIDTH));
  const targetHeight = Math.max(180, Math.round(options.height ?? PLATE_HEIGHT));
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  if (targetWidth !== PLATE_WIDTH || targetHeight !== PLATE_HEIGHT) {
    ctx.scale(targetWidth / PLATE_WIDTH, targetHeight / PLATE_HEIGHT);
  }

  const { accentHex, secondaryHex } = project.media;

  switch (project.content.compositionType) {
    case 'signal-wave':
      drawSignalWavePlate(ctx, PLATE_WIDTH, PLATE_HEIGHT, accentHex, secondaryHex);
      break;
    case 'node-architecture':
      drawNodeArchitecturePlate(ctx, PLATE_WIDTH, PLATE_HEIGHT, accentHex, secondaryHex);
      break;
    case 'pipeline-matrix':
      drawPipelineMatrixPlate(ctx, PLATE_WIDTH, PLATE_HEIGHT, accentHex, secondaryHex);
      break;
    case 'spectral-optics':
      drawSpectralOpticsPlate(ctx, PLATE_WIDTH, PLATE_HEIGHT, accentHex, secondaryHex);
      break;
    case 'morphometric-caliper':
      drawMorphometricPlate(ctx, PLATE_WIDTH, PLATE_HEIGHT, accentHex, secondaryHex);
      break;
  }

  drawCornerTicks(ctx, PLATE_WIDTH, PLATE_HEIGHT, accentHex);
  drawPlateChrome(ctx, PLATE_WIDTH, PLATE_HEIGHT, project);

  return canvas;
}

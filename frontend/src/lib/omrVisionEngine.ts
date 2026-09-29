/**
 * ─────────────────────────────────────────────────────────────────────────────
 * EXAMLYN ENTERPRISE COMPUTER VISION OMR ENGINE (FORMSCANNER & OPENCV INSPIRED)
 * ─────────────────────────────────────────────────────────────────────────────
 * High-performance, 100% client-side optical mark recognition (OMR) system:
 * 1. Grayscale & Fast Integral Image Adaptive Thresholding (Shadow-immune)
 * 2. 4-Corner Black Square Fiducial Marker Localization
 * 3. Bilinear Homography & Perspective Rectification
 * 4. Micro-density Bubble Fill Detection (A, B, C, D)
 * 5. Multi-fill & Blank Detection with Visual Audit Feedback
 * ─────────────────────────────────────────────────────────────────────────────
 */

export interface OMRQuestionDetail {
  qNum: number;
  chosen: string | null;
  isMultiple: boolean;
  densities: { A: number; B: number; C: number; D: number };
  confidence: number;
}

export interface OMRScanResult {
  detectedAnswers: Record<number, string>;
  totalQuestions: number;
  filledCount: number;
  emptyCount: number;
  multipleCount: number;
  averageConfidence: number;
  auditImageUrl?: string;
  perQuestionDetails: OMRQuestionDetail[];
  cornersDetected: boolean;
}

interface Point2D {
  x: number;
  y: number;
}

/**
 * Convert Image / Video / Canvas into processed ImageData
 */
function extractImageData(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  targetWidth = 1400
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; imageData: ImageData } {
  const canvas = document.createElement('canvas');
  let srcW = 0;
  let srcH = 0;

  if (source instanceof HTMLVideoElement) {
    srcW = source.videoWidth || 1280;
    srcH = source.videoHeight || 720;
  } else if (source instanceof HTMLImageElement) {
    srcW = source.naturalWidth || source.width || 1200;
    srcH = source.naturalHeight || source.height || 1600;
  } else {
    srcW = source.width || 1200;
    srcH = source.height || 1600;
  }

  const aspectRatio = srcH / (srcW || 1);
  const outW = targetWidth;
  const outH = Math.round(targetWidth * aspectRatio);

  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable for OMR processing');
  }

  ctx.drawImage(source, 0, 0, outW, outH);
  const imageData = ctx.getImageData(0, 0, outW, outH);
  return { canvas, ctx, imageData };
}

/**
 * Fast Grayscale & Integral Image for Local Adaptive Thresholding
 */
function computeIntegralLuminance(imageData: ImageData) {
  const { width, height, data } = imageData;
  const totalPixels = width * height;
  const gray = new Uint8Array(totalPixels);
  const integral = new Float64Array((width + 1) * (height + 1));

  let p = 0;
  for (let i = 0; i < totalPixels; i++) {
    // Luminance Y = 0.299R + 0.587G + 0.114B
    gray[i] = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
    p += 4;
  }

  // Build integral image
  const stride = width + 1;
  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    const yOffset = y * width;
    const intYOffset = (y + 1) * stride;
    const intPrevYOffset = y * stride;

    for (let x = 0; x < width; x++) {
      rowSum += gray[yOffset + x];
      integral[intYOffset + (x + 1)] = integral[intPrevYOffset + (x + 1)] + rowSum;
    }
  }

  return { gray, integral, width, height };
}

/**
 * Query average brightness in a rectangular bounding box using integral image in O(1)
 */
function getAreaAverageBrightness(
  integral: Float64Array,
  stride: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const xA = Math.max(0, x1);
  const yA = Math.max(0, y1);
  const xB = Math.max(0, x2);
  const yB = Math.max(0, y2);

  const area = (xB - xA) * (yB - yA);
  if (area <= 0) return 255;

  const sum =
    integral[yB * stride + xB] -
    integral[yA * stride + xB] -
    integral[yB * stride + xA] +
    integral[yA * stride + xA];

  return sum / area;
}

/**
 * Detect 4 Solid Black Fiducial Corner Alignment Squares
 */
function findFiducialCorners(
  gray: Uint8Array,
  width: number,
  height: number
): { corners: [Point2D, Point2D, Point2D, Point2D]; detected: boolean } {
  const quadrantW = Math.round(width * 0.22);
  const quadrantH = Math.round(height * 0.22);

  // Helper to find darkest centroid in a sub-rectangle
  const findDarkestCentroid = (startX: number, startY: number, w: number, h: number): Point2D => {
    let minSum = Infinity;
    let bestX = startX + Math.round(w / 2);
    let bestY = startY + Math.round(h / 2);
    const boxSize = Math.max(8, Math.round(width * 0.025));

    const step = 4;
    for (let y = startY + boxSize; y < startY + h - boxSize; y += step) {
      for (let x = startX + boxSize; x < startX + w - boxSize; x += step) {
        let sum = 0;
        let count = 0;
        for (let dy = -boxSize; dy <= boxSize; dy += 2) {
          const rowOff = (y + dy) * width;
          for (let dx = -boxSize; dx <= boxSize; dx += 2) {
            sum += gray[rowOff + (x + dx)];
            count++;
          }
        }
        if (sum < minSum) {
          minSum = sum;
          bestX = x;
          bestY = y;
        }
      }
    }

    return { x: bestX, y: bestY };
  };

  const tl = findDarkestCentroid(0, 0, quadrantW, quadrantH);
  const tr = findDarkestCentroid(width - quadrantW, 0, quadrantW, quadrantH);
  const bl = findDarkestCentroid(0, height - quadrantH, quadrantW, quadrantH);
  const br = findDarkestCentroid(width - quadrantW, height - quadrantH, quadrantW, quadrantH);

  // Validate geometry
  const widthTop = tr.x - tl.x;
  const widthBottom = br.x - bl.x;
  const heightLeft = bl.y - tl.y;
  const heightRight = br.y - tr.y;

  const validGeometry =
    widthTop > width * 0.55 &&
    widthBottom > width * 0.55 &&
    heightLeft > height * 0.55 &&
    heightRight > height * 0.55;

  if (validGeometry) {
    return { corners: [tl, tr, bl, br], detected: true };
  }

  // Graceful fallback to safe sheet padding
  const insetX = Math.round(width * 0.03);
  const insetY = Math.round(height * 0.03);
  return {
    corners: [
      { x: insetX, y: insetY },
      { x: width - insetX, y: insetY },
      { x: insetX, y: height - insetY },
      { x: width - insetX, y: height - insetY },
    ],
    detected: false,
  };
}

/**
 * Bilinear Perspective Interpolation from normalized sheet coordinate (u, v) in [0, 1] to canvas (x, y)
 */
function mapNormalizedPoint(u: number, v: number, corners: [Point2D, Point2D, Point2D, Point2D]): Point2D {
  const [tl, tr, bl, br] = corners;
  const topX = tl.x + u * (tr.x - tl.x);
  const topY = tl.y + u * (tr.y - tl.y);
  const botX = bl.x + u * (br.x - bl.x);
  const botY = bl.y + u * (br.y - bl.y);

  return {
    x: Math.round(topX + v * (botX - topX)),
    y: Math.round(topY + v * (botY - topY)),
  };
}

/**
 * Measure darkness of a circular bubble region
 */
function sampleBubbleFillDensity(
  centerX: number,
  centerY: number,
  radius: number,
  gray: Uint8Array,
  integral: Float64Array,
  width: number,
  height: number
): { fillDensity: number; avgBrightness: number } {
  let darkPixelCount = 0;
  let totalSampled = 0;
  let brightnessSum = 0;

  // Local adaptive background threshold (sampled slightly above and to right)
  const bgAvg = getAreaAverageBrightness(
    integral,
    width + 1,
    Math.min(width - 1, centerX + radius * 2),
    Math.max(0, centerY - radius * 2),
    Math.min(width - 1, centerX + radius * 4),
    Math.max(0, centerY)
  );

  // Threshold: Anything significantly darker than local background
  const adaptiveThreshold = Math.max(40, bgAvg * 0.72);

  const r2 = radius * radius;
  for (let dy = -radius; dy <= radius; dy++) {
    const py = centerY + dy;
    if (py < 0 || py >= height) continue;
    const rowOffset = py * width;

    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy <= r2) {
        const px = centerX + dx;
        if (px >= 0 && px < width) {
          const val = gray[rowOffset + px];
          brightnessSum += val;
          totalSampled++;
          if (val < adaptiveThreshold) {
            darkPixelCount++;
          }
        }
      }
    }
  }

  const fillDensity = totalSampled > 0 ? darkPixelCount / totalSampled : 0;
  const avgBrightness = totalSampled > 0 ? brightnessSum / totalSampled : 255;

  return { fillDensity, avgBrightness };
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * MAIN ENTRY POINT: SCAN OMR SHEET VIA COMPUTER VISION
 * ─────────────────────────────────────────────────────────────────────────────
 */
export async function scanOMRImage(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  totalQuestions = 100,
  onProgress?: (message: string) => void
): Promise<OMRScanResult> {
  onProgress?.('Extracting high-resolution frame...');
  const { canvas, ctx, imageData } = extractImageData(source, 1400);

  onProgress?.('Computing luminance & integral shadow-defense matrix...');
  const { gray, integral, width, height } = computeIntegralLuminance(imageData);

  onProgress?.('Locating fiducial corner markers & rectifying perspective...');
  const { corners, detected: cornersDetected } = findFiducialCorners(gray, width, height);

  // Prepare visual audit overlay
  const auditCanvas = document.createElement('canvas');
  auditCanvas.width = width;
  auditCanvas.height = height;
  const auditCtx = auditCanvas.getContext('2d');
  if (auditCtx) {
    auditCtx.drawImage(canvas, 0, 0);
    // Draw corner alignment overlay
    auditCtx.strokeStyle = cornersDetected ? '#10b981' : '#f59e0b';
    auditCtx.lineWidth = 3;
    auditCtx.beginPath();
    auditCtx.moveTo(corners[0].x, corners[0].y);
    auditCtx.lineTo(corners[1].x, corners[1].y);
    auditCtx.lineTo(corners[3].x, corners[3].y);
    auditCtx.lineTo(corners[2].x, corners[2].y);
    auditCtx.closePath();
    auditCtx.stroke();
  }

  onProgress?.(`Detecting bubbles for ${totalQuestions} questions...`);

  // Layout Configuration matching Examlyn A4 Sheet Blueprint
  const is50orLess = totalQuestions <= 50;
  const columnsCount = is50orLess ? 2 : 4;
  const questionsPerColumn = 25;

  // Normalized OMR Matrix Bounding Coordinates
  const gridVStart = 0.33;
  const gridVEnd = 0.88;
  const rowVStep = (gridVEnd - gridVStart) / questionsPerColumn;

  const colWidthNormalized = 0.90 / columnsCount;
  const colMargins = is50orLess
    ? [
        { start: 0.08, end: 0.48 },
        { start: 0.52, end: 0.92 },
      ]
    : [
        { start: 0.05, end: 0.26 },
        { start: 0.29, end: 0.50 },
        { start: 0.53, end: 0.74 },
        { start: 0.77, end: 0.98 },
      ];

  // Normalized offsets for A, B, C, D bubbles within each column
  const optionOffsets = [0.38, 0.55, 0.72, 0.89];
  const optionLabels = ['A', 'B', 'C', 'D'];

  const detectedAnswers: Record<number, string> = {};
  const perQuestionDetails: OMRQuestionDetail[] = [];
  let filledCount = 0;
  let emptyCount = 0;
  let multipleCount = 0;
  let totalConfidenceSum = 0;

  // Bubble sampling radius relative to sheet size
  const bubbleRadius = Math.max(5, Math.round(width * 0.0075));

  for (let q = 1; q <= totalQuestions; q++) {
    const colIndex = Math.floor((q - 1) / questionsPerColumn);
    const rowIndex = (q - 1) % questionsPerColumn;

    if (colIndex >= colMargins.length) break;

    const colBounds = colMargins[colIndex];
    const colW = colBounds.end - colBounds.start;
    const vCenter = gridVStart + (rowIndex + 0.5) * rowVStep;

    const densities = { A: 0, B: 0, C: 0, D: 0 };
    const bubbleCenters: Record<string, Point2D> = {};

    // Sample A, B, C, D
    for (let optIdx = 0; optIdx < 4; optIdx++) {
      const optLabel = optionLabels[optIdx] as 'A' | 'B' | 'C' | 'D';
      const uCenter = colBounds.start + optionOffsets[optIdx] * colW;
      const pt = mapNormalizedPoint(uCenter, vCenter, corners);
      bubbleCenters[optLabel] = pt;

      const { fillDensity } = sampleBubbleFillDensity(
        pt.x,
        pt.y,
        bubbleRadius,
        gray,
        integral,
        width,
        height
      );
      densities[optLabel] = fillDensity;
    }

    // Rank options by darkness
    const sorted = optionLabels
      .map((opt) => ({ opt, density: densities[opt as 'A' | 'B' | 'C' | 'D'] }))
      .sort((a, b) => b.density - a.density);

    const highest = sorted[0];
    const runnerUp = sorted[1];

    let chosen: string | null = null;
    let isMultiple = false;
    let confidence = 0;

    // Decision Logic
    const FILL_THRESHOLD = 0.28;
    const MULTI_GAP = 0.08;

    if (highest.density >= FILL_THRESHOLD) {
      if (runnerUp.density >= FILL_THRESHOLD && highest.density - runnerUp.density < MULTI_GAP) {
        // Multiple bubbles marked
        isMultiple = true;
        chosen = null;
        multipleCount++;
        confidence = 0.4;
      } else {
        // Clear confident single bubble
        chosen = highest.opt;
        detectedAnswers[q] = highest.opt;
        filledCount++;
        confidence = Math.min(1.0, 0.6 + (highest.density - runnerUp.density) * 1.5);
      }
    } else {
      // Unattempted / Blank
      chosen = null;
      emptyCount++;
      confidence = 0.95;
    }

    totalConfidenceSum += confidence;
    perQuestionDetails.push({
      qNum: q,
      chosen,
      isMultiple,
      densities,
      confidence,
    });

    // Draw visual audit annotations
    if (auditCtx) {
      for (const opt of optionLabels) {
        const pt = bubbleCenters[opt];
        const isChosenThis = chosen === opt;

        auditCtx.beginPath();
        auditCtx.arc(pt.x, pt.y, bubbleRadius + 2, 0, Math.PI * 2);

        if (isChosenThis) {
          auditCtx.fillStyle = 'rgba(16, 185, 129, 0.55)'; // Emerald filled
          auditCtx.fill();
          auditCtx.strokeStyle = '#059669';
          auditCtx.lineWidth = 2.5;
          auditCtx.stroke();
        } else if (isMultiple && densities[opt as 'A' | 'B' | 'C' | 'D'] >= FILL_THRESHOLD) {
          auditCtx.fillStyle = 'rgba(239, 68, 68, 0.5)'; // Rose warning
          auditCtx.fill();
          auditCtx.strokeStyle = '#dc2626';
          auditCtx.lineWidth = 2;
          auditCtx.stroke();
        } else {
          auditCtx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
          auditCtx.lineWidth = 1;
          auditCtx.stroke();
        }
      }
    }
  }

  const averageConfidence = Math.round((totalConfidenceSum / (totalQuestions || 1)) * 100);
  const auditImageUrl = auditCanvas.toDataURL('image/jpeg', 0.82);

  onProgress?.(`Scan complete! ${filledCount} answered, ${emptyCount} blank.`);

  return {
    detectedAnswers,
    totalQuestions,
    filledCount,
    emptyCount,
    multipleCount,
    averageConfidence,
    auditImageUrl,
    perQuestionDetails,
    cornersDetected,
  };
}

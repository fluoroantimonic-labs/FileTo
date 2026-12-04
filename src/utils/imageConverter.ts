import { jsPDF } from 'jspdf';
import type { ConversionOptions, FileFormat } from '../types/converter';
import { escapeHtml } from './documentExport';

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode image file'));
    img.src = src;
  });
}

async function createIcoFromCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  const size = 64;
  const icoCanvas = document.createElement('canvas');
  icoCanvas.width = size;
  icoCanvas.height = size;
  const ctx = icoCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');
  ctx.drawImage(canvas, 0, 0, size, size);

  const pngBlob = await new Promise<Blob>((resolve, reject) => {
    icoCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encoding failed'))), 'image/png');
  });
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());

  // Standard 1-image ICO header (6 bytes) + directory entry (16 bytes)
  const header = new ArrayBuffer(22);
  const view = new DataView(header);
  view.setUint16(0, 0, true); // Reserved
  view.setUint16(2, 1, true); // Type 1 = ICO
  view.setUint16(4, 1, true); // Image count
  view.setUint8(6, size); // Width
  view.setUint8(7, size); // Height
  view.setUint8(8, 0); // Palette colors
  view.setUint8(9, 0); // Reserved
  view.setUint16(10, 1, true); // Color planes
  view.setUint16(12, 32, true); // Bits per pixel
  view.setUint32(14, pngBytes.length, true); // Size of image data
  view.setUint32(18, 22, true); // Offset of image data

  return new Blob([header, pngBytes], { type: 'image/x-icon' });
}

export async function convertImageFile(
  file: File,
  targetFormat: FileFormat,
  baseName: string,
  options: ConversionOptions
): Promise<{ blob: Blob; previewImageUrl?: string; previewText?: string; previewHtml?: string }> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await loadImageElement(objectUrl);
    const naturalW = img.naturalWidth || 1024;
    const naturalH = img.naturalHeight || 1024;

    let targetW = naturalW;
    let targetH = naturalH;

    if (options.imageMaxWidth && naturalW > options.imageMaxWidth) {
      const ratio = options.imageMaxWidth / naturalW;
      targetW = options.imageMaxWidth;
      targetH = Math.round(naturalH * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    const needsSolidBg =
      targetFormat === 'jpg' ||
      targetFormat === 'bmp' ||
      (options.imageBgColor !== 'transparent' && targetFormat !== 'png' && targetFormat !== 'webp');

    if (needsSolidBg) {
      ctx.fillStyle = options.imageBgColor === 'transparent' ? '#ffffff' : options.imageBgColor;
      ctx.fillRect(0, 0, targetW, targetH);
    } else if (options.imageBgColor !== 'transparent') {
      ctx.fillStyle = options.imageBgColor;
      ctx.fillRect(0, 0, targetW, targetH);
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);

    if (targetFormat === 'ico') {
      const blob = await createIcoFromCanvas(canvas);
      const previewImageUrl = canvas.toDataURL('image/png');
      return { blob, previewImageUrl };
    }

    if (targetFormat === 'pdf') {
      const formatMap = { a4: 'a4', letter: 'letter', legal: 'legal' } as const;
      const isLandscape = targetW > targetH;
      const pdf = new jsPDF({
        orientation: isLandscape ? 'landscape' : 'portrait',
        unit: 'pt',
        format: formatMap[options.pageSize],
      });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 36;
      const availW = pageW - margin * 2;
      const availH = pageH - margin * 2;
      const scale = Math.min(availW / targetW, availH / targetH);
      const drawW = targetW * scale;
      const drawH = targetH * scale;
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;

      const dataUrl = canvas.toDataURL('image/png');
      pdf.addImage(dataUrl, 'PNG', x, y, drawW, drawH);
      const blob = pdf.output('blob');
      return { blob, previewImageUrl: dataUrl };
    }

    if (targetFormat === 'html') {
      const dataUrl = canvas.toDataURL('image/png');
      const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(baseName)}</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #141310; padding: 24px; }
    img { max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 12px 32px rgba(0,0,0,0.45); }
  </style>
</head>
<body>
  <img src="${dataUrl}" alt="${escapeHtml(baseName)}" width="${targetW}" height="${targetH}" />
</body>
</html>`;
      return {
        blob: new Blob([html], { type: 'text/html;charset=utf-8' }),
        previewText: html,
        previewImageUrl: dataUrl,
      };
    }

    if (targetFormat === 'txt') {
      const dataUrl = canvas.toDataURL('image/png');
      return {
        blob: new Blob([dataUrl], { type: 'text/plain;charset=utf-8' }),
        previewText: dataUrl,
        previewImageUrl: dataUrl,
      };
    }

    const mimeMap: Record<string, string> = {
      png: 'image/png',
      jpg: 'image/jpeg',
      webp: 'image/webp',
      bmp: 'image/bmp',
    };
    const mime = mimeMap[targetFormat] || 'image/png';
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error(`Browser could not encode ${targetFormat.toUpperCase()}`));
        },
        mime,
        options.imageQuality
      );
    });
    const previewImageUrl = URL.createObjectURL(blob);
    return { blob, previewImageUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

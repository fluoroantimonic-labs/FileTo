import DOMPurify from 'dompurify';
import JSZip from 'jszip';
import type { BatchItem, ConversionOptions, FileFormat } from '../types/converter';
import { parseStructuredData, serializeStructuredData } from './dataConverter';
import {
  docxBufferToHtml,
  escapeHtml,
  extractPdfContent,
  htmlToCleanMarkdown,
  htmlToDocxBlob,
  htmlToImageBlob,
  htmlToPdfBlob,
  htmlToPlainText,
  htmlToRtf,
  markdownToCleanHtml,
  rtfToPlainText,
  wrapHtmlDocument,
} from './documentExport';
import { FORMAT_REGISTRY } from './formatRegistry';
import { convertImageFile } from './imageConverter';
import { cleanEscapedText } from './textSanitizer';

const DATA_FORMATS: FileFormat[] = ['json', 'csv', 'tsv', 'yaml', 'xml'];
const IMAGE_FORMATS: FileFormat[] = ['png', 'jpg', 'webp', 'svg', 'ico', 'bmp'];

export async function convertBatchItem(
  item: BatchItem,
  options: ConversionOptions
): Promise<Partial<BatchItem>> {
  const start = performance.now();
  const { file, sourceFormat, targetFormat, baseName } = item;
  const targetMeta = FORMAT_REGISTRY[targetFormat];
  const outputName = `${baseName}.${targetMeta.extension}`;

  // 1. Image source conversions
  if (IMAGE_FORMATS.includes(sourceFormat)) {
    const res = await convertImageFile(file, targetFormat, baseName, options);
    return {
      status: 'done',
      outputBlob: res.blob,
      outputName,
      outputSize: res.blob.size,
      previewImageUrl: res.previewImageUrl,
      previewText: res.previewText,
      durationMs: Math.round(performance.now() - start),
    };
  }

  // 2. Structured Data source conversions
  if (DATA_FORMATS.includes(sourceFormat)) {
    const rawText = await file.text();
    const parsed = parseStructuredData(
      rawText,
      sourceFormat as 'json' | 'csv' | 'tsv' | 'yaml' | 'xml'
    );
    const { text, htmlTable } = serializeStructuredData(parsed, targetFormat, baseName, options);

    if (targetFormat === 'docx') {
      const blob = await htmlToDocxBlob(htmlTable || `<pre>${escapeHtml(text)}</pre>`, baseName, options);
      return {
        status: 'done',
        outputBlob: blob,
        outputName,
        outputSize: blob.size,
        previewHtml: htmlTable,
        sourcePreviewText: rawText.slice(0, 6000),
        durationMs: Math.round(performance.now() - start),
      };
    }

    if (targetFormat === 'pdf') {
      const blob = await htmlToPdfBlob(htmlTable || `<pre>${escapeHtml(text)}</pre>`, baseName, options);
      return {
        status: 'done',
        outputBlob: blob,
        outputName,
        outputSize: blob.size,
        previewHtml: htmlTable,
        sourcePreviewText: rawText.slice(0, 6000),
        durationMs: Math.round(performance.now() - start),
      };
    }

    const finalText =
      targetFormat === 'html' ? wrapHtmlDocument(htmlTable || text, baseName, options.docTheme) : text;
    const blob = new Blob([finalText], { type: targetMeta.mimeType });
    return {
      status: 'done',
      outputBlob: blob,
      outputName,
      outputSize: blob.size,
      previewText: finalText,
      previewHtml: targetFormat === 'md' ? markdownToCleanHtml(finalText, options) : htmlTable,
      sourcePreviewText: rawText.slice(0, 6000),
      durationMs: Math.round(performance.now() - start),
    };
  }

  // 3. Document source conversions (md, docx, pdf, html, txt, rtf, sql)
  let sourceHtml = '';
  let sourceMarkdown = '';
  let sourceText = '';

  if (sourceFormat === 'docx') {
    const buf = await file.arrayBuffer();
    sourceHtml = await docxBufferToHtml(buf);
    sourceMarkdown = htmlToCleanMarkdown(sourceHtml, options);
    sourceText = htmlToPlainText(sourceHtml);
  } else if (sourceFormat === 'pdf') {
    const buf = await file.arrayBuffer();
    const extracted = await extractPdfContent(buf, options);
    sourceHtml = extracted.html;
    sourceMarkdown = extracted.markdown;
    sourceText = extracted.text;
  } else if (sourceFormat === 'html') {
    const rawHtml = await file.text();
    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
    const cleanBody = DOMPurify.sanitize(doc.body.innerHTML || rawHtml);
    sourceHtml = cleanBody;
    sourceMarkdown = htmlToCleanMarkdown(cleanBody, options);
    sourceText = htmlToPlainText(cleanBody);
  } else if (sourceFormat === 'rtf') {
    const rawRtf = await file.text();
    const plain = cleanEscapedText(rtfToPlainText(rawRtf), options);
    sourceText = plain;
    sourceMarkdown = plain;
    sourceHtml = markdownToCleanHtml(plain, options);
  } else if (sourceFormat === 'md') {
    const rawMd = await file.text();
    sourceMarkdown = cleanEscapedText(rawMd, options);
    sourceHtml = markdownToCleanHtml(sourceMarkdown, options);
    sourceText = htmlToPlainText(sourceHtml);
  } else {
    // txt, sql
    const raw = await file.text();
    const cleaned = cleanEscapedText(raw, options);
    sourceText = cleaned;
    if (sourceFormat === 'sql') {
      sourceMarkdown = `\`\`\`sql\n${cleaned}\n\`\`\``;
      sourceHtml = markdownToCleanHtml(sourceMarkdown, options);
    } else {
      sourceMarkdown = cleaned;
      sourceHtml = markdownToCleanHtml(cleaned, options);
    }
  }

  // Emit target document format
  if (targetFormat === 'docx') {
    const blob = await htmlToDocxBlob(sourceHtml, baseName, options);
    return {
      status: 'done',
      outputBlob: blob,
      outputName,
      outputSize: blob.size,
      previewHtml: sourceHtml,
      sourcePreviewText: sourceMarkdown || sourceText,
      durationMs: Math.round(performance.now() - start),
    };
  }

  if (targetFormat === 'pdf') {
    const blob = await htmlToPdfBlob(sourceHtml, baseName, options);
    return {
      status: 'done',
      outputBlob: blob,
      outputName,
      outputSize: blob.size,
      previewHtml: sourceHtml,
      sourcePreviewText: sourceMarkdown || sourceText,
      durationMs: Math.round(performance.now() - start),
    };
  }

  if (targetFormat === 'png' || targetFormat === 'jpg' || targetFormat === 'webp') {
    const blob = await htmlToImageBlob(sourceHtml, targetFormat, baseName, options);
    const previewImageUrl = URL.createObjectURL(blob);
    return {
      status: 'done',
      outputBlob: blob,
      outputName,
      outputSize: blob.size,
      previewImageUrl,
      previewHtml: sourceHtml,
      sourcePreviewText: sourceMarkdown || sourceText,
      durationMs: Math.round(performance.now() - start),
    };
  }

  let outputText = '';
  if (targetFormat === 'md') {
    outputText = sourceMarkdown;
  } else if (targetFormat === 'html') {
    outputText = wrapHtmlDocument(sourceHtml, baseName, options.docTheme);
  } else if (targetFormat === 'rtf') {
    outputText = htmlToRtf(sourceHtml, baseName);
  } else {
    outputText = sourceText;
  }

  const blob = new Blob([outputText], { type: targetMeta.mimeType });
  return {
    status: 'done',
    outputBlob: blob,
    outputName,
    outputSize: blob.size,
    previewText: outputText,
    previewHtml: sourceHtml,
    sourcePreviewText: sourceMarkdown || sourceText,
    durationMs: Math.round(performance.now() - start),
  };
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadAllAsZip(items: BatchItem[]): Promise<void> {
  const completed = items.filter((item) => item.status === 'done' && item.outputBlob && item.outputName);
  if (completed.length === 0) return;

  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const item of completed) {
    const rawName = item.outputName!;
    const count = usedNames.get(rawName) || 0;
    usedNames.set(rawName, count + 1);

    let finalName = rawName;
    if (count > 0) {
      const dot = rawName.lastIndexOf('.');
      finalName = dot > 0 ? `${rawName.slice(0, dot)} (${count})${rawName.slice(dot)}` : `${rawName} (${count})`;
    }
    zip.file(finalName, item.outputBlob!);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  triggerDownload(zipBlob, `converted-files-${completed.length}.zip`);
}

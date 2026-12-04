import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import DOMPurify from 'dompurify';
import { jsPDF } from 'jspdf';
import mammoth from 'mammoth';
import { marked } from 'marked';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { ConversionOptions } from '../types/converter';
import { cleanEscapedText, createCleanTurndownService } from './textSanitizer';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

marked.setOptions({
  gfm: true,
  breaks: false,
});

export function markdownToCleanHtml(mdText: string, options: ConversionOptions): string {
  const cleaned = cleanEscapedText(mdText, options);
  const rawHtml = marked.parse(cleaned, { async: false }) as string;
  return DOMPurify.sanitize(rawHtml);
}

export function htmlToCleanMarkdown(html: string, options: ConversionOptions): string {
  const cleanHtml = DOMPurify.sanitize(html);
  const turndown = createCleanTurndownService();
  const md = turndown.turndown(cleanHtml);
  return cleanEscapedText(md, options);
}

export async function docxBufferToHtml(buffer: ArrayBuffer): Promise<string> {
  const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
  return DOMPurify.sanitize(result.value);
}

export async function extractPdfContent(
  buffer: ArrayBuffer,
  options: ConversionOptions
): Promise<{ text: string; markdown: string; html: string }> {
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const pageBlocks: string[] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = content.items as Array<{
      str?: string;
      transform?: number[];
      height?: number;
      hasEOL?: boolean;
    }>;

    // Group spans by approximate Y baseline to reconstruct readable lines
    const lines: Array<{ y: number; text: string; maxHeight: number }> = [];
    for (const item of items) {
      const str = item.str ?? '';
      if (!str.trim() && !item.hasEOL) continue;
      const y = item.transform ? Math.round(item.transform[5] / 3) * 3 : 0;
      const h = item.height || (item.transform ? Math.abs(item.transform[0]) : 11);
      const existing = lines.find((l) => Math.abs(l.y - y) <= 4);
      if (existing) {
        existing.text += (existing.text.endsWith(' ') || str.startsWith(' ') ? '' : ' ') + str;
        existing.maxHeight = Math.max(existing.maxHeight, h);
      } else {
        lines.push({ y, text: str, maxHeight: h });
      }
    }

    lines.sort((a, b) => b.y - a.y);

    // Heuristic heading detection based on relative font size
    const heights = lines.map((l) => l.maxHeight).filter((h) => h > 0);
    const medianHeight =
      heights.length > 0 ? [...heights].sort((a, b) => a - b)[Math.floor(heights.length / 2)] : 11;

    const mdLines: string[] = [];
    let prevY: number | null = null;

    for (const line of lines) {
      const trimmed = line.text.replace(/\s+/g, ' ').trim();
      if (!trimmed) continue;

      if (prevY !== null && Math.abs(prevY - line.y) > medianHeight * 1.8) {
        mdLines.push('');
      }

      if (line.maxHeight >= medianHeight * 1.45 && trimmed.length < 120) {
        mdLines.push(`# ${trimmed}`);
      } else if (line.maxHeight >= medianHeight * 1.2 && trimmed.length < 120) {
        mdLines.push(`## ${trimmed}`);
      } else {
        mdLines.push(trimmed);
      }
      prevY = line.y;
    }

    pageBlocks.push(mdLines.join('\n'));
  }

  const rawMarkdown = pageBlocks.join('\n\n---\n\n');
  const markdown = cleanEscapedText(rawMarkdown, options);
  const html = markdownToCleanHtml(markdown, options);
  const text = htmlToPlainText(html);

  return { text, markdown, html };
}

export function wrapHtmlDocument(
  bodyHtml: string,
  title: string,
  docTheme: ConversionOptions['docTheme']
): string {
  const safeTitle = escapeHtml(title || 'Converted Document');
  const themeStyles =
    docTheme === 'technical'
      ? `
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1e293b; max-width: 860px; margin: 40px auto; padding: 0 24px; line-height: 1.65; }
    h1, h2, h3 { color: #0f172a; font-weight: 600; }
    h1 { border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; }
    pre { background: #0f172a; color: #e2e8f0; padding: 16px; border-radius: 8px; overflow-x: auto; font-size: 13px; }
    code { font-family: "JetBrains Mono", Menlo, Consolas, monospace; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
    pre code { background: transparent; padding: 0; }
    table { border-collapse: collapse; width: 100%; margin: 20px 0; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
    th { background: #f8fafc; font-weight: 600; }
    blockquote { margin: 16px 0; padding: 10px 16px; background: #f8fafc; border-radius: 6px; border: 1px solid #e2e8f0; color: #475569; }
    `
      : docTheme === 'minimal'
      ? `
    body { font-family: system-ui, -apple-system, sans-serif; color: #18181b; max-width: 780px; margin: 36px auto; padding: 0 20px; line-height: 1.6; }
    pre, code { font-family: ui-monospace, Menlo, monospace; background: #f4f4f5; padding: 2px 5px; border-radius: 4px; }
    pre { padding: 14px; overflow-x: auto; }
    pre code { background: transparent; padding: 0; }
    table { border-collapse: collapse; width: 100%; margin: 16px 0; }
    th, td { border: 1px solid #e4e4e7; padding: 8px 10px; text-align: left; }
    `
      : `
    body { font-family: Georgia, "Times New Roman", serif; color: #1c1917; max-width: 800px; margin: 48px auto; padding: 0 28px; line-height: 1.75; }
    h1, h2, h3 { font-family: "Playfair Display", Georgia, serif; color: #0c0a09; }
    h1 { font-size: 2.1rem; border-bottom: 1px solid #e7e5e4; padding-bottom: 10px; }
    pre { background: #f5f5f4; border: 1px solid #e7e5e4; padding: 16px; border-radius: 8px; overflow-x: auto; font-family: ui-monospace, monospace; font-size: 13px; line-height: 1.5; }
    code { font-family: ui-monospace, monospace; background: #f5f5f4; padding: 2px 5px; border-radius: 4px; font-size: 0.88em; }
    pre code { background: transparent; padding: 0; }
    table { border-collapse: collapse; width: 100%; margin: 20px 0; font-family: system-ui, sans-serif; font-size: 14px; }
    th, td { border: 1px solid #d6d3d1; padding: 9px 12px; text-align: left; }
    th { background: #f5f5f4; font-weight: 600; }
    blockquote { margin: 18px 0; padding: 12px 18px; background: #fafaf9; border: 1px solid #e7e5e4; border-radius: 6px; font-style: italic; color: #44403c; }
    `;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>${themeStyles}</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

export function htmlToPlainText(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(DOMPurify.sanitize(html), 'text/html');
  const lines: string[] = [];

  function walk(node: Node, listDepth = 0) {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = node.textContent || '';
      if (txt) lines.push(txt);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'br') {
      lines.push('\n');
      return;
    }
    if (tag === 'hr') {
      lines.push('\n----------------------------------------\n\n');
      return;
    }
    if (tag === 'pre') {
      lines.push(`\n${el.textContent?.trimEnd() || ''}\n\n`);
      return;
    }
    if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr'));
      for (const row of rows) {
        const cells = Array.from(row.querySelectorAll('th, td')).map((c) =>
          (c.textContent || '').replace(/\s+/g, ' ').trim()
        );
        lines.push(cells.join(' | ') + '\n');
      }
      lines.push('\n');
      return;
    }
    if (tag === 'li') {
      const indent = '  '.repeat(Math.max(0, listDepth - 1));
      const parentTag = el.parentElement?.tagName.toLowerCase();
      const bullet =
        parentTag === 'ol'
          ? `${Array.from(el.parentElement?.children || []).indexOf(el) + 1}. `
          : '- ';
      lines.push(`${indent}${bullet}`);
      for (const child of Array.from(el.childNodes)) {
        walk(child, listDepth);
      }
      if (!lines[lines.length - 1]?.endsWith('\n')) lines.push('\n');
      return;
    }

    const isBlock = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'div', 'ul', 'ol'].includes(tag);
    for (const child of Array.from(el.childNodes)) {
      walk(child, tag === 'ul' || tag === 'ol' ? listDepth + 1 : listDepth);
    }
    if (isBlock) {
      lines.push('\n\n');
    }
  }

  walk(doc.body);
  return lines
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/* -------------------------------------------------------------------------- */
/*                               DOCX GENERATION                              */
/* -------------------------------------------------------------------------- */

interface InlineStyle {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  code?: boolean;
  link?: string;
}

function collectInlineRuns(node: Node, style: InlineStyle = {}): Array<TextRun | ExternalHyperlink> {
  const runs: Array<TextRun | ExternalHyperlink> = [];

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent || '';
    if (!text) return runs;
    const run = new TextRun({
      text,
      bold: style.bold,
      italics: style.italics,
      underline: style.underline ? {} : undefined,
      strike: style.strike,
      font: style.code ? 'Consolas' : undefined,
      color: style.link ? '059669' : style.code ? '1E293B' : undefined,
      shading: style.code ? { fill: 'F1F5F9', type: ShadingType.CLEAR } : undefined,
    });
    if (style.link) {
      runs.push(
        new ExternalHyperlink({
          link: style.link,
          children: [run],
        })
      );
    } else {
      runs.push(run);
    }
    return runs;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return runs;
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === 'br') {
    runs.push(new TextRun({ break: 1 }));
    return runs;
  }

  const nextStyle: InlineStyle = { ...style };
  if (tag === 'strong' || tag === 'b') nextStyle.bold = true;
  if (tag === 'em' || tag === 'i') nextStyle.italics = true;
  if (tag === 'u') nextStyle.underline = true;
  if (tag === 'del' || tag === 's' || tag === 'strike') nextStyle.strike = true;
  if (tag === 'code') nextStyle.code = true;
  if (tag === 'a') {
    const href = el.getAttribute('href') || '';
    if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) {
      nextStyle.link = href;
      nextStyle.underline = true;
    }
  }

  for (const child of Array.from(el.childNodes)) {
    runs.push(...collectInlineRuns(child, nextStyle));
  }
  return runs;
}

export async function htmlToDocxBlob(
  html: string,
  title: string,
  options: ConversionOptions
): Promise<Blob> {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(DOMPurify.sanitize(html), 'text/html');
  const children: Array<Paragraph | Table> = [];

  const headingMap: Record<string, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
    h1: HeadingLevel.HEADING_1,
    h2: HeadingLevel.HEADING_2,
    h3: HeadingLevel.HEADING_3,
    h4: HeadingLevel.HEADING_4,
    h5: HeadingLevel.HEADING_5,
    h6: HeadingLevel.HEADING_6,
  };

  function processBlock(node: Node, listContext?: { ordered: boolean; level: number; index: number }) {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent || '').trim();
      if (txt) {
        children.push(new Paragraph({ children: [new TextRun(txt)], spacing: { after: 140 } }));
      }
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (headingMap[tag]) {
      children.push(
        new Paragraph({
          heading: headingMap[tag],
          children: collectInlineRuns(el),
          spacing: { before: 240, after: 120 },
        })
      );
      return;
    }

    if (tag === 'p') {
      const runs = collectInlineRuns(el);
      if (runs.length > 0) {
        children.push(
          new Paragraph({
            children: runs,
            spacing: { after: 160, line: 276 },
          })
        );
      }
      return;
    }

    if (tag === 'blockquote') {
      const textRuns = collectInlineRuns(el, { italics: true });
      children.push(
        new Paragraph({
          children: textRuns,
          indent: { left: 480 },
          shading: { fill: 'F8FAFC', type: ShadingType.CLEAR },
          spacing: { before: 120, after: 160 },
        })
      );
      return;
    }

    if (tag === 'pre') {
      const codeLines = (el.textContent || '').replace(/\r\n/g, '\n').split('\n');
      const codeRuns: TextRun[] = [];
      codeLines.forEach((line, idx) => {
        codeRuns.push(new TextRun({ text: line || ' ', font: 'Consolas', size: 20, color: '0F172A' }));
        if (idx < codeLines.length - 1) codeRuns.push(new TextRun({ break: 1 }));
      });
      children.push(
        new Paragraph({
          children: codeRuns,
          shading: { fill: 'F1F5F9', type: ShadingType.CLEAR },
          spacing: { before: 120, after: 180 },
        })
      );
      return;
    }

    if (tag === 'hr') {
      children.push(
        new Paragraph({
          border: {
            bottom: { color: 'CBD5E1', space: 4, style: BorderStyle.SINGLE, size: 6 },
          },
          spacing: { before: 160, after: 160 },
        })
      );
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.children).filter((c) => c.tagName.toLowerCase() === 'li');
      const nextLevel = listContext ? listContext.level + 1 : 0;
      items.forEach((li, idx) => {
        processBlock(li, { ordered: tag === 'ol', level: nextLevel, index: idx + 1 });
      });
      return;
    }

    if (tag === 'li') {
      const inlineNodes: Node[] = [];
      const nestedLists: Element[] = [];
      for (const child of Array.from(el.childNodes)) {
        if (
          child.nodeType === Node.ELEMENT_NODE &&
          ['ul', 'ol'].includes((child as Element).tagName.toLowerCase())
        ) {
          nestedLists.push(child as Element);
        } else {
          inlineNodes.push(child);
        }
      }
      const runs: Array<TextRun | ExternalHyperlink> = [];
      if (listContext?.ordered) {
        runs.push(new TextRun({ text: `${listContext.index}. `, bold: true }));
      } else {
        runs.push(new TextRun({ text: '•  ' }));
      }
      for (const n of inlineNodes) {
        runs.push(...collectInlineRuns(n));
      }
      children.push(
        new Paragraph({
          children: runs,
          indent: { left: 360 * ((listContext?.level ?? 0) + 1) },
          spacing: { after: 80 },
        })
      );
      for (const nested of nestedLists) {
        processBlock(nested, listContext);
      }
      return;
    }

    if (tag === 'table') {
      const trs = Array.from(el.querySelectorAll('tr'));
      if (trs.length === 0) return;
      const docxRows = trs.map((tr, rIdx) => {
        const cells = Array.from(tr.querySelectorAll('th, td'));
        const isHeader = rIdx === 0 && tr.querySelectorAll('th').length > 0;
        return new TableRow({
          tableHeader: isHeader,
          children: cells.map(
            (cell) =>
              new TableCell({
                shading: isHeader ? { fill: 'F1F5F9', type: ShadingType.CLEAR } : undefined,
                children: [
                  new Paragraph({
                    children: collectInlineRuns(cell, isHeader ? { bold: true } : {}),
                    spacing: { before: 40, after: 40 },
                  }),
                ],
              })
          ),
        });
      });

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: docxRows,
        })
      );
      children.push(new Paragraph({ text: '', spacing: { after: 140 } }));
      return;
    }

    for (const child of Array.from(el.childNodes)) {
      processBlock(child, listContext);
    }
  }

  for (const child of Array.from(parsed.body.childNodes)) {
    processBlock(child);
  }

  if (children.length === 0) {
    children.push(new Paragraph({ text: '' }));
  }

  const marginTwips = options.marginSize === 'compact' ? 720 : options.marginSize === 'wide' ? 1800 : 1440;
  const pageSizes = {
    a4: { width: 11906, height: 16838 },
    letter: { width: 12240, height: 15840 },
    legal: { width: 12240, height: 20160 },
  };
  const pageSize = pageSizes[options.pageSize];

  const doc = new Document({
    title,
    creator: 'FileTo Local Converter',
    sections: [
      {
        properties: {
          page: {
            size: pageSize,
            margin: {
              top: marginTwips,
              bottom: marginTwips,
              left: marginTwips,
              right: marginTwips,
            },
          },
        },
        footers: options.includePageNumbers
          ? {
              default: new Footer({
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({ text: 'Page ', size: 18, color: '64748B' }),
                      new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '64748B' }),
                    ],
                  }),
                ],
              }),
            }
          : undefined,
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

/* -------------------------------------------------------------------------- */
/*                          NATIVE VECTOR PDF RENDERER                        */
/* -------------------------------------------------------------------------- */

export async function htmlToPdfBlob(
  html: string,
  _title: string,
  options: ConversionOptions
): Promise<Blob> {
  const formatMap = { a4: 'a4', letter: 'letter', legal: 'legal' } as const;
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: formatMap[options.pageSize],
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = options.marginSize === 'compact' ? 36 : options.marginSize === 'wide' ? 72 : 54;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const fontBody = options.docTheme === 'editorial' ? 'times' : 'helvetica';
  const fontHeading = options.docTheme === 'editorial' ? 'times' : 'helvetica';

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      pdf.addPage();
      y = margin;
    }
  };

  const renderWrappedText = (
    text: string,
    opts: {
      font?: 'helvetica' | 'times' | 'courier';
      style?: 'normal' | 'bold' | 'italic' | 'bolditalic';
      size?: number;
      lineHeight?: number;
      indent?: number;
      color?: [number, number, number];
      afterGap?: number;
    }
  ) => {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const size = opts.size ?? 11;
    const lh = opts.lineHeight ?? size * 1.48;
    const indent = opts.indent ?? 0;
    const color = opts.color ?? [28, 25, 23];

    pdf.setFont(opts.font ?? fontBody, opts.style ?? 'normal');
    pdf.setFontSize(size);
    pdf.setTextColor(color[0], color[1], color[2]);

    const lines = pdf.splitTextToSize(clean, Math.max(80, maxWidth - indent)) as string[];
    for (const line of lines) {
      ensureSpace(lh);
      pdf.text(line, margin + indent, y);
      y += lh;
    }
    y += opts.afterGap ?? 6;
  };

  const parser = new DOMParser();
  const parsed = parser.parseFromString(DOMPurify.sanitize(html), 'text/html');

  function walkPdf(node: Node, listLevel = 0) {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent || '').trim();
      if (txt) renderWrappedText(txt, {});
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'h1') {
      ensureSpace(34);
      y += 6;
      renderWrappedText(el.textContent || '', {
        font: fontHeading,
        style: 'bold',
        size: 20,
        lineHeight: 26,
        color: [15, 23, 42],
        afterGap: 4,
      });
      pdf.setDrawColor(203, 213, 225);
      pdf.line(margin, y, pageWidth - margin, y);
      y += 12;
      return;
    }
    if (tag === 'h2') {
      ensureSpace(28);
      y += 6;
      renderWrappedText(el.textContent || '', {
        font: fontHeading,
        style: 'bold',
        size: 15,
        lineHeight: 21,
        color: [15, 23, 42],
        afterGap: 6,
      });
      return;
    }
    if (tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
      ensureSpace(22);
      y += 4;
      renderWrappedText(el.textContent || '', {
        font: fontHeading,
        style: 'bold',
        size: 12.5,
        lineHeight: 18,
        color: [30, 41, 59],
        afterGap: 4,
      });
      return;
    }
    if (tag === 'p') {
      renderWrappedText(el.textContent || '', { size: 11, afterGap: 8 });
      return;
    }
    if (tag === 'blockquote') {
      const txt = (el.textContent || '').trim();
      if (!txt) return;
      pdf.setFont(fontBody, 'italic');
      pdf.setFontSize(10.5);
      const lines = pdf.splitTextToSize(txt, maxWidth - 28) as string[];
      const blockH = lines.length * 16 + 12;
      ensureSpace(blockH);
      pdf.setFillColor(248, 250, 252);
      pdf.rect(margin, y - 10, maxWidth, blockH, 'F');
      pdf.setDrawColor(16, 185, 129);
      pdf.line(margin, y - 10, margin, y - 10 + blockH);
      pdf.setTextColor(71, 85, 105);
      for (const line of lines) {
        pdf.text(line, margin + 14, y + 4);
        y += 16;
      }
      y += 12;
      return;
    }
    if (tag === 'pre') {
      const codeLines = (el.textContent || '').replace(/\r\n/g, '\n').split('\n');
      pdf.setFont('courier', 'normal');
      pdf.setFontSize(9);
      const wrapped: string[] = [];
      for (const cl of codeLines) {
        const parts = pdf.splitTextToSize(cl || ' ', maxWidth - 20) as string[];
        wrapped.push(...parts);
      }
      const lineH = 13;
      ensureSpace(Math.min(wrapped.length * lineH + 16, pageHeight - margin * 2));
      for (const wl of wrapped) {
        ensureSpace(lineH + 6);
        pdf.setFillColor(241, 245, 249);
        pdf.rect(margin, y - 10, maxWidth, lineH + 2, 'F');
        pdf.setTextColor(15, 23, 42);
        pdf.text(wl, margin + 10, y);
        y += lineH;
      }
      y += 10;
      return;
    }
    if (tag === 'hr') {
      ensureSpace(16);
      pdf.setDrawColor(203, 213, 225);
      pdf.line(margin, y, pageWidth - margin, y);
      y += 14;
      return;
    }
    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.children).filter((c) => c.tagName.toLowerCase() === 'li');
      items.forEach((li, idx) => {
        const prefix = tag === 'ol' ? `${idx + 1}. ` : '•  ';
        const nested = Array.from(li.children).filter((c) => ['ul', 'ol'].includes(c.tagName.toLowerCase()));
        const clone = li.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('ul, ol').forEach((n) => n.remove());
        renderWrappedText(prefix + (clone.textContent || ''), {
          size: 11,
          indent: 14 * (listLevel + 1),
          afterGap: 4,
        });
        for (const nl of nested) {
          walkPdf(nl, listLevel + 1);
        }
      });
      y += 4;
      return;
    }
    if (tag === 'table') {
      const trs = Array.from(el.querySelectorAll('tr'));
      if (trs.length === 0) return;
      const colCount = Math.max(1, ...trs.map((r) => r.querySelectorAll('th, td').length));
      const colW = maxWidth / colCount;
      for (let r = 0; r < trs.length; r++) {
        const cells = Array.from(trs[r].querySelectorAll('th, td'));
        const isHeader = r === 0 && trs[r].querySelectorAll('th').length > 0;
        pdf.setFont(fontBody, isHeader ? 'bold' : 'normal');
        pdf.setFontSize(9.5);
        const cellLines = cells.map((c) =>
          pdf.splitTextToSize((c.textContent || '').replace(/\s+/g, ' ').trim(), colW - 10) as string[]
        );
        const maxLines = Math.max(1, ...cellLines.map((cl) => cl.length));
        const rowH = maxLines * 13 + 10;
        ensureSpace(rowH);
        for (let c = 0; c < colCount; c++) {
          const x = margin + c * colW;
          if (isHeader) {
            pdf.setFillColor(241, 245, 249);
            pdf.rect(x, y - 10, colW, rowH, 'FD');
          } else {
            pdf.setDrawColor(203, 213, 225);
            pdf.rect(x, y - 10, colW, rowH, 'S');
          }
          pdf.setTextColor(15, 23, 42);
          const lines = cellLines[c] || [''];
          lines.forEach((ln, li) => {
            pdf.text(ln, x + 5, y + 3 + li * 13);
          });
        }
        y += rowH;
      }
      y += 10;
      return;
    }

    for (const child of Array.from(el.childNodes)) {
      walkPdf(child, listLevel);
    }
  }

  for (const child of Array.from(parsed.body.childNodes)) {
    walkPdf(child);
  }

  if (options.includePageNumbers) {
    const total = pdf.getNumberOfPages();
    for (let i = 1; i <= total; i++) {
      pdf.setPage(i);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(100, 116, 139);
      pdf.text(`Page ${i} of ${total}`, pageWidth - margin, pageHeight - 24, { align: 'right' });
    }
  }

  return pdf.output('blob');
}

/* -------------------------------------------------------------------------- */
/*                         HIGH-DPI DOCUMENT TO IMAGE                         */
/* -------------------------------------------------------------------------- */

export async function htmlToImageBlob(
  html: string,
  targetFormat: 'png' | 'jpg' | 'webp',
  title: string,
  options: ConversionOptions
): Promise<Blob> {
  const plain = htmlToPlainText(html);
  const scale = 2;
  const width = 960;
  const pad = 64;
  const contentW = width - pad * 2;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) throw new Error('Canvas 2D context unavailable');

  const lines = plain.split('\n');
  const wrapped: Array<{ text: string; isHeading: boolean }> = [];

  for (const rawLine of lines) {
    const isHeading = rawLine === rawLine.toUpperCase() && rawLine.trim().length > 2 && rawLine.trim().length < 60;
    mCtx.font = isHeading ? '600 20px Georgia, serif' : '400 16px "Plus Jakarta Sans", sans-serif';
    const words = rawLine.split(' ');
    let current = '';
    if (!rawLine.trim()) {
      wrapped.push({ text: '', isHeading: false });
      continue;
    }
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (mCtx.measureText(test).width > contentW && current) {
        wrapped.push({ text: current, isHeading });
        current = w;
      } else {
        current = test;
      }
    }
    if (current) wrapped.push({ text: current, isHeading });
  }

  const lineH = 26;
  const headerH = 88;
  const height = Math.max(420, Math.min(4800, pad * 2 + headerH + wrapped.length * lineH));

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.scale(scale, scale);

  const isDark = options.docTheme === 'technical';
  ctx.fillStyle = isDark ? '#13120f' : '#fcfbf9';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = isDark ? '#272722' : '#e5e4de';
  ctx.lineWidth = 1;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Title header
  ctx.fillStyle = isDark ? '#f2f1ed' : '#181816';
  ctx.font = '600 28px Georgia, serif';
  ctx.fillText(title.slice(0, 56), pad, pad + 24);

  ctx.strokeStyle = isDark ? 'rgba(52, 211, 153, 0.35)' : 'rgba(5, 150, 105, 0.25)';
  ctx.beginPath();
  ctx.moveTo(pad, pad + 48);
  ctx.lineTo(width - pad, pad + 48);
  ctx.stroke();

  let curY = pad + headerH;
  for (const row of wrapped) {
    if (curY > height - pad) break;
    if (!row.text) {
      curY += lineH * 0.6;
      continue;
    }
    ctx.fillStyle = isDark ? '#d6d4cd' : '#292524';
    ctx.font = row.isHeading ? '600 20px Georgia, serif' : '400 16px sans-serif';
    ctx.fillText(row.text, pad, curY);
    curY += lineH;
  }

  const mime = targetFormat === 'png' ? 'image/png' : targetFormat === 'jpg' ? 'image/jpeg' : 'image/webp';
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to render document image'));
      },
      mime,
      options.imageQuality
    );
  });
}

/* -------------------------------------------------------------------------- */
/*                               RTF CONVERSION                               */
/* -------------------------------------------------------------------------- */

function escapeRtf(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const code = text.charCodeAt(i);
    if (ch === '\\' || ch === '{' || ch === '}') {
      out += '\\' + ch;
    } else if (code > 127) {
      out += `\\u${code}?`;
    } else {
      out += ch;
    }
  }
  return out;
}

export function htmlToRtf(html: string, title: string): string {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(DOMPurify.sanitize(html), 'text/html');
  const blocks: string[] = [];

  function walkInline(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeRtf(node.textContent || '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const inner = Array.from(el.childNodes).map(walkInline).join('');
    if (tag === 'strong' || tag === 'b') return `{\\b ${inner}}`;
    if (tag === 'em' || tag === 'i') return `{\\i ${inner}}`;
    if (tag === 'u') return `{\\ul ${inner}}`;
    if (tag === 'code') return `{\\f1 ${inner}}`;
    if (tag === 'br') return '\\line ';
    return inner;
  }

  for (const child of Array.from(parsed.body.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      const txt = (child.textContent || '').trim();
      if (txt) blocks.push(`\\pard\\sa180\\sl276\\slmult1 ${escapeRtf(txt)}\\par`);
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as HTMLElement;
      const tag = el.tagName.toLowerCase();
      if (tag === 'h1') {
        blocks.push(`\\pard\\sa200\\sb240{\\b\\fs36 ${walkInline(el)}}\\par`);
      } else if (tag === 'h2') {
        blocks.push(`\\pard\\sa160\\sb200{\\b\\fs28 ${walkInline(el)}}\\par`);
      } else if (tag.startsWith('h')) {
        blocks.push(`\\pard\\sa140\\sb160{\\b\\fs24 ${walkInline(el)}}\\par`);
      } else if (tag === 'ul' || tag === 'ol') {
        Array.from(el.querySelectorAll('li')).forEach((li, idx) => {
          const bullet = tag === 'ol' ? `${idx + 1}. ` : '\\bullet  ';
          blocks.push(`\\pard\\li360\\sa100 ${bullet}${walkInline(li)}\\par`);
        });
      } else if (tag === 'pre') {
        const lines = (el.textContent || '').split('\n').map(escapeRtf).join('\\line ');
        blocks.push(`\\pard\\sa180{\\f1\\fs20 ${lines}}\\par`);
      } else {
        blocks.push(`\\pard\\sa180\\sl276\\slmult1 ${walkInline(el)}\\par`);
      }
    }
  }

  return `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0\\fnil\\fcharset0 Georgia;}{\\f1\\fmodern\\fcharset0 Consolas;}}{\\info{\\title ${escapeRtf(
    title
  )}}}\\fs22\n${blocks.join('\n')}\n}`;
}

export function rtfToPlainText(rtf: string): string {
  return rtf
    .replace(/\{\\\*\\[^}]+\}/g, '')
    .replace(/\{\\(?:fonttbl|colortbl|stylesheet|info)[^}]*\}/g, '')
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\line/g, '\n')
    .replace(/\\tab/g, '\t')
    .replace(/\\u(\d+)\?/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

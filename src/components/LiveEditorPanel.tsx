import { useEffect, useState } from 'react';
import { Check, Copy, Download, FilePlus, Sparkles, X } from 'lucide-react';
import type { ConversionOptions, FileFormat } from '../types/converter';
import { parseStructuredData, serializeStructuredData } from '../utils/dataConverter';
import {
  htmlToCleanMarkdown,
  htmlToDocxBlob,
  htmlToImageBlob,
  htmlToPdfBlob,
  htmlToPlainText,
  htmlToRtf,
  markdownToCleanHtml,
  wrapHtmlDocument,
} from '../utils/documentExport';
import { FORMAT_REGISTRY, getCompatibleTargets } from '../utils/formatRegistry';
import { cleanEscapedText } from '../utils/textSanitizer';
import { triggerDownload } from '../utils/converterEngine';

interface LiveEditorPanelProps {
  isOpen: boolean;
  initialTarget: FileFormat;
  options: ConversionOptions;
  onClose: () => void;
  onAddToBatch: (file: File, targetFormat: FileFormat) => void;
}

const SAMPLE_MARKDOWN = `# Quarterly Architecture & Release Notes

This sample includes common formatting challenges—like stray \\{escaped\\}\\\\ characters, **nested emphasis**, and GFM tables—so you can inspect clean conversion output in real time.

## Key Capabilities

- Clean conversion across **Word (.docx)**, **PDF**, **HTML**, **RTF**, and **Images**
- Zero stray backslash artifacts (\\{example\\}\\\\ renders cleanly as {example})
- Multi-file batch queue with one-click ZIP download

| Format | Engine | Output Quality |
| :--- | :--- | :--- |
| Word (.docx) | Native OOXML | Headings, tables, links, lists |
| PDF | Vector Layout | Selectable text & margins |
| Markdown | GFM Sanitizer | Clean unescaped syntax |

> All conversions run locally inside your browser with zero external server uploads.
`;

const SAMPLE_JSON = `[
  {
    "id": 101,
    "project": "Northstar Ledger",
    "owner": { "name": "Elena Vance", "region": "EU-West" },
    "status": "Active",
    "records": 1420
  },
  {
    "id": 102,
    "project": "Atlas Sync",
    "owner": { "name": "Marcus Chen", "region": "US-East" },
    "status": "Pending",
    "records": 845
  }
]`;

export function LiveEditorPanel({
  isOpen,
  initialTarget,
  options,
  onClose,
  onAddToBatch,
}: LiveEditorPanelProps) {
  const [sourceFormat, setSourceFormat] = useState<'md' | 'html' | 'json' | 'csv' | 'yaml'>('md');
  const [targetFormat, setTargetFormat] = useState<FileFormat>(
    getCompatibleTargets('md').includes(initialTarget) ? initialTarget : 'docx'
  );
  const [title, setTitle] = useState('document');
  const [content, setContent] = useState(SAMPLE_MARKDOWN);
  const [previewTab, setPreviewTab] = useState<'rendered' | 'output'>('rendered');
  const [renderedHtml, setRenderedHtml] = useState('');
  const [rawOutput, setRawOutput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const compat = getCompatibleTargets(sourceFormat);
    if (compat.includes(initialTarget)) {
      setTargetFormat(initialTarget);
    }
  }, [initialTarget, sourceFormat]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    try {
      if (sourceFormat === 'md' || sourceFormat === 'html') {
        const html =
          sourceFormat === 'md'
            ? markdownToCleanHtml(content, options)
            : content;
        setRenderedHtml(html);

        if (targetFormat === 'html') {
          setRawOutput(wrapHtmlDocument(html, title, options.docTheme));
        } else if (targetFormat === 'md') {
          setRawOutput(
            sourceFormat === 'md'
              ? cleanEscapedText(content, options)
              : htmlToCleanMarkdown(html, options)
          );
        } else if (targetFormat === 'txt') {
          setRawOutput(htmlToPlainText(html));
        } else if (targetFormat === 'rtf') {
          setRawOutput(htmlToRtf(html, title));
        } else {
          setRawOutput(html);
        }
      } else {
        const parsed = parseStructuredData(content, sourceFormat);
        const { text, htmlTable } = serializeStructuredData(parsed, targetFormat, title, options);
        setRawOutput(text);
        if (htmlTable) {
          setRenderedHtml(htmlTable);
        } else if (targetFormat === 'md') {
          setRenderedHtml(markdownToCleanHtml(text, options));
        } else {
          setRenderedHtml('');
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to parse input content');
    }
  }, [content, sourceFormat, targetFormat, title, options, isOpen]);

  if (!isOpen) return null;

  const compatibleTargets = getCompatibleTargets(sourceFormat);

  const handleSourceChange = (next: 'md' | 'html' | 'json' | 'csv' | 'yaml') => {
    setSourceFormat(next);
    if (next === 'json' && (content === SAMPLE_MARKDOWN || !content.trim())) {
      setContent(SAMPLE_JSON);
    } else if (next === 'md' && content === SAMPLE_JSON) {
      setContent(SAMPLE_MARKDOWN);
    }
    const nextCompat = getCompatibleTargets(next);
    if (!nextCompat.includes(targetFormat)) {
      setTargetFormat(nextCompat[0]);
    }
  };

  const handleDirectDownload = async () => {
    setIsExporting(true);
    try {
      const safeName = title.trim() || 'document';
      const meta = FORMAT_REGISTRY[targetFormat];
      const filename = `${safeName}.${meta.extension}`;

      if (sourceFormat === 'md' || sourceFormat === 'html') {
        const html =
          sourceFormat === 'md' ? markdownToCleanHtml(content, options) : content;
        if (targetFormat === 'docx') {
          const blob = await htmlToDocxBlob(html, safeName, options);
          triggerDownload(blob, filename);
        } else if (targetFormat === 'pdf') {
          const blob = await htmlToPdfBlob(html, safeName, options);
          triggerDownload(blob, filename);
        } else if (targetFormat === 'png' || targetFormat === 'jpg' || targetFormat === 'webp') {
          const blob = await htmlToImageBlob(html, targetFormat, safeName, options);
          triggerDownload(blob, filename);
        } else {
          triggerDownload(new Blob([rawOutput], { type: meta.mimeType }), filename);
        }
      } else {
        const parsed = parseStructuredData(content, sourceFormat);
        const { text, htmlTable } = serializeStructuredData(parsed, targetFormat, safeName, options);
        if (targetFormat === 'docx') {
          const blob = await htmlToDocxBlob(htmlTable || `<pre>${text}</pre>`, safeName, options);
          triggerDownload(blob, filename);
        } else if (targetFormat === 'pdf') {
          const blob = await htmlToPdfBlob(htmlTable || `<pre>${text}</pre>`, safeName, options);
          triggerDownload(blob, filename);
        } else {
          triggerDownload(new Blob([text], { type: meta.mimeType }), filename);
        }
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleQueueFile = () => {
    const srcMeta = FORMAT_REGISTRY[sourceFormat];
    const safeName = `${title.trim() || 'document'}.${srcMeta.extension}`;
    const file = new File([content], safeName, { type: srcMeta.mimeType });
    onAddToBatch(file, targetFormat);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(rawOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section id="live-editor" className="w-full px-6 sm:px-10 lg:px-16 pb-16">
      <div className="rounded-xl border border-black/12 dark:border-white/12 bg-white/85 dark:bg-[#191814]/95 overflow-hidden">
        {/* Editor Toolbar */}
        <div className="px-5 py-3.5 border-b border-black/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Live Editor & Preview
            </span>

            <select
              aria-label="Source format"
              value={sourceFormat}
              onChange={(e) => handleSourceChange(e.target.value as typeof sourceFormat)}
              className="h-8 rounded-md border border-black/15 dark:border-white/15 bg-white dark:bg-[#13120f] px-2.5 text-xs text-stone-800 dark:text-stone-200 cursor-pointer"
            >
              <option value="md">From: Markdown</option>
              <option value="html">From: HTML</option>
              <option value="json">From: JSON</option>
              <option value="csv">From: CSV</option>
              <option value="yaml">From: YAML</option>
            </select>

            <span className="text-stone-400 text-xs">→</span>

            <select
              aria-label="Target format"
              value={targetFormat}
              onChange={(e) => setTargetFormat(e.target.value as FileFormat)}
              className="h-8 rounded-md border border-black/15 dark:border-white/15 bg-white dark:bg-[#13120f] px-2.5 text-xs text-stone-800 dark:text-stone-200 cursor-pointer"
            >
              {compatibleTargets.map((fmt) => (
                <option key={fmt} value={fmt}>
                  To: {FORMAT_REGISTRY[fmt].label}
                </option>
              ))}
            </select>

            <input
              type="text"
              aria-label="Output filename"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="filename"
              className="h-8 w-36 rounded-md border border-black/15 dark:border-white/15 bg-white dark:bg-[#13120f] px-2.5 text-xs text-stone-800 dark:text-stone-200"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSourceFormat('md');
                setContent(SAMPLE_MARKDOWN);
              }}
              className="h-8 px-2.5 rounded-md border border-black/15 dark:border-white/15 text-xs text-stone-600 dark:text-stone-300 hover:bg-black/5 dark:hover:bg-white/6 inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              Test Escapes
            </button>

            <button
              type="button"
              onClick={handleQueueFile}
              className="h-8 px-3 rounded-md border border-black/15 dark:border-white/15 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-black/5 dark:hover:bg-white/6 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FilePlus className="w-3.5 h-3.5" />
              Add to Batch
            </button>

            <button
              type="button"
              onClick={handleDirectDownload}
              disabled={isExporting || Boolean(errorMsg)}
              className="h-8 px-3.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download .{FORMAT_REGISTRY[targetFormat].extension}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close live editor"
              className="h-8 w-8 rounded-md inline-flex items-center justify-center text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Split Pane */}
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-black/10 dark:divide-white/10">
          {/* Left: Source Input */}
          <div className="flex flex-col">
            <div className="px-4 py-2 text-xs font-medium text-stone-500 dark:text-stone-400 border-b border-black/6 dark:border-white/6 flex items-center justify-between">
              <span>Source ({FORMAT_REGISTRY[sourceFormat].label})</span>
              <span className="font-mono tabular-nums">{content.length} chars</span>
            </div>
            <textarea
              aria-label="Source content editor"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              spellCheck={false}
              className="w-full h-[380px] p-4 bg-transparent font-mono text-xs sm:text-[13px] leading-relaxed text-stone-800 dark:text-stone-200 focus:outline-none resize-none"
              placeholder="Paste Markdown, HTML, JSON, CSV, or YAML here..."
            />
          </div>

          {/* Right: Live Preview / Converted Output */}
          <div className="flex flex-col">
            <div className="px-4 py-2 text-xs font-medium text-stone-500 dark:text-stone-400 border-b border-black/6 dark:border-white/6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {renderedHtml && (
                  <button
                    type="button"
                    onClick={() => setPreviewTab('rendered')}
                    className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                      previewTab === 'rendered'
                        ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                        : 'hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    Rendered Preview
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewTab('output')}
                  className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                    previewTab === 'output' || !renderedHtml
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                      : 'hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  Converted Output
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            {errorMsg ? (
              <div className="h-[380px] p-6 text-xs text-red-600 dark:text-red-400 font-mono">
                Parse error: {errorMsg}
              </div>
            ) : renderedHtml && previewTab === 'rendered' ? (
              <div
                className="doc-preview h-[380px] p-5 overflow-y-auto text-stone-800 dark:text-stone-200"
                dangerouslySetInnerHTML={{ __html: renderedHtml }}
              />
            ) : (
              <pre className="h-[380px] p-4 overflow-auto font-mono text-xs leading-relaxed text-stone-800 dark:text-stone-200 whitespace-pre-wrap">
                {rawOutput}
              </pre>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

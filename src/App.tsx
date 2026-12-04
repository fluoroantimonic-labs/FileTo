import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  FileCode2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Layers,
} from 'lucide-react';
import { BatchWorkspace } from './components/BatchWorkspace';
import { LiveEditorPanel } from './components/LiveEditorPanel';
import { Navbar } from './components/Navbar';
import { ToolsDirectory } from './components/ToolsDirectory';
import {
  DEFAULT_CONVERSION_OPTIONS,
  type BatchItem,
  type ConversionOptions,
  type FileFormat,
  type ToolPreset,
} from './types/converter';
import { convertBatchItem, downloadAllAsZip, triggerDownload } from './utils/converterEngine';
import {
  detectFormatFromFile,
  FORMAT_REGISTRY,
  getAcceptString,
  getBaseName,
  getCompatibleTargets,
  getDefaultTargetForSource,
  HERO_QUICK_TARGETS,
} from './utils/formatRegistry';

const FORMAT_TAB_ICONS: Partial<Record<FileFormat, typeof FileText>> = {
  docx: FileText,
  pdf: FileText,
  html: FileCode2,
  md: FileCode2,
  json: FileCode2,
  csv: FileSpreadsheet,
  png: ImageIcon,
  webp: ImageIcon,
};

export function App() {
  const [isDark, setIsDark] = useState(true);
  const [selectedTarget, setSelectedTarget] = useState<FileFormat>('docx');
  const [options, setOptions] = useState<ConversionOptions>(DEFAULT_CONVERSION_OPTIONS);
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isConvertingAll, setIsConvertingAll] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const enqueueFiles = useCallback(
    (files: FileList | File[], explicitTarget?: FileFormat) => {
      const list = Array.from(files);
      if (list.length === 0) return;

      const preferred = explicitTarget ?? selectedTarget;
      const newItems: BatchItem[] = list.map((file) => {
        const sourceFormat = detectFormatFromFile(file);
        const targetFormat = getDefaultTargetForSource(sourceFormat, preferred);
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          file,
          name: file.name,
          baseName: getBaseName(file.name),
          sourceFormat,
          targetFormat,
          size: file.size,
          status: 'ready',
        };
      });

      setBatchItems((prev) => [...prev, ...newItems]);
      setTimeout(() => {
        document.getElementById('batch-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    },
    [selectedTarget]
  );

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      enqueueFiles(e.dataTransfer.files);
    }
  };

  const handleConvertOne = async (id: string) => {
    const targetItem = batchItems.find((it) => it.id === id);
    if (!targetItem) return;

    setBatchItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, status: 'converting', error: undefined } : it))
    );

    try {
      const patch = await convertBatchItem(targetItem, options);
      setBatchItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Conversion failed';
      setBatchItems((prev) =>
        prev.map((it) => (it.id === id ? { ...it, status: 'error', error: message } : it))
      );
    }
  };

  const handleConvertAll = async () => {
    if (batchItems.length === 0) return;
    setIsConvertingAll(true);

    const snapshot = [...batchItems];
    setBatchItems((prev) =>
      prev.map((it) => ({ ...it, status: 'converting', error: undefined }))
    );

    for (const item of snapshot) {
      try {
        const patch = await convertBatchItem(item, options);
        setBatchItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, ...patch } : it))
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Conversion failed';
        setBatchItems((prev) =>
          prev.map((it) =>
            it.id === item.id ? { ...it, status: 'error', error: message } : it
          )
        );
      }
    }

    setIsConvertingAll(false);
  };

  const handleDownloadOne = (item: BatchItem) => {
    if (item.outputBlob && item.outputName) {
      triggerDownload(item.outputBlob, item.outputName);
    }
  };

  const handleDownloadAllZip = async () => {
    setIsZipping(true);
    try {
      await downloadAllAsZip(batchItems);
    } finally {
      setIsZipping(false);
    }
  };

  const handleChangeTarget = (id: string, target: FileFormat) => {
    setBatchItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? {
              ...it,
              targetFormat: target,
              status: 'ready',
              outputBlob: undefined,
              outputName: undefined,
              outputSize: undefined,
              error: undefined,
            }
          : it
      )
    );
  };

  const handleApplyTargetToAll = (target: FileFormat) => {
    setBatchItems((prev) =>
      prev.map((it) => {
        const compatible = getCompatibleTargets(it.sourceFormat);
        if (!compatible.includes(target)) return it;
        return {
          ...it,
          targetFormat: target,
          status: 'ready',
          outputBlob: undefined,
          outputName: undefined,
          outputSize: undefined,
          error: undefined,
        };
      })
    );
  };

  const handleSelectPreset = (target: FileFormat, scrollId?: string) => {
    setSelectedTarget(target);
    if (scrollId) {
      document.getElementById(scrollId)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectToolFromDirectory = (preset: ToolPreset) => {
    setSelectedTarget(preset.to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 250);
  };

  const handleLoadSampleBatch = () => {
    const mdSample = new File(
      [
        `# Product Migration Spec\n\nAll \\{escaped\\}\\\\ characters and double entities (&amp;mdash;) are sanitized cleanly.\n\n## Milestones\n\n- Parse source structure without stray backslashes\n- Render **Word (.docx)**, **PDF**, and **HTML** tables\n\n| Module | Status | Target |\n| :--- | :--- | :--- |\n| Sanitizer | Active | Markdown / RTF |\n| Vector PDF | Active | A4 / Letter |\n| ZIP Packager | Active | Multi-file batch |\n`,
      ],
      'migration-spec.md',
      { type: 'text/markdown' }
    );

    const jsonSample = new File(
      [
        JSON.stringify(
          [
            { sku: 'FT-101', name: 'Document Engine', category: 'Core', active: true },
            { sku: 'FT-102', name: 'CSV Serializer', category: 'Data', active: true },
            { sku: 'FT-103', name: 'Image Rasterizer', category: 'Media', active: true },
          ],
          null,
          2
        ),
      ],
      'catalog-records.json',
      { type: 'application/json' }
    );

    const svgSample = new File(
      [
        `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240"><rect width="400" height="240" rx="24" fill="#13120f"/><circle cx="120" cy="120" r="54" fill="#10b981" fill-opacity="0.2" stroke="#34d399" stroke-width="3"/><text x="200" y="128" fill="#f2f1ed" font-family="Georgia, serif" font-size="28" font-weight="600">FileTo</text></svg>`,
      ],
      'brand-mark.svg',
      { type: 'image/svg+xml' }
    );

    enqueueFiles([mdSample, jsonSample, svgSample]);
  };

  const selectedMeta = FORMAT_REGISTRY[selectedTarget];

  return (
    <div id="top" className="min-h-screen flex flex-col ambient-emerald-bg transition-colors duration-200">
      <Navbar
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onSelectPreset={handleSelectPreset}
        onOpenEditor={() => {
          setIsEditorOpen(true);
          setTimeout(() => {
            document.getElementById('live-editor')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 50);
        }}
      />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="w-full min-h-[calc(100vh-4rem)] flex flex-col justify-center px-6 sm:px-10 lg:px-16 py-14 text-center">
          <p className="text-xs sm:text-sm font-medium tracking-wide text-emerald-700 dark:text-emerald-400 mb-5">
            Client-Side Studio · Zero Server Uploads
          </p>

          <h1 className="font-serif text-5xl sm:text-6xl lg:text-[4.25rem] font-semibold tracking-tight leading-[1.08] text-stone-900 dark:text-[#f3f2ee] text-balance max-w-5xl mx-auto">
            Convert Documents, Data, Images & More
          </h1>

          <p className="mt-6 text-base sm:text-lg text-stone-600 dark:text-stone-400 max-w-2xl mx-auto leading-relaxed">
            Multi-format file converter with real-time preview, clean typography formatting, and one-click batch ZIP export directly in your browser.
          </p>

          {/* Target Format Quick Tabs */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-xs sm:text-sm">
            <span className="text-stone-500 dark:text-stone-400 mr-1.5">Convert files to:</span>
            {HERO_QUICK_TARGETS.map((fmt) => {
              const meta = FORMAT_REGISTRY[fmt];
              const Icon = FORMAT_TAB_ICONS[fmt] || FileText;
              const isActive = selectedTarget === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setSelectedTarget(fmt)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-medium transition-colors border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400 bg-emerald-500/[0.08] rounded-t-md'
                      : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{meta.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Start Dashed Emerald Dropzone */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Drop files here to convert or click to browse"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`mt-5 w-full max-w-4xl mx-auto rounded-2xl border border-dashed transition-colors p-8 sm:p-10 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              isDragging
                ? 'border-emerald-400 bg-emerald-500/15'
                : 'border-emerald-700/45 dark:border-emerald-500/35 bg-emerald-950/[0.04] dark:bg-[#191d19]/75 hover:border-emerald-500/70 hover:bg-emerald-500/[0.06]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={getAcceptString()}
              className="hidden"
              onChange={(e) => {
                if (e.target.files) {
                  enqueueFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-600/15 dark:bg-emerald-500/15 border border-emerald-600/25 dark:border-emerald-500/25 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
                  <FilePlus2 className="w-5 h-5" />
                </div>

                <div>
                  <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                    Drop Files to Convert
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-stone-600 dark:text-stone-300">
                    Drag and drop one or multiple files to convert to{' '}
                    <strong className="font-semibold text-stone-900 dark:text-white uppercase">
                      {selectedMeta.shortLabel}
                    </strong>
                    , or click to browse.
                  </p>
                  <p className="mt-2.5 text-[11px] text-stone-500 dark:text-stone-400">
                    Batch queue · One-click ZIP · Supports .md, .docx, .pdf, .html, .json, .csv, .yaml, .xml, .png, .jpg, .webp, .svg
                  </p>
                </div>
              </div>

              <span className="w-9 h-9 rounded-full border border-black/15 dark:border-white/15 flex items-center justify-center text-stone-600 dark:text-stone-300 shrink-0">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* Secondary Utility Actions below Dropzone */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-stone-600 dark:text-stone-400">
            <a
              href="#tools-directory"
              className="inline-flex items-center gap-1 hover:text-stone-950 dark:hover:text-white transition-colors"
            >
              <span>View All Tools</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={handleLoadSampleBatch}
              className="inline-flex items-center gap-1.5 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Try Sample Batch (3 files)</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEditorOpen((prev) => !prev)}
              className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              {isEditorOpen ? 'Hide Live Editor' : 'Paste Text in Live Editor'}
            </button>
          </div>
        </section>

        {/* Batch Conversion Workspace (renders when files are queued) */}
        <BatchWorkspace
          items={batchItems}
          options={options}
          isConvertingAll={isConvertingAll}
          isZipping={isZipping}
          onOptionsChange={setOptions}
          onAddFiles={() => fileInputRef.current?.click()}
          onChangeTarget={handleChangeTarget}
          onApplyTargetToAll={handleApplyTargetToAll}
          onConvertAll={handleConvertAll}
          onConvertOne={handleConvertOne}
          onDownloadOne={handleDownloadOne}
          onDownloadAllZip={handleDownloadAllZip}
          onRemoveItem={(id) => setBatchItems((prev) => prev.filter((it) => it.id !== id))}
          onClearAll={() => setBatchItems([])}
        />

        {/* Split-Pane Live Editor & Preview */}
        <LiveEditorPanel
          isOpen={isEditorOpen}
          initialTarget={selectedTarget}
          options={options}
          onClose={() => setIsEditorOpen(false)}
          onAddToBatch={(file, targetFmt) => enqueueFiles([file], targetFmt)}
        />

        {/* All Tools Directory */}
        <ToolsDirectory onSelectTool={handleSelectToolFromDirectory} />

        {/* Editorial Capabilities Breakdown */}
        <section className="w-full px-6 sm:px-10 lg:px-16 py-20 border-t border-black/8 dark:border-white/8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div>
              <h3 className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
                Clean Typography, Zero Escapes
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                Built-in backslash and entity sanitization removes stray{' '}
                <code className="font-mono text-xs px-1 py-0.5 rounded bg-black/5 dark:bg-white/8">
                  {'\\{text\\}\\\\'}
                </code>{' '}
                artifacts from exported notes while keeping fenced code blocks intact.
              </p>
            </div>

            <div>
              <h3 className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
                Mixed Multi-File Batch ZIP
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                Drop Markdown reports, Word documents, JSON datasets, and SVG/PNG images together, pick individual or bulk targets, and export everything in one ZIP archive.
              </p>
            </div>

            <div>
              <h3 className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
                Client-Side Execution
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                OOXML Word generation, vector PDF pagination, spreadsheet parsing, and raster encoding all happen inside your browser with zero external file uploads.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-black/8 dark:border-white/8 py-8">
        <div className="w-full px-6 sm:px-10 lg:px-16 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500 dark:text-stone-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-stone-800 dark:text-stone-200">FileTo</span>
            <span>·</span>
            <span>Local browser file converter</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleSelectPreset('docx')}
              className="hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Word (.docx)
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('pdf')}
              className="hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              PDF
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('csv')}
              className="hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              CSV / JSON
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('webp')}
              className="hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              WebP / PNG
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;

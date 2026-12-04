import { useState } from 'react';
import {
  AlertCircle,
  Archive,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FilePlus,
  Loader2,
  Play,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { BatchItem, ConversionOptions, FileFormat } from '../types/converter';
import { FORMAT_REGISTRY, formatBytes, getCompatibleTargets } from '../utils/formatRegistry';
import { OptionsPanel } from './OptionsPanel';

interface BatchWorkspaceProps {
  items: BatchItem[];
  options: ConversionOptions;
  isConvertingAll: boolean;
  isZipping: boolean;
  onOptionsChange: (next: ConversionOptions) => void;
  onAddFiles: () => void;
  onChangeTarget: (id: string, target: FileFormat) => void;
  onApplyTargetToAll: (target: FileFormat) => void;
  onConvertAll: () => void;
  onConvertOne: (id: string) => void;
  onDownloadOne: (item: BatchItem) => void;
  onDownloadAllZip: () => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
}

export function BatchWorkspace({
  items,
  options,
  isConvertingAll,
  isZipping,
  onOptionsChange,
  onAddFiles,
  onChangeTarget,
  onApplyTargetToAll,
  onConvertAll,
  onConvertOne,
  onDownloadOne,
  onDownloadAllZip,
  onRemoveItem,
  onClearAll,
}: BatchWorkspaceProps) {
  const [showOptions, setShowOptions] = useState(false);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [inspectMode, setInspectMode] = useState<'rendered' | 'raw'>('rendered');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bulkTarget, setBulkTarget] = useState<FileFormat | ''>('');

  if (items.length === 0) return null;

  const totalSize = items.reduce((sum, it) => sum + it.size, 0);
  const doneCount = items.filter((it) => it.status === 'done').length;
  const inspectedItem = items.find((it) => it.id === inspectedId) || null;

  const allTargets = Array.from(
    new Set(items.flatMap((it) => getCompatibleTargets(it.sourceFormat)))
  );

  const handleCopy = async (item: BatchItem) => {
    const content = item.previewText || item.previewHtml || '';
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <section
      id="batch-workspace"
      className="w-full px-6 sm:px-10 lg:px-16 pb-16"
    >
      <div className="rounded-xl border border-black/12 dark:border-white/12 bg-white/80 dark:bg-[#191814]/90 overflow-hidden">
        {/* Top Toolbar */}
        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-black/8 dark:border-white/8">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Batch Conversion Queue
            </h2>
            <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
              {items.length} {items.length === 1 ? 'file' : 'files'} · {formatBytes(totalSize)}
              {doneCount > 0 ? ` · ${doneCount} converted` : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Bulk Target Override */}
            <select
              aria-label="Set target format for all compatible files"
              value={bulkTarget}
              onChange={(e) => {
                const val = e.target.value as FileFormat | '';
                setBulkTarget(val);
                if (val) onApplyTargetToAll(val);
              }}
              className="h-9 rounded-lg border border-black/15 dark:border-white/15 bg-white dark:bg-[#13120f] px-3 text-xs text-stone-800 dark:text-stone-200 cursor-pointer"
            >
              <option value="">Set all compatible to…</option>
              {allTargets.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {FORMAT_REGISTRY[fmt].label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onAddFiles}
              className="h-9 px-3 rounded-lg border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/6 text-xs font-medium text-stone-700 dark:text-stone-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus className="w-3.5 h-3.5" />
              Add Files
            </button>

            <button
              type="button"
              onClick={() => setShowOptions((prev) => !prev)}
              className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showOptions
                  ? 'border-emerald-600/60 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-black/15 dark:border-white/15 text-stone-700 dark:text-stone-200 hover:bg-black/5 dark:hover:bg-white/6'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Options
            </button>

            <button
              type="button"
              onClick={onConvertAll}
              disabled={isConvertingAll}
              className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isConvertingAll ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              Convert All
            </button>

            {doneCount > 0 && (
              <button
                type="button"
                onClick={onDownloadAllZip}
                disabled={isZipping}
                className="h-9 px-4 rounded-lg bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-white text-white dark:text-stone-900 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isZipping ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Archive className="w-3.5 h-3.5" />
                )}
                Download All (.zip)
              </button>
            )}

            <button
              type="button"
              onClick={onClearAll}
              aria-label="Clear all files"
              className="h-9 px-2.5 rounded-lg text-stone-500 hover:text-red-600 dark:text-stone-400 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Options Drawer */}
        {showOptions && <OptionsPanel options={options} onChange={onOptionsChange} />}

        {/* High-Density Batch File Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-black/8 dark:border-white/8 text-xs font-medium text-stone-500 dark:text-stone-400">
                <th className="py-3 px-5">File</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Target Format</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const compatible = getCompatibleTargets(item.sourceFormat);
                const isInspected = inspectedId === item.id;

                return (
                  <tr
                    key={item.id}
                    className={`border-b border-black/6 dark:border-white/6 last:border-b-0 transition-colors ${
                      isInspected
                        ? 'bg-emerald-500/[0.06]'
                        : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
                    }`}
                  >
                    <td className="py-3 px-5 max-w-[260px]">
                      <div className="font-medium text-stone-900 dark:text-stone-100 truncate" title={item.name}>
                        {item.name}
                      </div>
                      <div className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                        {formatBytes(item.size)}
                        {item.outputSize !== undefined && item.status === 'done'
                          ? ` → ${formatBytes(item.outputSize)}`
                          : ''}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono text-xs uppercase text-stone-600 dark:text-stone-300 whitespace-nowrap">
                      {FORMAT_REGISTRY[item.sourceFormat].shortLabel}
                    </td>

                    <td className="py-3 px-4">
                      <select
                        aria-label={`Target format for ${item.name}`}
                        value={item.targetFormat}
                        onChange={(e) => onChangeTarget(item.id, e.target.value as FileFormat)}
                        className="h-8 rounded-md border border-black/15 dark:border-white/15 bg-white dark:bg-[#13120f] px-2.5 text-xs text-stone-900 dark:text-stone-100 cursor-pointer"
                      >
                        {compatible.map((fmt) => (
                          <option key={fmt} value={fmt}>
                            {FORMAT_REGISTRY[fmt].label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      {item.status === 'ready' && (
                        <span className="text-stone-500 dark:text-stone-400">Ready</span>
                      )}
                      {item.status === 'converting' && (
                        <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Converting
                        </span>
                      )}
                      {item.status === 'done' && (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 tabular-nums">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          Converted
                          {item.durationMs !== undefined ? ` · ${item.durationMs}ms` : ''}
                        </span>
                      )}
                      {item.status === 'error' && (
                        <span
                          className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 max-w-[220px] truncate"
                          title={item.error}
                        >
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {item.error || 'Conversion failed'}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {item.status !== 'done' && (
                          <button
                            type="button"
                            onClick={() => onConvertOne(item.id)}
                            disabled={item.status === 'converting'}
                            className="h-8 px-2.5 rounded-md border border-black/15 dark:border-white/15 hover:border-emerald-600/60 text-xs font-medium text-stone-700 dark:text-stone-200 transition-colors cursor-pointer"
                          >
                            Convert
                          </button>
                        )}

                        {item.status === 'done' && (
                          <>
                            {(item.previewText || item.previewHtml || item.previewImageUrl) && (
                              <button
                                type="button"
                                onClick={() => setInspectedId(isInspected ? null : item.id)}
                                className={`h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                  isInspected
                                    ? 'border-emerald-600 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                                    : 'border-black/15 dark:border-white/15 text-stone-700 dark:text-stone-200 hover:bg-black/5 dark:hover:bg-white/6'
                                }`}
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Preview
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onDownloadOne(item)}
                              className="h-8 px-3 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Save
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="h-8 w-8 rounded-md inline-flex items-center justify-center text-stone-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Inline Output Inspector */}
        {inspectedItem && (
          <div className="border-t border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-[#13120f]/80 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Preview: {inspectedItem.outputName}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {FORMAT_REGISTRY[inspectedItem.sourceFormat].label} →{' '}
                  {FORMAT_REGISTRY[inspectedItem.targetFormat].label}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {inspectedItem.previewHtml && inspectedItem.previewText && (
                  <div className="inline-flex p-0.5 rounded-lg bg-black/5 dark:bg-white/6 border border-black/8 dark:border-white/8">
                    <button
                      type="button"
                      onClick={() => setInspectMode('rendered')}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                        inspectMode === 'rendered'
                          ? 'bg-white dark:bg-[#23221d] text-stone-900 dark:text-white shadow-sm'
                          : 'text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      Rendered
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectMode('raw')}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                        inspectMode === 'raw'
                          ? 'bg-white dark:bg-[#23221d] text-stone-900 dark:text-white shadow-sm'
                          : 'text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      Raw Output
                    </button>
                  </div>
                )}

                {(inspectedItem.previewText || inspectedItem.previewHtml) && (
                  <button
                    type="button"
                    onClick={() => handleCopy(inspectedItem)}
                    className="h-8 px-3 rounded-md border border-black/15 dark:border-white/15 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-black/5 dark:hover:bg-white/6 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === inspectedItem.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setInspectedId(null)}
                  className="h-8 px-2.5 rounded-md text-xs text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            {inspectedItem.previewImageUrl ? (
              <div className="rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-[#1a1915] p-4 flex justify-center">
                <img
                  src={inspectedItem.previewImageUrl}
                  alt={inspectedItem.outputName || inspectedItem.name}
                  className="max-h-[420px] w-auto object-contain rounded"
                />
              </div>
            ) : inspectedItem.previewHtml &&
              (inspectMode === 'rendered' || !inspectedItem.previewText) ? (
              <div
                className="doc-preview rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-[#1a1915] p-6 max-h-[420px] overflow-y-auto text-stone-800 dark:text-stone-200"
                dangerouslySetInnerHTML={{ __html: inspectedItem.previewHtml }}
              />
            ) : (
              <pre className="rounded-lg border border-black/10 dark:border-white/10 bg-stone-50 dark:bg-[#1a1915] p-4 max-h-[420px] overflow-auto font-mono text-xs leading-relaxed text-stone-800 dark:text-stone-200 whitespace-pre-wrap">
                {inspectedItem.previewText || ''}
              </pre>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

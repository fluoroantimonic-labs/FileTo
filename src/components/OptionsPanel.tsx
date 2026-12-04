import { RotateCcw } from 'lucide-react';
import { DEFAULT_CONVERSION_OPTIONS, type ConversionOptions } from '../types/converter';

interface OptionsPanelProps {
  options: ConversionOptions;
  onChange: (next: ConversionOptions) => void;
}

export function OptionsPanel({ options, onChange }: OptionsPanelProps) {
  const update = <K extends keyof ConversionOptions>(key: K, value: ConversionOptions[K]) => {
    onChange({ ...options, [key]: value });
  };

  return (
    <div className="border-t border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] px-5 py-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            Conversion & Formatting Options
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Controls apply to all files in the batch queue and the live editor.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_CONVERSION_OPTIONS)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset defaults
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
        {/* Column 1: Text & Escape Sanitizer */}
        <div className="space-y-3">
          <p className="font-semibold text-stone-800 dark:text-stone-200">Text Sanitizer</p>
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={options.sanitizeEscapes}
              onChange={(e) => update('sanitizeEscapes', e.target.checked)}
              className="mt-0.5 accent-emerald-600 rounded"
            />
            <span>
              <span className="block font-medium text-stone-800 dark:text-stone-200">
                Clean stray backslashes
              </span>
              <span className="text-stone-500 dark:text-stone-400">
                Fixes {'\\{text\\}\\\\'} and double entities outside code blocks
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={options.smartTypography}
              onChange={(e) => update('smartTypography', e.target.checked)}
              className="mt-0.5 accent-emerald-600 rounded"
            />
            <span>
              <span className="block font-medium text-stone-800 dark:text-stone-200">
                Smart em-dashes & ellipses
              </span>
              <span className="text-stone-500 dark:text-stone-400">
                Converts inline -- to — and ... to …
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={options.normalizeLineEndings}
              onChange={(e) => update('normalizeLineEndings', e.target.checked)}
              className="mt-0.5 accent-emerald-600 rounded"
            />
            <span>
              <span className="block font-medium text-stone-800 dark:text-stone-200">
                Normalize line endings
              </span>
              <span className="text-stone-500 dark:text-stone-400">
                Standardizes CRLF and trailing spaces
              </span>
            </span>
          </label>
        </div>

        {/* Column 2: PDF & Word Layout */}
        <div className="space-y-3">
          <p className="font-semibold text-stone-800 dark:text-stone-200">PDF & Word Layout</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="block text-stone-500 dark:text-stone-400 mb-1">Page size</span>
              <select
                value={options.pageSize}
                onChange={(e) => update('pageSize', e.target.value as ConversionOptions['pageSize'])}
                className="w-full rounded-md border border-black/15 dark:border-white/15 bg-white dark:bg-[#1a1915] px-2.5 py-1.5 text-stone-900 dark:text-stone-100"
              >
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
                <option value="legal">US Legal</option>
              </select>
            </label>
            <label className="block">
              <span className="block text-stone-500 dark:text-stone-400 mb-1">Margins</span>
              <select
                value={options.marginSize}
                onChange={(e) => update('marginSize', e.target.value as ConversionOptions['marginSize'])}
                className="w-full rounded-md border border-black/15 dark:border-white/15 bg-white dark:bg-[#1a1915] px-2.5 py-1.5 text-stone-900 dark:text-stone-100"
              >
                <option value="compact">Compact</option>
                <option value="normal">Normal</option>
                <option value="wide">Wide</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="block text-stone-500 dark:text-stone-400 mb-1">Document style</span>
            <select
              value={options.docTheme}
              onChange={(e) => update('docTheme', e.target.value as ConversionOptions['docTheme'])}
              className="w-full rounded-md border border-black/15 dark:border-white/15 bg-white dark:bg-[#1a1915] px-2.5 py-1.5 text-stone-900 dark:text-stone-100"
            >
              <option value="editorial">Editorial Serif</option>
              <option value="technical">Technical Sans</option>
              <option value="minimal">Minimal Clean</option>
            </select>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={options.includePageNumbers}
              onChange={(e) => update('includePageNumbers', e.target.checked)}
              className="accent-emerald-600 rounded"
            />
            <span className="text-stone-700 dark:text-stone-300">Include footer page numbers</span>
          </label>
        </div>

        {/* Column 3: Data Serialization */}
        <div className="space-y-3">
          <p className="font-semibold text-stone-800 dark:text-stone-200">Structured Data</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="block text-stone-500 dark:text-stone-400 mb-1">JSON indent</span>
              <select
                value={options.jsonIndent}
                onChange={(e) => update('jsonIndent', Number(e.target.value) as ConversionOptions['jsonIndent'])}
                className="w-full rounded-md border border-black/15 dark:border-white/15 bg-white dark:bg-[#1a1915] px-2.5 py-1.5 text-stone-900 dark:text-stone-100"
              >
                <option value={2}>2 spaces</option>
                <option value={4}>4 spaces</option>
                <option value={0}>Minified</option>
              </select>
            </label>
            <label className="block">
              <span className="block text-stone-500 dark:text-stone-400 mb-1">CSV delimiter</span>
              <select
                value={options.csvDelimiter}
                onChange={(e) => update('csvDelimiter', e.target.value as ConversionOptions['csvDelimiter'])}
                className="w-full rounded-md border border-black/15 dark:border-white/15 bg-white dark:bg-[#1a1915] px-2.5 py-1.5 text-stone-900 dark:text-stone-100"
              >
                <option value=",">Comma (,)</option>
                <option value=";">Semicolon (;)</option>
                <option value={'\t'}>Tab (\t)</option>
              </select>
            </label>
          </div>
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={options.flattenJson}
              onChange={(e) => update('flattenJson', e.target.checked)}
              className="mt-0.5 accent-emerald-600 rounded"
            />
            <span>
              <span className="block font-medium text-stone-800 dark:text-stone-200">
                Flatten nested objects
              </span>
              <span className="text-stone-500 dark:text-stone-400">
                Maps nested JSON keys into dot-notation columns
              </span>
            </span>
          </label>
        </div>

        {/* Column 4: Image Export */}
        <div className="space-y-3">
          <p className="font-semibold text-stone-800 dark:text-stone-200">Image Export</p>
          <label className="block">
            <div className="flex justify-between text-stone-500 dark:text-stone-400 mb-1">
              <span>JPEG / WebP quality</span>
              <span className="font-mono tabular-nums text-stone-800 dark:text-stone-200">
                {Math.round(options.imageQuality * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.02}
              value={options.imageQuality}
              onChange={(e) => update('imageQuality', parseFloat(e.target.value))}
              className="w-full accent-emerald-600"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="block text-stone-500 dark:text-stone-400 mb-1">Max width</span>
              <select
                value={options.imageMaxWidth ?? ''}
                onChange={(e) =>
                  update('imageMaxWidth', e.target.value ? Number(e.target.value) : null)
                }
                className="w-full rounded-md border border-black/15 dark:border-white/15 bg-white dark:bg-[#1a1915] px-2.5 py-1.5 text-stone-900 dark:text-stone-100"
              >
                <option value="">Original</option>
                <option value="2560">2560 px</option>
                <option value="1920">1920 px</option>
                <option value="1280">1280 px</option>
                <option value="800">800 px</option>
              </select>
            </label>
            <label className="block">
              <span className="block text-stone-500 dark:text-stone-400 mb-1">Transparency fill</span>
              <select
                value={options.imageBgColor}
                onChange={(e) => update('imageBgColor', e.target.value)}
                className="w-full rounded-md border border-black/15 dark:border-white/15 bg-white dark:bg-[#1a1915] px-2.5 py-1.5 text-stone-900 dark:text-stone-100"
              >
                <option value="#ffffff">White</option>
                <option value="#13120f">Charcoal</option>
                <option value="transparent">Transparent</option>
              </select>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

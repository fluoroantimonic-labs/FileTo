import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { FormatCategory, ToolPreset } from '../types/converter';
import { TOOL_PRESETS } from '../utils/formatRegistry';

interface ToolsDirectoryProps {
  onSelectTool: (preset: ToolPreset) => void;
}

export function ToolsDirectory({ onSelectTool }: ToolsDirectoryProps) {
  const [category, setCategory] = useState<'all' | FormatCategory>('all');

  const filtered =
    category === 'all' ? TOOL_PRESETS : TOOL_PRESETS.filter((tool) => tool.category === category);

  return (
    <section id="tools-directory" className="w-full px-6 sm:px-10 lg:px-16 py-20 border-t border-black/8 dark:border-white/8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            All Conversion Tools
          </h2>
          <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-xl">
            Select any format pair to configure the converter, or drop mixed files directly into the batch queue above.
          </p>
        </div>

        {/* Category segmented control */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-black/5 dark:bg-white/5 border border-black/8 dark:border-white/8 self-start">
          {(
            [
              { id: 'all', label: 'All Tools' },
              { id: 'document', label: 'Documents' },
              { id: 'data', label: 'Data' },
              { id: 'image', label: 'Images' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === tab.id
                  ? 'bg-white dark:bg-[#21201b] text-stone-900 dark:text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map((tool) => (
          <button
            key={tool.id}
            type="button"
            onClick={() => onSelectTool(tool)}
            className="group text-left p-5 rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-[#191814]/80 hover:border-emerald-600/50 dark:hover:border-emerald-500/45 hover:bg-emerald-500/[0.03] transition-colors flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400 mb-2">
                <span className="font-mono uppercase tracking-wider">
                  {tool.from} → {tool.to}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-emerald-500 transition-colors" />
              </div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {tool.label}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                {tool.summary}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

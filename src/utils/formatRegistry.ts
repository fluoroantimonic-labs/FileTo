import type { FileFormat, FormatMeta, ToolPreset } from '../types/converter';

export const FORMAT_REGISTRY: Record<FileFormat, FormatMeta> = {
  md: {
    id: 'md',
    label: 'Markdown',
    shortLabel: 'MD',
    extension: 'md',
    mimeType: 'text/markdown;charset=utf-8',
    category: 'document',
    description: 'GitHub-flavored Markdown with tables, code blocks, and task lists',
    acceptedExtensions: ['.md', '.markdown', '.mdx', '.mdown'],
  },
  docx: {
    id: 'docx',
    label: 'Word (.docx)',
    shortLabel: 'Word',
    extension: 'docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    category: 'document',
    description: 'Native Microsoft Word OpenXML document with headings and tables',
    acceptedExtensions: ['.docx'],
  },
  pdf: {
    id: 'pdf',
    label: 'PDF Document',
    shortLabel: 'PDF',
    extension: 'pdf',
    mimeType: 'application/pdf',
    category: 'document',
    description: 'Selectable vector PDF with pagination and clean margins',
    acceptedExtensions: ['.pdf'],
  },
  html: {
    id: 'html',
    label: 'HTML5 Page',
    shortLabel: 'HTML',
    extension: 'html',
    mimeType: 'text/html;charset=utf-8',
    category: 'document',
    description: 'Standalone styled HTML document ready for web publishing',
    acceptedExtensions: ['.html', '.htm', '.xhtml'],
  },
  txt: {
    id: 'txt',
    label: 'Plain Text',
    shortLabel: 'TXT',
    extension: 'txt',
    mimeType: 'text/plain;charset=utf-8',
    category: 'document',
    description: 'Clean UTF-8 text without stray escape characters',
    acceptedExtensions: ['.txt', '.text', '.log', '.rst'],
  },
  rtf: {
    id: 'rtf',
    label: 'Rich Text (.rtf)',
    shortLabel: 'RTF',
    extension: 'rtf',
    mimeType: 'application/rtf',
    category: 'document',
    description: 'Cross-platform Rich Text Format compatible with WordPad & Pages',
    acceptedExtensions: ['.rtf'],
  },
  json: {
    id: 'json',
    label: 'JSON',
    shortLabel: 'JSON',
    extension: 'json',
    mimeType: 'application/json;charset=utf-8',
    category: 'data',
    description: 'Structured JavaScript Object Notation with configurable indent',
    acceptedExtensions: ['.json', '.geojson', '.jsonl'],
  },
  csv: {
    id: 'csv',
    label: 'CSV Spreadsheet',
    shortLabel: 'CSV',
    extension: 'csv',
    mimeType: 'text/csv;charset=utf-8',
    category: 'data',
    description: 'RFC-4180 comma-separated values for Excel & Sheets',
    acceptedExtensions: ['.csv'],
  },
  tsv: {
    id: 'tsv',
    label: 'TSV Tab-Delimited',
    shortLabel: 'TSV',
    extension: 'tsv',
    mimeType: 'text/tab-separated-values;charset=utf-8',
    category: 'data',
    description: 'Tab-separated tabular export for databases and spreadsheets',
    acceptedExtensions: ['.tsv', '.tab'],
  },
  yaml: {
    id: 'yaml',
    label: 'YAML',
    shortLabel: 'YAML',
    extension: 'yaml',
    mimeType: 'text/yaml;charset=utf-8',
    category: 'data',
    description: 'Human-readable configuration and serialization format',
    acceptedExtensions: ['.yaml', '.yml'],
  },
  xml: {
    id: 'xml',
    label: 'XML',
    shortLabel: 'XML',
    extension: 'xml',
    mimeType: 'application/xml;charset=utf-8',
    category: 'data',
    description: 'Well-formed Extensible Markup Language tree',
    acceptedExtensions: ['.xml', '.rss', '.atom'],
  },
  sql: {
    id: 'sql',
    label: 'SQL Inserts',
    shortLabel: 'SQL',
    extension: 'sql',
    mimeType: 'application/sql;charset=utf-8',
    category: 'data',
    description: 'Parameterized INSERT statements derived from tabular rows',
    acceptedExtensions: ['.sql'],
  },
  png: {
    id: 'png',
    label: 'PNG Image',
    shortLabel: 'PNG',
    extension: 'png',
    mimeType: 'image/png',
    category: 'image',
    description: 'Lossless raster image with full alpha transparency support',
    acceptedExtensions: ['.png'],
  },
  jpg: {
    id: 'jpg',
    label: 'JPEG Image',
    shortLabel: 'JPG',
    extension: 'jpg',
    mimeType: 'image/jpeg',
    category: 'image',
    description: 'Compact photo-ready raster format with quality control',
    acceptedExtensions: ['.jpg', '.jpeg', '.jfif'],
  },
  webp: {
    id: 'webp',
    label: 'WebP Image',
    shortLabel: 'WebP',
    extension: 'webp',
    mimeType: 'image/webp',
    category: 'image',
    description: 'Modern web image format with high compression efficiency',
    acceptedExtensions: ['.webp'],
  },
  svg: {
    id: 'svg',
    label: 'SVG Vector',
    shortLabel: 'SVG',
    extension: 'svg',
    mimeType: 'image/svg+xml',
    category: 'image',
    description: 'Scalable Vector Graphics source ready for raster or PDF export',
    acceptedExtensions: ['.svg'],
  },
  ico: {
    id: 'ico',
    label: 'Favicon (.ico)',
    shortLabel: 'ICO',
    extension: 'ico',
    mimeType: 'image/x-icon',
    category: 'image',
    description: 'Windows & browser favicon container (64x64 PNG-encoded)',
    acceptedExtensions: ['.ico'],
  },
  bmp: {
    id: 'bmp',
    label: 'BMP Bitmap',
    shortLabel: 'BMP',
    extension: 'bmp',
    mimeType: 'image/bmp',
    category: 'image',
    description: 'Uncompressed Windows bitmap image format',
    acceptedExtensions: ['.bmp'],
  },
};

export const ALL_FORMATS = Object.values(FORMAT_REGISTRY);

export const HERO_QUICK_TARGETS: FileFormat[] = [
  'docx',
  'pdf',
  'html',
  'md',
  'json',
  'csv',
  'png',
  'webp',
];

export const TOOL_PRESETS: ToolPreset[] = [
  { id: 'md-docx', label: 'Markdown to Word', from: 'md', to: 'docx', category: 'document', summary: 'Clean OOXML headings, lists, code blocks, and tables' },
  { id: 'md-pdf', label: 'Markdown to PDF', from: 'md', to: 'pdf', category: 'document', summary: 'Selectable vector PDF with clean typography and margins' },
  { id: 'md-html', label: 'Markdown to HTML', from: 'md', to: 'html', category: 'document', summary: 'Sanitized, self-contained HTML5 with print styles' },
  { id: 'md-png', label: 'Markdown to Image', from: 'md', to: 'png', category: 'document', summary: 'High-DPI rendered document card ready to share' },
  { id: 'docx-md', label: 'Word to Markdown', from: 'docx', to: 'md', category: 'document', summary: 'Extract .docx formatting cleanly without backslash clutter' },
  { id: 'html-md', label: 'HTML to Markdown', from: 'html', to: 'md', category: 'document', summary: 'GFM-compliant Markdown with tables and zero stray escapes' },
  { id: 'pdf-md', label: 'PDF to Markdown', from: 'pdf', to: 'md', category: 'document', summary: 'Reconstruct paragraphs and structure from PDF files' },
  { id: 'pdf-txt', label: 'PDF to Text', from: 'pdf', to: 'txt', category: 'document', summary: 'Extract clean line-ordered text from multi-page PDFs' },
  { id: 'json-csv', label: 'JSON to CSV', from: 'json', to: 'csv', category: 'data', summary: 'Flatten nested objects into spreadsheet-ready columns' },
  { id: 'csv-json', label: 'CSV to JSON', from: 'csv', to: 'json', category: 'data', summary: 'Auto-typed JSON arrays with configurable indentation' },
  { id: 'yaml-json', label: 'YAML to JSON', from: 'yaml', to: 'json', category: 'data', summary: 'Parse YAML configs into strict formatted JSON' },
  { id: 'json-yaml', label: 'JSON to YAML', from: 'json', to: 'yaml', category: 'data', summary: 'Convert JSON payloads into readable YAML manifests' },
  { id: 'json-xml', label: 'JSON to XML', from: 'json', to: 'xml', category: 'data', summary: 'Serialize structured objects into well-formed XML' },
  { id: 'csv-md', label: 'CSV to Markdown', from: 'csv', to: 'md', category: 'data', summary: 'Turn spreadsheet rows into aligned GFM tables' },
  { id: 'json-sql', label: 'JSON to SQL', from: 'json', to: 'sql', category: 'data', summary: 'Generate INSERT INTO statements from JSON arrays' },
  { id: 'png-webp', label: 'PNG to WebP', from: 'png', to: 'webp', category: 'image', summary: 'Shrink web assets with adjustable quality and resize' },
  { id: 'svg-png', label: 'SVG to PNG', from: 'svg', to: 'png', category: 'image', summary: 'Rasterize vector graphics cleanly at custom widths' },
  { id: 'png-jpg', label: 'PNG to JPEG', from: 'png', to: 'jpg', category: 'image', summary: 'Convert transparent PNGs with custom background fill' },
  { id: 'jpg-pdf', label: 'Image to PDF', from: 'jpg', to: 'pdf', category: 'image', summary: 'Embed photos or scans onto clean centered PDF pages' },
  { id: 'png-ico', label: 'Image to Favicon', from: 'png', to: 'ico', category: 'image', summary: 'Export crisp 64x64 .ico favicons for websites' },
];

export function detectFormatFromFile(file: File): FileFormat {
  const name = file.name.toLowerCase();
  const dotIdx = name.lastIndexOf('.');
  const ext = dotIdx !== -1 ? name.slice(dotIdx) : '';

  for (const meta of ALL_FORMATS) {
    if (meta.acceptedExtensions.includes(ext)) {
      return meta.id;
    }
  }

  const mime = (file.type || '').toLowerCase();
  if (mime.includes('markdown')) return 'md';
  if (mime.includes('wordprocessingml')) return 'docx';
  if (mime.includes('pdf')) return 'pdf';
  if (mime.includes('html')) return 'html';
  if (mime.includes('json')) return 'json';
  if (mime.includes('csv')) return 'csv';
  if (mime.includes('tab-separated')) return 'tsv';
  if (mime.includes('yaml')) return 'yaml';
  if (mime.includes('xml') && !mime.includes('svg')) return 'xml';
  if (mime.includes('svg')) return 'svg';
  if (mime.includes('png')) return 'png';
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('bmp')) return 'bmp';
  if (mime.includes('icon')) return 'ico';
  if (mime.includes('rtf')) return 'rtf';

  return 'txt';
}

export function getCompatibleTargets(source: FileFormat): FileFormat[] {
  switch (source) {
    case 'md':
      return ['docx', 'pdf', 'html', 'txt', 'rtf', 'png', 'jpg', 'webp', 'md'];
    case 'docx':
      return ['md', 'pdf', 'html', 'txt', 'rtf', 'png', 'jpg', 'webp'];
    case 'pdf':
      return ['md', 'txt', 'html', 'docx', 'rtf'];
    case 'html':
      return ['md', 'docx', 'pdf', 'txt', 'rtf', 'png', 'jpg', 'webp', 'html'];
    case 'txt':
      return ['md', 'docx', 'pdf', 'html', 'rtf', 'png', 'jpg', 'webp', 'txt'];
    case 'rtf':
      return ['txt', 'md', 'docx', 'pdf', 'html'];
    case 'json':
      return ['csv', 'tsv', 'yaml', 'xml', 'sql', 'md', 'html', 'pdf', 'docx', 'txt', 'json'];
    case 'csv':
      return ['json', 'tsv', 'yaml', 'xml', 'sql', 'md', 'html', 'pdf', 'docx', 'txt'];
    case 'tsv':
      return ['json', 'csv', 'yaml', 'xml', 'sql', 'md', 'html', 'pdf', 'docx', 'txt'];
    case 'yaml':
      return ['json', 'csv', 'tsv', 'xml', 'sql', 'md', 'html', 'pdf', 'docx', 'txt', 'yaml'];
    case 'xml':
      return ['json', 'yaml', 'csv', 'tsv', 'md', 'html', 'pdf', 'docx', 'txt', 'xml'];
    case 'sql':
      return ['txt', 'md', 'html', 'pdf', 'docx'];
    case 'png':
    case 'jpg':
    case 'webp':
    case 'bmp':
    case 'ico':
      return ['webp', 'png', 'jpg', 'ico', 'bmp', 'pdf', 'html', 'txt'].filter(
        (fmt) => fmt !== source || fmt === 'png' || fmt === 'jpg' || fmt === 'webp'
      ) as FileFormat[];
    case 'svg':
      return ['png', 'jpg', 'webp', 'ico', 'bmp', 'pdf', 'html', 'txt'];
    default:
      return ['txt', 'md', 'pdf', 'html'];
  }
}

export function getDefaultTargetForSource(source: FileFormat, preferredTarget?: FileFormat): FileFormat {
  const compatible = getCompatibleTargets(source);
  if (preferredTarget && compatible.includes(preferredTarget) && preferredTarget !== source) {
    return preferredTarget;
  }
  if (source === 'md') return 'docx';
  if (source === 'docx') return 'md';
  if (source === 'pdf') return 'md';
  if (source === 'html') return 'md';
  if (source === 'txt') return 'md';
  if (source === 'rtf') return 'txt';
  if (source === 'json') return 'csv';
  if (source === 'csv') return 'json';
  if (source === 'tsv') return 'csv';
  if (source === 'yaml') return 'json';
  if (source === 'xml') return 'json';
  if (source === 'sql') return 'md';
  if (source === 'png') return 'webp';
  if (source === 'jpg') return 'webp';
  if (source === 'webp') return 'png';
  if (source === 'svg') return 'png';
  return compatible[0] || 'txt';
}

export function getBaseName(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getAcceptString(): string {
  const exts = ALL_FORMATS.flatMap((f) => f.acceptedExtensions);
  return Array.from(new Set(exts)).join(',');
}

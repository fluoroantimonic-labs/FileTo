export type FileFormat =
  | 'md'
  | 'docx'
  | 'pdf'
  | 'html'
  | 'txt'
  | 'rtf'
  | 'json'
  | 'csv'
  | 'tsv'
  | 'yaml'
  | 'xml'
  | 'sql'
  | 'png'
  | 'jpg'
  | 'webp'
  | 'svg'
  | 'ico'
  | 'bmp';

export type FormatCategory = 'document' | 'data' | 'image';

export interface FormatMeta {
  id: FileFormat;
  label: string;
  shortLabel: string;
  extension: string;
  mimeType: string;
  category: FormatCategory;
  description: string;
  acceptedExtensions: string[];
}

export interface ConversionOptions {
  sanitizeEscapes: boolean;
  smartTypography: boolean;
  normalizeLineEndings: boolean;
  pageSize: 'a4' | 'letter' | 'legal';
  marginSize: 'compact' | 'normal' | 'wide';
  docTheme: 'editorial' | 'technical' | 'minimal';
  includePageNumbers: boolean;
  imageQuality: number;
  imageMaxWidth: number | null;
  imageBgColor: string;
  jsonIndent: 2 | 4 | 0;
  csvDelimiter: ',' | ';' | '\t';
  flattenJson: boolean;
}

export interface BatchItem {
  id: string;
  file: File;
  name: string;
  baseName: string;
  sourceFormat: FileFormat;
  targetFormat: FileFormat;
  size: number;
  status: 'ready' | 'converting' | 'done' | 'error';
  error?: string;
  outputBlob?: Blob;
  outputName?: string;
  outputSize?: number;
  previewText?: string;
  previewHtml?: string;
  previewImageUrl?: string;
  sourcePreviewText?: string;
  durationMs?: number;
}

export interface ToolPreset {
  id: string;
  label: string;
  from: FileFormat;
  to: FileFormat;
  category: FormatCategory;
  summary: string;
}

export const DEFAULT_CONVERSION_OPTIONS: ConversionOptions = {
  sanitizeEscapes: true,
  smartTypography: false,
  normalizeLineEndings: true,
  pageSize: 'a4',
  marginSize: 'normal',
  docTheme: 'editorial',
  includePageNumbers: true,
  imageQuality: 0.92,
  imageMaxWidth: null,
  imageBgColor: '#ffffff',
  jsonIndent: 2,
  csvDelimiter: ',',
  flattenJson: true,
};

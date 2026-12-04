import { XMLBuilder, XMLParser } from 'fast-xml-parser';
import * as yaml from 'js-yaml';
import Papa from 'papaparse';
import type { ConversionOptions, FileFormat } from '../types/converter';
import { escapeHtml } from './documentExport';

function flattenObject(obj: Record<string, unknown>, prefix = ''): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenObject(value as Record<string, unknown>, fullKey));
    } else if (Array.isArray(value)) {
      result[fullKey] = value.every((v) => typeof v !== 'object' || v === null)
        ? value.join('; ')
        : JSON.stringify(value);
    } else {
      result[fullKey] = value;
    }
  }
  return result;
}

function toRowArray(data: unknown, flatten: boolean): Array<Record<string, unknown>> {
  let rows: unknown[] = [];

  if (Array.isArray(data)) {
    rows = data;
  } else if (data && typeof data === 'object') {
    const entries = Object.entries(data as Record<string, unknown>);
    const firstArrayEntry = entries.find(([, v]) => Array.isArray(v));
    if (firstArrayEntry && Array.isArray(firstArrayEntry[1])) {
      rows = firstArrayEntry[1];
    } else {
      rows = [data];
    }
  } else {
    rows = [{ value: data }];
  }

  return rows.map((item) => {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      return flatten ? flattenObject(item as Record<string, unknown>) : (item as Record<string, unknown>);
    }
    return { value: item };
  });
}

export function parseStructuredData(
  rawText: string,
  sourceFormat: 'json' | 'csv' | 'tsv' | 'yaml' | 'xml'
): unknown {
  const text = rawText.trim();
  if (!text) return [];

  switch (sourceFormat) {
    case 'json':
      return JSON.parse(text);
    case 'yaml':
      return yaml.load(text);
    case 'csv':
    case 'tsv': {
      const parsed = Papa.parse<Record<string, unknown>>(text, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
        delimiter: sourceFormat === 'tsv' ? '\t' : undefined,
      });
      if (parsed.errors.length > 0 && parsed.data.length === 0) {
        throw new Error(parsed.errors[0].message);
      }
      return parsed.data;
    }
    case 'xml': {
      const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '@_',
        parseTagValue: true,
        trimValues: true,
      });
      const parsed = parser.parse(text) as Record<string, unknown>;
      // Unwrap single root container if it holds a row array for clean CSV/JSON interoperability
      const keys = Object.keys(parsed).filter((k) => !k.startsWith('?'));
      if (keys.length === 1) {
        const rootVal = parsed[keys[0]];
        if (rootVal && typeof rootVal === 'object' && !Array.isArray(rootVal)) {
          const innerKeys = Object.keys(rootVal as Record<string, unknown>);
          if (innerKeys.length === 1 && Array.isArray((rootVal as Record<string, unknown>)[innerKeys[0]])) {
            return (rootVal as Record<string, unknown>)[innerKeys[0]];
          }
        }
        return rootVal;
      }
      return parsed;
    }
  }
}

export function serializeStructuredData(
  data: unknown,
  targetFormat: FileFormat,
  baseName: string,
  options: ConversionOptions
): { text: string; htmlTable?: string } {
  switch (targetFormat) {
    case 'json': {
      const text =
        options.jsonIndent === 0
          ? JSON.stringify(data)
          : JSON.stringify(data, null, options.jsonIndent);
      return { text };
    }
    case 'yaml': {
      const text = yaml.dump(data, {
        indent: options.jsonIndent === 4 ? 4 : 2,
        lineWidth: 100,
        noRefs: true,
      });
      return { text };
    }
    case 'csv':
    case 'tsv': {
      const rows = toRowArray(data, options.flattenJson);
      const delimiter = targetFormat === 'tsv' ? '\t' : options.csvDelimiter;
      const text = Papa.unparse(rows, { delimiter });
      return { text };
    }
    case 'xml': {
      const builder = new XMLBuilder({
        ignoreAttributes: false,
        attributeNamePrefix: '@_',
        format: true,
        indentBy: '  ',
      });
      const payload = Array.isArray(data) ? { root: { row: data } } : { root: data };
      const xmlBody = builder.build(payload);
      return { text: `<?xml version="1.0" encoding="UTF-8"?>\n${xmlBody}` };
    }
    case 'sql': {
      const rows = toRowArray(data, options.flattenJson);
      const tableName =
        baseName
          .toLowerCase()
          .replace(/[^a-z0-9_]+/g, '_')
          .replace(/^_+|_+$/g, '') || 'records';

      if (rows.length === 0) {
        return { text: `-- No rows found in ${baseName}\n` };
      }
      const columns = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
      const safeCols = columns.map((c) => `"${c.replace(/"/g, '""')}"`).join(', ');
      const statements = rows.map((row) => {
        const vals = columns.map((col) => {
          const val = row[col];
          if (val === null || val === undefined) return 'NULL';
          if (typeof val === 'number' || typeof val === 'boolean') return String(val);
          const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
          return `'${str.replace(/'/g, "''")}'`;
        });
        return `INSERT INTO "${tableName}" (${safeCols}) VALUES (${vals.join(', ')});`;
      });
      return { text: statements.join('\n') };
    }
    case 'md': {
      const rows = toRowArray(data, options.flattenJson);
      if (rows.length === 0) return { text: '_No tabular data available._' };
      const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
      const header = `| ${cols.join(' | ')} |`;
      const sep = `| ${cols.map(() => '---').join(' | ')} |`;
      const body = rows.map((row) => {
        const cells = cols.map((col) => {
          const val = row[col];
          if (val === null || val === undefined) return '';
          const s = typeof val === 'object' ? JSON.stringify(val) : String(val);
          return s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
        });
        return `| ${cells.join(' | ')} |`;
      });
      return { text: [header, sep, ...body].join('\n') };
    }
    case 'html':
    case 'pdf':
    case 'docx': {
      const rows = toRowArray(data, options.flattenJson);
      if (rows.length === 0) {
        return { text: '<p>No rows found.</p>', htmlTable: '<p>No rows found.</p>' };
      }
      const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
      const thead = `<thead><tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map(
          (row) =>
            `<tr>${cols
              .map((c) => {
                const v = row[c];
                const str = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
                return `<td>${escapeHtml(str)}</td>`;
              })
              .join('')}</tr>`
        )
        .join('')}</tbody>`;
      const tableHtml = `<h1>${escapeHtml(baseName)}</h1>\n<table>\n${thead}\n${tbody}\n</table>`;
      return { text: tableHtml, htmlTable: tableHtml };
    }
    case 'txt': {
      const rows = toRowArray(data, options.flattenJson);
      if (rows.length === 0) return { text: '' };
      const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
      const text = rows
        .map((r, i) => `Row ${i + 1}\n` + cols.map((c) => `  ${c}: ${r[c] ?? ''}`).join('\n'))
        .join('\n\n');
      return { text };
    }
    default:
      return { text: JSON.stringify(data, null, 2) };
  }
}

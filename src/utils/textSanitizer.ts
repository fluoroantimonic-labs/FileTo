import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';

/**
 * Removes stray backslash escapes like \{text}\\, \*, \_, \[, \] outside of fenced
 * code blocks and inline code spans, and fixes double-escaped HTML entities.
 */
export function cleanEscapedText(
  input: string,
  options: {
    sanitizeEscapes: boolean;
    smartTypography: boolean;
    normalizeLineEndings: boolean;
  }
): string {
  let text = input;

  if (options.normalizeLineEndings) {
    text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    // Strip trailing whitespace except intentional Markdown two-space line breaks
    text = text
      .split('\n')
      .map((line) => (line.endsWith('  ') ? line.trimEnd() + '  ' : line.trimEnd()))
      .join('\n');
  }

  if (!options.sanitizeEscapes && !options.smartTypography) {
    return text;
  }

  // Split into fenced code blocks vs normal segments so code is never altered
  const segments = text.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g);

  const processed = segments.map((segment, index) => {
    // Odd indices are fenced code blocks
    if (index % 2 === 1) {
      return segment;
    }

    // Further split by inline code spans (`...`)
    const inlineParts = segment.split(/(`[^`\n]+`)/g);
    return inlineParts
      .map((part, pIdx) => {
        if (pIdx % 2 === 1) {
          return part;
        }

        let out = part;

        if (options.sanitizeEscapes) {
          // Fix double-encoded entities often left by broken converters
          out = out
            .replace(/&amp;mdash;/g, '—')
            .replace(/&amp;ndash;/g, '–')
            .replace(/&amp;nbsp;/g, ' ')
            .replace(/&amp;quot;/g, '"')
            .replace(/&amp;apos;/g, "'")
            .replace(/&amp;lt;/g, '<')
            .replace(/&amp;gt;/g, '>')
            .replace(/&amp;amp;/g, '&');

          // Fix trailing LaTeX/Pandoc line breaks like \{text}\\ or line\\ -> {text}
          out = out.replace(/\\{2}(?=\s*$|\n)/gm, '');
          // Unescape curly braces, square brackets, underscores, asterisks, dots, dashes, hashes, pluses, parens, exclamation marks
          // while leaving genuine double-backslash line breaks inside text alone if needed
          out = out.replace(/\\([{}[\]_*#+.!\-()<>|~$&%@'"`])/g, '$1');
          // Collapse stray double backslashes before spaces or punctuation
          out = out.replace(/\\\\(?=\s|[.,;:!?)}\]])/g, '');
        }

        if (options.smartTypography) {
          // Avoid touching Markdown horizontal rules (--- on its own line) or table separators (|---|)
          out = out
            .split('\n')
            .map((line) => {
              const trimmed = line.trim();
              if (
                /^[-*_]{3,}$/.test(trimmed) ||
                /^\|?[\s:|-]+\|[\s:|-]*$/.test(trimmed) ||
                /^[-+*]\s/.test(trimmed)
              ) {
                return line;
              }
              return line
                .replace(/---/g, '—')
                .replace(/(^|\s)--(\s|$)/g, '$1—$2')
                .replace(/\.\.\./g, '…');
            })
            .join('\n');
        }

        return out;
      })
      .join('');
  });

  return processed.join('');
}

/**
 * Builds a Turndown HTML->Markdown converter that uses GFM tables/strikethrough/tasklists
 * and avoids the over-aggressive backslash escaping (like \{text}\\ or \[item\])
 * common in default Markdown converters.
 */
export function createCleanTurndownService(): TurndownService {
  const service = new TurndownService({
    headingStyle: 'atx',
    hr: '---',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '*',
    strongDelimiter: '**',
    linkStyle: 'inlined',
  });

  service.use(gfm);

  // Override overly aggressive escaping so normal prose isn't littered with \{text}\ or 1\.
  service.escape = (str: string): string => {
    return str
      // Only escape leading ATX headings, blockquotes, or unordered list markers at line start
      .replace(/^(\s*)(#{1,6}\s)/gm, '$1\\$2')
      .replace(/^(\s*)(>\s)/gm, '$1\\$2')
      // Avoid breaking horizontal rules
      .replace(/^(\s*)([-*_]{3,})\s*$/gm, '$1\\$2');
  };

  return service;
}

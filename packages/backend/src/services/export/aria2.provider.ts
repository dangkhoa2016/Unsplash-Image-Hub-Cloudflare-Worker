import type { ExportProvider } from './provider';

export const aria2Provider: ExportProvider = {
  format: 'aria2',
  mimeType: 'text/plain',
  fileExtension: 'aria2',

  export(rows) {
    const lines = rows.map((r) => {
      const parts = [r.sourceUrl];
      parts.push(`  out=${r.filename}`);
      if (r.checksumSha256) {
        parts.push(`  checksum=sha-256=${r.checksumSha256}`);
      }
      return parts.join('\n');
    });

    return {
      content: lines.join('\n\n'),
      mimeType: 'text/plain',
      filename: `unsplash-export-${Date.now()}.aria2`,
    };
  },
};

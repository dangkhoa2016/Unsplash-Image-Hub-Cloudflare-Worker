import type { ExportProvider } from './provider';

export const txtProvider: ExportProvider = {
  format: 'txt',
  mimeType: 'text/plain',
  fileExtension: 'txt',

  export(rows) {
    const lines = rows.map(
      (r) =>
        `URL: ${r.sourceUrl}
File: ${r.filename}
Size: ${r.width}x${r.height}
License: ${r.license || 'N/A'}
Checksum: ${r.checksumSha256 || 'N/A'}
---`
    );

    return {
      content: lines.join('\n'),
      mimeType: 'text/plain',
      filename: `unsplash-export-${Date.now()}.txt`,
    };
  },
};

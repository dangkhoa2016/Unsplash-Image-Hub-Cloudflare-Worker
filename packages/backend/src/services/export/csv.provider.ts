import type { ExportProvider } from './provider';

function escapeCsv(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const csvProvider: ExportProvider = {
  format: 'csv',
  mimeType: 'text/csv',
  fileExtension: 'csv',

  export(rows) {
    const header = 'id,filename,sourceUrl,width,height,license,checksumSha256';
    const lines = rows.map((r) =>
      [
        escapeCsv(r.id),
        escapeCsv(r.filename),
        escapeCsv(r.sourceUrl),
        escapeCsv(r.width),
        escapeCsv(r.height),
        escapeCsv(r.license),
        escapeCsv(r.checksumSha256),
      ].join(',')
    );

    return {
      content: [header, ...lines].join('\n'),
      mimeType: 'text/csv',
      filename: `unsplash-export-${Date.now()}.csv`,
    };
  },
};

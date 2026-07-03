import type { ExportProvider } from './provider';

export const jsonProvider: ExportProvider = {
  format: 'json',
  mimeType: 'application/json',
  fileExtension: 'json',

  export(rows) {
    return {
      content: JSON.stringify(rows, null, 2),
      mimeType: 'application/json',
      filename: `unsplash-export-${Date.now()}.json`,
    };
  },
};

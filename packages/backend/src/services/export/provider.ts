import type { ExportRow, ExportResult } from '@app/shared';

export interface ExportProvider {
  format: string;
  mimeType: string;
  fileExtension: string;
  export(rows: ExportRow[]): ExportResult;
}

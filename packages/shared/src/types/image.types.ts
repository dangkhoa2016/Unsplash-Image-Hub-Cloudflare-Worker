export interface ExportRow {
  id: string;
  filename: string;
  sourceUrl: string;
  width: number | null;
  height: number | null;
  license: string | null;
  checksumSha256: string | null;
}

export interface ExportResult {
  content: string;
  mimeType: string;
  filename: string;
}

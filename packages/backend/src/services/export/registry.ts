import type { ExportProvider } from './provider';
import { txtProvider } from './txt.provider';
import { csvProvider } from './csv.provider';
import { jsonProvider } from './json.provider';
import { aria2Provider } from './aria2.provider';

const providers: Record<string, ExportProvider> = {
  txt: txtProvider,
  csv: csvProvider,
  json: jsonProvider,
  aria2: aria2Provider,
};

export function getExportProvider(format: string): ExportProvider | undefined {
  return providers[format];
}

export function getSupportedFormats(): string[] {
  return Object.keys(providers);
}

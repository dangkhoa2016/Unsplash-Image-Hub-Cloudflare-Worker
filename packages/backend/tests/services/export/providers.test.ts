import { describe, it, expect } from 'vitest';
import { txtProvider } from '../../../src/services/export/txt.provider';
import { csvProvider } from '../../../src/services/export/csv.provider';
import { jsonProvider } from '../../../src/services/export/json.provider';
import { aria2Provider } from '../../../src/services/export/aria2.provider';
import { getExportProvider, getSupportedFormats } from '../../../src/services/export/registry';
import type { ExportRow } from '@app/shared';

const sampleRows: ExportRow[] = [
  {
    id: '1',
    filename: 'photo1.jpg',
    sourceUrl: 'https://images.unsplash.com/photo-1',
    width: 1920,
    height: 1080,
    license: 'unsplash',
    checksumSha256: 'abc123',
  },
  {
    id: '2',
    filename: 'photo2.png',
    sourceUrl: 'https://images.unsplash.com/photo-2',
    width: null,
    height: null,
    license: null,
    checksumSha256: null,
  },
];

describe('TxtProvider', () => {
  it('should produce plain text', () => {
    const result = txtProvider.export(sampleRows);
    expect(result.mimeType).toBe('text/plain');
    expect(result.filename).toMatch(/\.txt$/);
    expect(result.content).toContain('URL: https://images.unsplash.com/photo-1');
    expect(result.content).toContain('File: photo1.jpg');
    expect(result.content).toContain('Size: 1920x1080');
  });

  it('should handle null fields', () => {
    const result = txtProvider.export([sampleRows[1]]);
    expect(result.content).toContain('Size: nullxnull');
    expect(result.content).toContain('License: N/A');
  });
});

describe('CsvProvider', () => {
  it('should produce CSV with header', () => {
    const result = csvProvider.export(sampleRows);
    expect(result.mimeType).toBe('text/csv');
    expect(result.filename).toMatch(/\.csv$/);
    const lines = result.content.split('\n');
    expect(lines[0]).toBe('id,filename,sourceUrl,width,height,license,checksumSha256');
    expect(lines[1]).toContain('photo1.jpg');
    expect(lines[2]).toContain('photo2.png');
  });

  it('should escape commas', () => {
    const rows: ExportRow[] = [
      {
        id: '3',
        filename: 'photo,3.jpg',
        sourceUrl: 'https://example.com/a,b',
        width: 100,
        height: 100,
        license: 'unsplash',
        checksumSha256: null,
      },
    ];
    const result = csvProvider.export(rows);
    expect(result.content).toContain('"photo,3.jpg"');
    expect(result.content).toContain('"https://example.com/a,b"');
  });
});

describe('JsonProvider', () => {
  it('should produce formatted JSON array', () => {
    const result = jsonProvider.export(sampleRows);
    expect(result.mimeType).toBe('application/json');
    expect(result.filename).toMatch(/\.json$/);
    const parsed = JSON.parse(result.content);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].filename).toBe('photo1.jpg');
    expect(parsed[1].filename).toBe('photo2.png');
  });
});

describe('Aria2Provider', () => {
  it('should produce aria2 input format', () => {
    const result = aria2Provider.export(sampleRows);
    expect(result.mimeType).toBe('text/plain');
    expect(result.filename).toMatch(/\.aria2$/);
    expect(result.content).toContain('https://images.unsplash.com/photo-1');
    expect(result.content).toContain('  out=photo1.jpg');
    expect(result.content).toContain('  checksum=sha-256=abc123');
  });

  it('should skip checksum line when null', () => {
    const result = aria2Provider.export([sampleRows[1]]);
    expect(result.content).toContain('https://images.unsplash.com/photo-2');
    expect(result.content).toContain('  out=photo2.png');
    expect(result.content).not.toContain('checksum=');
  });
});

describe('Export registry', () => {
  it('should return providers for all formats', () => {
    expect(getExportProvider('txt')).toBe(txtProvider);
    expect(getExportProvider('csv')).toBe(csvProvider);
    expect(getExportProvider('json')).toBe(jsonProvider);
    expect(getExportProvider('aria2')).toBe(aria2Provider);
  });

  it('should return undefined for unknown formats', () => {
    expect(getExportProvider('xml')).toBeUndefined();
  });

  it('should list supported formats', () => {
    const formats = getSupportedFormats();
    expect(formats).toEqual(['txt', 'csv', 'json', 'aria2']);
  });
});

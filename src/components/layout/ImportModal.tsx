import { useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import type { MeetingRecord } from '../../types/racing';
import { downloadImportTemplateCsv, parseUploadedMeetingsFile } from '../../utils/csv';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (records: MeetingRecord[]) => void;
}

export function ImportModal({ open, onClose, onImport }: ImportModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [pendingRecords, setPendingRecords] = useState<MeetingRecord[]>([]);

  if (!open) return null;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const records = parseUploadedMeetingsFile(text, file.name);
      setPendingRecords(records);
      setPreviewCount(records.length);
    } catch (err) {
      setPendingRecords([]);
      setPreviewCount(null);
      setError(err instanceof Error ? err.message : 'Unable to parse uploaded file.');
    }
  };

  const confirmImport = () => {
    if (pendingRecords.length > 0) {
      onImport(pendingRecords);
      setPendingRecords([]);
      setPreviewCount(null);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-[#004B3E] dark:text-emerald-400" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Import Ad-Hoc CSV / JSON Turnover Data
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-sm">
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Drop a CSV or JSON file with racemeeting turnover records to overlay them live inside
            your browser session (tagged <strong>Custom Upload</strong>). Your file stays 100%
            local and is never sent to any server.
          </p>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--surface-page)] px-6 py-8 text-center transition hover:border-[#004B3E] dark:hover:border-emerald-400">
            <Upload className="h-8 w-8 text-[#004B3E] dark:text-emerald-400" />
            <span className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
              Choose a .csv or .json file
            </span>
            <span className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Supports meeting totals + optional 14-pool columns (WIN, PLA, QIN, QPL, QTT_F4, etc.)
            </span>
            <input
              type="file"
              accept=".csv,.json"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {previewCount !== null && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Parsed <strong>{previewCount}</strong> custom racemeeting{' '}
                {previewCount === 1 ? 'record' : 'records'} ready to load into the dashboard.
              </span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={downloadImportTemplateCsv}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#004B3E] hover:underline dark:text-emerald-400"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV Template
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pendingRecords.length === 0}
                onClick={confirmImport}
                className="rounded-lg bg-[#004B3E] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#003b31] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-emerald-500 dark:text-slate-950"
              >
                Load Into Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

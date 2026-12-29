import { useState } from 'react';
import { toCsv } from '../domain/analytics';
import { useApp } from '../state/store';
import { Overlay, OverlayHead } from './ui';
import type { TableData } from './charts';

/** Shows the file before it leaves the app. Copy works where a host blocks downloads. */
export function ExportDialog({ table, onClose }: { table: TableData; onClose: () => void }) {
  const { allowed, dispatch, say } = useApp(); const [copied, setCopied] = useState(false);
  const csv = toCsv([table.head, ...table.rows]);
  const log = (how: string) => dispatch({ type: 'audit/log', action: 'Exported data', detail: `${table.file}, ${table.rows.length} rows, ${how}` });
  const download = () => { const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = table.file; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); log('download'); };
  const copy = async () => { try { await navigator.clipboard.writeText(csv); setCopied(true); log('copied'); } catch { say('Copying is blocked here. Select the text and copy it by hand.', true); } };
  return <Overlay onClose={onClose} label="Export CSV" wide><OverlayHead title={table.file} onClose={onClose} />
    {allowed('export') ? <div className="stack lg"><textarea readOnly rows={10} aria-label="CSV content" value={csv} style={{ fontSize: 12.5, whiteSpace: 'pre' }} /><div className="row between wrap"><span className="muted small">{table.rows.length} rows, synthetic data</span><div className="row"><button type="button" className="btn" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button><button type="button" className="btn primary" onClick={download}>Download CSV</button></div></div></div>
      : <p className="muted">Your current role cannot export data. Switch role in Governance to try it.</p>}
  </Overlay>;
}

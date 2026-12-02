import { useState } from 'react';
import axios from 'axios';
import { Flag } from 'lucide-react';

export default function FlagIncident({ log, onReported }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('SUSPICIOUS_ACTIVITY');
  const [severity, setSeverity] = useState('MEDIUM');
  const [observations, setObservations] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reported, setReported] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await axios.post('/incidents', {
        auditLogId: log._id,
        category,
        severity,
        observations
      });
      setReported(true);
      setOpen(false);
      onReported?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to report incident');
    } finally {
      setBusy(false);
    }
  }

  if (reported) return <span className="cg-flagged">Flagged</span>;

  return <>
    <button className="cg-flag-button" onClick={() => setOpen(true)}>
      <Flag size={14} /> Flag
    </button>

    {open && (
      <div className="cg-incident-overlay">
        <section className="cg-incident-modal" role="dialog"
          aria-modal="true" aria-label="Report compliance incident">
          <div className="cg-incident-eyebrow">COMPLIANCE / INCIDENT REPORT</div>
          <h2>Flag for Review</h2>
          <p>{log.action} · {log.performedByEmail}</p>

          <label>Incident category</label>
          <select value={category} onChange={e => setCategory(e.target.value)}>
            {[
              'SUSPICIOUS_ACTIVITY',
              'UNAUTHORIZED_ACCESS',
              'INTEGRITY_VIOLATION',
              'CUSTODY_VIOLATION',
              'POLICY_VIOLATION',
              'OTHER'
            ].map(c => <option key={c} value={c}>
              {c.replaceAll('_', ' ')}
            </option>)}
          </select>

          <label>Severity</label>
          <select value={severity} onChange={e => setSeverity(e.target.value)}>
            {['LOW','MEDIUM','HIGH','CRITICAL'].map(s =>
              <option key={s}>{s}</option>
            )}
          </select>

          <label>Auditor observations</label>
          <textarea value={observations} maxLength={4000}
            onChange={e => setObservations(e.target.value)}
            placeholder="Describe the issue and why it requires investigation..." />

          {error && <p className="cg-incident-error">{error}</p>}

          <div className="cg-incident-actions">
            <button disabled={busy} onClick={() => setOpen(false)}>Cancel</button>
            <button className="cg-incident-primary"
              disabled={busy || observations.trim().length < 10}
              onClick={submit}>
              {busy ? 'Submitting...' : 'Submit Incident'}
            </button>
          </div>
        </section>
      </div>
    )}
  </>;
}

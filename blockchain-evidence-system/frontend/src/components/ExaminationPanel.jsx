import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function ExaminationPanel({ evidenceId }) {
  const { user } = useAuth();
  const canExamine = ['ADMIN', 'FORENSIC'].includes(user?.role);

  const [records, setRecords] = useState([]);
  const [custody, setCustody] = useState([]);
  const [findings, setFindings] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const res = await axios.get(`/examination/${evidenceId}`);
      setRecords(res.data.examinations || []);
      setCustody(res.data.custody || []);
    } catch {
      setMessage('Unable to load examination history.');
    }
  }

  useEffect(() => {
    if (evidenceId) load();
  }, [evidenceId]);

  async function save() {
    setBusy(true);
    setMessage('');

    try {
      await axios.post(`/examination/${evidenceId}`, { findings });
      setFindings('');
      setMessage('Examination recorded successfully.');
      await load();
    } catch (err) {
      setMessage(err.response?.data?.error ||
        err.response?.data?.message || 'Unable to save findings.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="glass-card cg-case-workflow">
      <h2>Forensic Examination</h2>

      {canExamine && (
        <>
          <textarea
            className="cg-examination-input"
            value={findings}
            onChange={e => setFindings(e.target.value)}
            placeholder="Record forensic observations and examination findings..."
            maxLength={4000}
            rows={5}
          />
          <button className="btn-primary"
            disabled={busy || findings.trim().length < 10}
            onClick={save}>
            {busy ? 'Recording...' : 'Record Examination Findings'}
          </button>
        </>
      )}

      {message && <p role="status">{message}</p>}

      {records.length === 0 && <p>No examination findings recorded.</p>}

      {records.map(r => (
        <article key={r._id} className="cg-examination-record">
          <strong>{r.examiner?.name || 'Examiner'}</strong>
          <small>{new Date(r.createdAt).toLocaleString()}</small>
          <p>Integrity status: {r.integrityStatus}</p>
          <p style={{whiteSpace:'pre-wrap'}}>{r.findings}</p>
        </article>
      ))}

      <h2>Chain of Custody</h2>

      {custody.length === 0 && <p>No custody events recorded.</p>}

      {custody.map((event, i) => (
        <article key={event._id || i} className="cg-examination-record">
          <strong>{event.action}</strong>
          <small>
            {event.timestamp
              ? new Date(event.timestamp).toLocaleString()
              : 'Timestamp unavailable'}
          </small>
          <p>{event.performedBy?.name || 'Recorded personnel'}</p>
          <p>{event.notes}</p>
        </article>
      ))}
    </section>
  );
}

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function CaseWorkflow({ caseId }) {
  const { user } = useAuth();
  const admin = user?.role === 'ADMIN';
  const police = user?.role === 'POLICE';

  const [people, setPeople] = useState([]);
  const [officer, setOfficer] = useState('');
  const [analyst, setAnalyst] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!admin) return;

    axios.get('/workflow/personnel')
      .then(r => setPeople(r.data.users || []))
      .catch(() => {
        setFailed(true);
        setMessage('Unable to load personnel');
      });
  }, [admin]);

  if (!admin && !police) return null;

  async function update(payload) {
    setBusy(true);
    setMessage('');
    setFailed(false);

    try {
      await axios.patch(`/workflow/cases/${caseId}`, payload);
      window.location.reload();
    } catch (err) {
      setFailed(true);
      setMessage(
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Operation failed'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="glass-card cg-case-workflow">
      <h2>Investigation Controls</h2>

      {admin && (
        <div className="cg-workflow-grid">
          <div>
            <label>Assign Police Officer</label>
            <select value={officer}
              onChange={e => setOfficer(e.target.value)}>
              <option value="">Select officer</option>
              {people.filter(p => p.role === 'POLICE').map(p =>
                <option key={p._id} value={p._id}>{p.name}</option>
              )}
            </select>
            <button className="btn-secondary"
              disabled={!officer || busy}
              onClick={() => update({ assignedOfficer: officer })}>
              Assign Officer
            </button>
          </div>

          <div>
            <label>Assign Forensic Analyst</label>
            <select value={analyst}
              onChange={e => setAnalyst(e.target.value)}>
              <option value="">Select analyst</option>
              {people.filter(p => p.role === 'FORENSIC').map(p =>
                <option key={p._id} value={p._id}>{p.name}</option>
              )}
            </select>
            <button className="btn-secondary"
              disabled={!analyst || busy}
              onClick={() => update({ assignedForensic: analyst })}>
              Assign Analyst
            </button>
          </div>
        </div>
      )}

      <div className="cg-workflow-grid">
        <div>
          <label>Investigation Status</label>
          <select value={status}
            onChange={e => setStatus(e.target.value)}>
            <option value="">Select status</option>
            <option value="OPEN">Open</option>
            <option value="UNDER_INVESTIGATION">Under Investigation</option>
            {admin && <option value="CLOSED">Closed</option>}
            {admin && <option value="ARCHIVED">Archived</option>}
          </select>
          <button className="btn-secondary"
            disabled={!status || busy}
            onClick={() => update({ status })}>
            Update Status
          </button>
        </div>

        <div>
          <label>Forensic Examination</label>
          <p>Submit collected evidence to the assigned analyst.</p>
          <button className="btn-primary"
            disabled={busy}
            onClick={() => update({ submit: true })}>
            Submit for Examination
          </button>
        </div>
      </div>

      {message && (
        <p role="status" style={{
          color: failed ? '#D58A80' : '#79AC8B'
        }}>{message}</p>
      )}
    </section>
  );
}

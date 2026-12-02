import { useEffect, useState } from 'react';
import axios from 'axios';
import { Flag, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function IncidentRegister() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [notes, setNotes] = useState({});
  const [filter, setFilter] = useState('ALL');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await axios.get('/incidents');
      setIncidents(data.incidents || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load incidents');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function update(id, status) {
    setBusy(id);
    setError('');
    try {
      await axios.patch(`/incidents/${id}`, {
        status,
        notes: notes[id] || ''
      });
      setNotes(prev => ({ ...prev, [id]: '' }));
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to update incident');
    } finally {
      setBusy(null);
    }
  }

  const visible = incidents.filter(i =>
    filter === 'ALL' || i.status === filter
  );

  return <section className="cg-incident-register">
    <div className="cg-incident-heading">
      <div>
        <div className="cg-incident-eyebrow">SECURITY OVERSIGHT</div>
        <h2><Flag size={20} /> Compliance Incidents</h2>
        <p>Reported concerns, investigations and resolutions.</p>
      </div>
      <button onClick={load} disabled={loading}>
        <RefreshCw size={15} /> Refresh
      </button>
    </div>

    <div className="cg-incident-metrics">
      {['OPEN','INVESTIGATING','RESOLVED'].map(status =>
        <button key={status} onClick={() => setFilter(status)}>
          <strong>{incidents.filter(i => i.status === status).length}</strong>
          <span>{status}</span>
        </button>
      )}
    </div>

    <select value={filter} onChange={e => setFilter(e.target.value)}>
      {['ALL','OPEN','INVESTIGATING','RESOLVED'].map(s =>
        <option key={s}>{s}</option>
      )}
    </select>

    {error && <p className="cg-incident-error">{error}</p>}
    {loading && <p>Loading incidents...</p>}
    {!loading && !error && !visible.length && <p>No matching incidents.</p>}

    {visible.map(i => <article key={i._id} className="cg-incident-record">
      <div className="cg-incident-heading">
        <h3>{i.category.replaceAll('_', ' ')}</h3>
        <span className={'cg-severity cg-severity-' + i.severity.toLowerCase()}>
          {i.severity}
        </span>
      </div>

      <div className="cg-incident-eyebrow">{i.status}</div>
      <p>{i.observations}</p>

      <dl>
        <dt>Reported by</dt>
        <dd>{i.reportedBy?.name || 'Auditor'}</dd>
        <dt>Audit action</dt>
        <dd>{i.auditLog?.action || 'Unavailable'}</dd>
        <dt>Case</dt>
        <dd>{i.caseId?.title || 'System-level incident'}</dd>
        <dt>Reported at</dt>
        <dd>{new Date(i.createdAt).toLocaleString()}</dd>
      </dl>

      <details>
        <summary>Investigation history</summary>
        {(i.history || []).map((h, index) =>
          <div className="cg-incident-history" key={index}>
            <strong>{h.status}</strong>
            <p>{h.notes}</p>
            <small>{h.performedBy?.name} · {new Date(h.timestamp).toLocaleString()}</small>
          </div>
        )}
      </details>

      {user?.role === 'ADMIN' && i.status !== 'RESOLVED' && <>
        <textarea
          placeholder="Record investigation or resolution notes..."
          maxLength={4000}
          value={notes[i._id] || ''}
          onChange={e => setNotes(prev => ({
            ...prev, [i._id]: e.target.value
          }))}
        />
        <button className="cg-incident-primary"
          disabled={busy === i._id || (notes[i._id] || '').trim().length < 10}
          onClick={() => update(i._id,
            i.status === 'OPEN' ? 'INVESTIGATING' : 'RESOLVED')}>
          {i.status === 'OPEN' ? 'Begin Investigation' : 'Resolve Incident'}
        </button>
      </>}
    </article>)}
  </section>;
}

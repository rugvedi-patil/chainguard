import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { AlertTriangle, ShieldCheck, RefreshCw } from 'lucide-react';

export default function IntegrityExceptions() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  async function load() {
    setLoading(true);
    setError(false);

    try {
      const res = await axios.get('/exceptions');
      setRecords(res.data.evidence || []);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <section className="glass-card cg-case-workflow">
      <div className="cg-role-section-heading">
        <h2>Integrity Exceptions</h2>
        <button className="btn-secondary"
          disabled={loading} onClick={load}>
          <RefreshCw size={14}/> Refresh
        </button>
      </div>

      {loading ? <p>Reviewing evidence records...</p> :
       error ? <p>Unable to retrieve security alerts.</p> :
       records.length === 0 ? (
        <div className="cg-role-note">
          <ShieldCheck size={22}/>
          No recorded integrity exceptions.
        </div>
      ) : records.map(record => (
        <article className="cg-examination-record" key={record._id}>
          <div style={{
            display:'flex', gap:10,
            alignItems:'center', color:'#D58A80'
          }}>
            <AlertTriangle size={18}/>
            {record.verificationStatus}
          </div>
          <strong>{record.originalName || record.evidenceId}</strong>
          <p>{record.caseId?.title}</p>
          <small>
            {new Date(record.updatedAt).toLocaleString()}
          </small>
          {record.caseId?._id && (
            <Link className="btn-secondary"
              to={`/cases/${record.caseId._id}`}>
              Inspect Investigation
            </Link>
          )}
        </article>
      ))}
    </section>
  );
}

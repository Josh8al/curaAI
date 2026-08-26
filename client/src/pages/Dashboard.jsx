import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UploadCloud, Activity } from 'lucide-react';
import api from '../api/api';
import DocumentCard from '../components/DocumentCard';
import DocumentDetailModal from '../components/DocumentDetailModal';

const TYPE_LABELS = {
  lab_report: 'Lab Reports',
  prescription: 'Prescriptions',
  doctor_note: "Doctor's Notes",
  other: 'Other',
};

const CATEGORY_LABELS = {
  illness: 'Illness',
  injury: 'Injury',
  surgery: 'Surgery',
  chronic_condition: 'Chronic Condition',
  other: 'Other',
};

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [profileName, setProfileName] = useState('');
  const [ongoingJourneys, setOngoingJourneys] = useState([]);
  const [error, setError] = useState('');
  const [selectedDoc, setSelectedDoc] = useState(null);

  const fetchSummary = () => {
    api
      .get('/documents/summary')
      .then((res) => setSummary(res.data))
      .catch(() => setError('Could not load dashboard data'));
  };

  useEffect(() => {
    fetchSummary();
    api.get('/profile').then((res) => setProfileName(res.data.name)).catch(() => {});
    api
      .get('/health-journeys')
      .then((res) => setOngoingJourneys(res.data.filter((j) => j.status === 'ongoing').slice(0, 4)))
      .catch(() => {});
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await api.delete(`/documents/${id}`);
      fetchSummary();
    } catch {
      setError('Could not delete document');
    }
  };

  const handleReprocessOcr = async (id) => {
    try {
      await api.post(`/documents/${id}/reprocess-ocr`);
      setSelectedDoc((prev) => (prev && prev._id === id ? { ...prev, ocrStatus: 'processing' } : prev));
    } catch {
      setError('Could not restart OCR');
    }
  };

  return (
    <div className="dashboard">
      <h1>
        {getGreeting()}
        {profileName ? `, ${profileName.split(' ')[0]}` : ''}!
      </h1>

      <Link to="/upload" className="upload-cta">
        <UploadCloud size={22} />
        <div>
          <strong>Upload your latest medical data</strong>
          <span>Lab reports, doctor's notes, or prescriptions</span>
        </div>
      </Link>

      {error && <p className="error-text">{error}</p>}

      {!summary && !error && <p>Loading...</p>}

      {summary && (
        <>
          <div className="stat-row">
            <div className="stat-card">
              <span className="stat-number">{summary.total}</span>
              <span className="stat-label">Total Documents</span>
            </div>
            {summary.byType.map((t) => (
              <div className="stat-card" key={t._id}>
                <span className="stat-number">{t.count}</span>
                <span className="stat-label">{TYPE_LABELS[t._id] || 'Other'}</span>
              </div>
            ))}
          </div>

          <div className="dashboard-section-header">
            <h2><Activity size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />Health Journey</h2>
            <Link to="/health-journey" className="link-button">View all</Link>
          </div>
          {ongoingJourneys.length === 0 ? (
            <p className="modal-empty-text">No ongoing health journey entries yet.</p>
          ) : (
            <div className="journey-list">
              {ongoingJourneys.map((j) => (
                <div className="journey-card" key={j._id}>
                  <div className="journey-card-header">
                    <span className="doc-badge">{CATEGORY_LABELS[j.category]}</span>
                    <span className="doc-date">
                      Since {new Date(j.startDate).toLocaleDateString()}
                    </span>
                  </div>
                  <h3>{j.title}</h3>
                </div>
              ))}
            </div>
          )}

          <h2>Recently added</h2>
          {summary.recent.length === 0 ? (
            <p>No documents uploaded yet.</p>
          ) : (
            <div className="doc-grid">
              {summary.recent.map((doc) => (
                <DocumentCard key={doc._id} doc={doc} onClick={setSelectedDoc} />
              ))}
            </div>
          )}
        </>
      )}

      <DocumentDetailModal
        doc={selectedDoc}
        onClose={() => setSelectedDoc(null)}
        onDelete={handleDelete}
        onReprocessOcr={handleReprocessOcr}
      />
    </div>
  );
}

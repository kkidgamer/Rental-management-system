import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';

export default function MyInquiriesPage() {
  const { isAuthenticated } = useAuth();
  const [inquiries, setInquiries] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, statusFilter, pagination.page]);

  async function load() {
    setLoading(true);
    try {
      const { data, pagination: pag } = await api.myInquiries({ status: statusFilter, page: pagination.page, limit: 20 });
      setInquiries(data);
      setPagination(pag);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  if (!isAuthenticated) return <div style={{ padding: 20 }}>Please <a href="/login">sign in</a> to view your inquiries.</div>;

  return (
    <div style={{ padding: 20, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ marginBottom: 20 }}>
        <h1>My Inquiries</h1>
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          {['all', 'pending', 'responded', 'resolved'].map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              style={{
                padding: '6px 12px',
                border: '1px solid #ddd',
                borderRadius: 4,
                background: statusFilter === s ? '#1976d2' : 'white',
                color: statusFilter === s ? 'white' : 'black',
                cursor: 'pointer'
              }}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div>Loading...</div>
      ) : inquiries.length === 0 ? (
        <p style={{ color: '#888' }}>No inquiries yet. Start by browsing properties and contacting advertisers.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {inquiries.map((inq) => (
            <div key={inq.id} style={{ border: '1px solid #ddd', borderRadius: 8, padding: 15 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <h3 style={{ margin: 0 }}>{inq.propertyTitle}</h3>
                <span style={{
                  padding: '2px 8px',
                  borderRadius: 12,
                  fontSize: '0.85em',
                  background: inq.status === 'pending' ? '#fff3e0' : inq.status === 'responded' ? '#e3f2fd' : '#e8f5e9',
                  color: inq.status === 'pending' ? '#e65100' : inq.status === 'responded' ? '#1565c0' : '#2e7d32'
                }}>
                  {inq.status}
                </span>
              </div>
              <p style={{ margin: '4px 0', color: '#666' }}>{inq.unit_type} • KES {inq.rent?.toLocaleString()}/month</p>
              <p style={{ margin: '4px 0', fontStyle: 'italic', color: '#555' }}>"{inq.message.slice(0, 150)}{inq.message.length > 150 ? '...' : ''}"</p>
              <p style={{ margin: '4px 0', fontSize: '0.85em', color: '#888' }}>
                Type: {inq.inquiryType} • {new Date(inq.created_at).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
          <button onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })} disabled={pagination.page === 1} className="btn btn-outline">← Previous</button>
          <span style={{ display: 'flex', alignItems: 'center', padding: '0 16px', color: '#6b7280' }}>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <button onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })} disabled={pagination.page >= pagination.totalPages} className="btn btn-outline">Next →</button>
        </div>
      )}
    </div>
  );
}
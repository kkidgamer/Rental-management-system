import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';

export default function SavedPropertiesPage() {
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.savedProperties({});
      setSaved(data);
    } catch (err) {
      setError(err.data?.error?.message || 'Failed to load saved properties');
    } finally {
      setLoading(false);
    }
  }

  async function removeSaved(propertyId) {
    try {
      await api.removeSavedProperty(propertyId);
      setSaved((prev) => prev.filter((p) => p.id !== propertyId));
    } catch (err) {
      console.error(err);
    }
  }

  if (loading) return <div style={{ padding: 20 }}>Loading saved properties...</div>;

  return (
    <div style={{ padding: 20, maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0 }}>Saved Properties</h1>
        <p style={{ color: '#6b7280', margin: '4px 0 0' }}>Your bookmarked listings</p>
      </div>
      {error && <div style={{ padding: 12, background: '#fdecea', borderRadius: 8, color: '#991b1b', marginBottom: 16 }}>{error}</div>}
      {saved.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', border: '1px solid #ddd', borderRadius: 12, background: '#fff' }}>
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>🔖</div>
          <h3 style={{ margin: '0 0 8px' }}>No saved properties yet</h3>
          <p style={{ color: '#6b7280', marginBottom: 20 }}>Browse properties and bookmark ones you want to check out.</p>
          <Link to="/browse" className="btn btn-primary">Browse Properties</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {saved.map((p) => (
            <div key={p.id} style={{ border: '1px solid #ddd', borderRadius: 12, padding: 16, background: '#fff', display: 'flex', flexDirection: 'column' }}>
              <div style={{ height: 120, background: 'linear-gradient(135deg, #dbeafe, #93c5fd)', borderRadius: 8, marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
                🏠
              </div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem' }}>{p.title}</h3>
              <p style={{ margin: '0 0 6px', color: '#6b7280', fontSize: '0.875rem' }}>
                📍 {p.county}, {p.town} {p.estate && `, ${p.estate}`}
              </p>
              <p style={{ margin: '0 0 12px', fontWeight: 600, color: '#1e3a8a' }}>
                {p.min_rent ? `KES ${p.min_rent.toLocaleString()}/month` : 'Price on request'}
              </p>
              <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                <Link to={`/properties/${p.id}`} className="btn btn-primary" style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}>
                  View
                </Link>
                <button onClick={() => removeSaved(p.id)} className="btn btn-danger">Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';

export default function HousingRequestsPage() {
  const { user, isAuthenticated } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    locationId: '', maxRent: '', depositPreference: 'flexible',
    propertyType: '', requiredAmenities: [], preferredAmenities: [],
    moveInDate: '', notes: ''
  });
  const [locations, setLocations] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      loadRequests();
      loadLocations();
    }
  }, [isAuthenticated]);

  async function loadRequests() {
    setLoading(true);
    try {
      const { data } = await api.housingRequests({});
      setRequests(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function loadLocations() {
    try {
      const { data } = await api.searchProperties({ county: '', town: '', availableOnly: false, limit: 100 });
      const unique = data.reduce((acc, p) => {
        const key = `${p.county}|${p.town}|${p.estate}`;
        if (!acc[key]) {
          acc[key] = { id: p.id, county: p.county, town: p.town, estate: p.estate };
        }
        return acc;
      }, {});
      setLocations(Object.values(unique));
    } catch (e) {
      console.error(e);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess(false);
    try {
      await api.createHousingRequest({
        locationId: form.locationId,
        maxRent: parseInt(form.maxRent, 10),
        depositPreference: form.depositPreference,
        propertyType: form.propertyType || undefined,
        moveInDate: form.moveInDate || undefined,
        notes: form.notes || undefined,
      });
      setSuccess(true);
      setForm({ locationId: '', maxRent: '', depositPreference: 'flexible', propertyType: '', requiredAmenities: [], preferredAmenities: [], moveInDate: '', notes: '' });
      loadRequests();
    } catch (err) {
      setError(err.data?.error?.message || 'Failed to create request');
    } finally {
      setSubmitting(false);
    }
  }

  if (!isAuthenticated) return <div style={{ padding: 20 }}>Please <a href="/login">sign in</a> to view housing requests.</div>;

  return (
    <div style={{ padding: 20, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1>My Housing Requests</h1>
        <button onClick={() => setShowForm(!showForm)} style={{ padding: '8px 16px' }}>
          {showForm ? 'Cancel' : 'Publish New Request'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} style={{ marginBottom: 30, padding: 20, border: '1px solid #ddd', borderRadius: 8, background: '#fafafa' }}>
          <h3>Publish Housing Request</h3>
          {error && <div style={{ padding: 10, background: '#fdecea', borderRadius: 4, marginBottom: 15, color: '#c62828' }}>{error}</div>}
          {success && <div style={{ padding: 10, background: '#e8f5e9', borderRadius: 4, marginBottom: 15 }}>Request published! Advertisers can now see it.</div>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div>
              <label>Location *</label>
              <select value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value })} required style={{ width: '100%', padding: 8 }}>
                <option value="">Select location</option>
                {locations.map(l => (
                  <option key={l.id} value={l.id}>{l.county}, {l.town} {l.estate && `, ${l.estate}`}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Max Rent (KES) *</label>
              <input type="number" required value={form.maxRent} onChange={(e) => setForm({ ...form, maxRent: e.target.value })} style={{ width: '100%', padding: 8 }} />
            </div>
            <div>
              <label>Deposit Preference *</label>
              <select value={form.depositPreference} onChange={(e) => setForm({ ...form, depositPreference: e.target.value })} required style={{ width: '100%', padding: 8 }}>
                <option value="flexible">Flexible</option>
                <option value="one_month">1 Month</option>
                <option value="two_months">2 Months</option>
                <option value="three_months">3 Months</option>
              </select>
            </div>
            <div>
              <label>Property Type</label>
              <select value={form.propertyType} onChange={(e) => setForm({ ...form, propertyType: e.target.value })} style={{ width: '100%', padding: 8 }}>
                <option value="">Any</option>
                <option value="single_room">Single Room</option>
                <option value="bedsitter">Bedsitter</option>
                <option value="studio">Studio</option>
                <option value="one_bedroom">1 Bedroom</option>
                <option value="two_bedroom">2 Bedroom</option>
                <option value="three_bedroom">3 Bedroom</option>
              </select>
            </div>
            <div>
              <label>Move-in Date</label>
              <input type="date" value={form.moveInDate} onChange={(e) => setForm({ ...form, moveInDate: e.target.value })} style={{ width: '100%', padding: 8 }} />
            </div>
          </div>
          <div style={{ marginTop: 15 }}>
            <label>Notes</label>
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} style={{ width: '100%', padding: 8 }} />
          </div>
          <div style={{ marginTop: 15 }}>
            <button type="submit" disabled={submitting} style={{ padding: '10px 20px', background: '#1976d2', color: 'white', border: 'none', borderRadius: 4 }}>
              {submitting ? 'Publishing...' : 'Publish Request'}
            </button>
          </div>
        </form>
      )}

      <h3>Your Active Requests</h3>
      {loading ? (
        <div>Loading...</div>
      ) : requests.length === 0 ? (
        <p style={{ color: '#888' }}>No housing requests yet. Publish one above to let advertisers find you.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {requests.map((r) => (
            <div key={r.id} style={{ border: '1px solid #ddd', borderRadius: 8, padding: 15 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <strong>{r.county}, {r.town} {r.estate && `, ${r.estate}`}</strong>
                </div>
                <span style={{ padding: '2px 8px', background: r.status === 'active' ? '#e8f5e9' : '#fdecea', borderRadius: 12, fontSize: '0.85em' }}>
                  {r.status}
                </span>
              </div>
              <p style={{ margin: '8px 0' }}>Max Rent: KES {r.maxRent?.toLocaleString()}/month | Deposit: {r.depositPreference?.replace('_', ' ')}</p>
              {r.propertyType && <p style={{ margin: '4px 0' }}>Type: {r.propertyType.replace('_', ' ')}</p>}
              {r.moveInDate && <p style={{ margin: '4px 0' }}>Move-in: {r.moveInDate}</p>}
              {r.notes && <p style={{ margin: '4px 0', color: '#666' }}>{r.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
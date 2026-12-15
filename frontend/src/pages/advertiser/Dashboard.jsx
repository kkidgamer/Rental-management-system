import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';

export default function AdvertiserDashboard() {
  const { user } = useAuth();
  const [props, setProps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('properties');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: '', description: '', locationId: '', propertyType: 'apartment_block',
    amenities: [], units: []
  });
  const [locations, setLocations] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadProps();
    loadLocations();
    loadAmenities();
  }, []);

  async function loadProps() {
    try {
      const { data } = await api.searchProperties({ page: 1, limit: 50, availableOnly: false });
      setProps(data.filter(p => p.advertiser_id === user?.id));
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
        if (!acc[key]) acc[key] = { id: p.id, county: p.county, town: p.town, estate: p.estate };
        return acc;
      }, {});
      setLocations(Object.values(unique));
    } catch (e) { console.error(e); }
  }

  async function loadAmenities() {
    try {
      const { data } = await api.getAmenities();
      setAmenities(data);
    } catch (e) { console.error(e); }
  }

  function resetForm() {
    setForm({ title: '', description: '', locationId: '', propertyType: 'apartment_block', amenities: [], units: [] });
    setEditing(null);
    setCreating(false);
    setError('');
    setSuccess('');
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      const { data: prop } = await api.createProperty({
        title: form.title, description: form.description,
        locationId: form.locationId, propertyType: form.propertyType,
        amenities: form.amenities,
      });
      if (form.units.length) {
        for (const u of form.units) {
          await api.createUnit(prop.id, u);
        }
      }
      setSuccess('Property created!');
      resetForm();
      loadProps();
    } catch (err) {
      setError(err.data?.error?.message || 'Create failed');
    }
  }

  async function handleUpdate(e) {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      await api.updateProperty(editing.id, {
        title: form.title, description: form.description,
        locationId: form.locationId, propertyType: form.propertyType,
        amenities: form.amenities,
      });
      setSuccess('Property updated!');
      resetForm();
      loadProps();
    } catch (err) {
      setError(err.data?.error?.message || 'Update failed');
    }
  }

  function editProperty(p) {
    setEditing(p);
    setCreating(true);
    setForm({ title: p.title, description: p.description, locationId: p.location_id, propertyType: p.property_type, amenities: [], units: [] });
  }

  async function deleteProperty(id) {
    if (!confirm('Archive this property?')) return;
    try {
      await api.archiveProperty(id);
      setSuccess('Property archived');
      loadProps();
    } catch (err) {
      setError(err.data?.error?.message || 'Failed');
    }
  }

  function addUnit() {
    setForm({ ...form, units: [...form.units, { unitType: 'one_bedroom', rent: 20000, deposit: 40000, bedrooms: 1, bathrooms: 1, furnished: false, waterAvailability: 'constant', electricity: 'grid', security: 'gate_guard' }] });
  }

  function updateUnit(idx, field, value) {
    const units = [...form.units];
    units[idx] = { ...units[idx], [field]: value };
    setForm({ ...form, units });
  }

  function removeUnit(idx) {
    setForm({ ...form, units: form.units.filter((_, i) => i !== idx) });
  }

  const propertyTypes = ['apartment_block', 'standalone_house', 'gated_community', 'commercial'];
  const unitTypes = ['single_room', 'bedsitter', 'studio', 'one_bedroom', 'two_bedroom', 'three_bedroom', 'four_plus_bedroom', 'shared', 'standalone_house'];

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button onClick={() => setActiveTab('properties')} style={{ padding: '8px 16px', background: activeTab === 'properties' ? '#1976d2' : '#eee', color: activeTab === 'properties' ? 'white' : 'black', border: 'none', borderRadius: 4 }}>Properties</button>
        <button onClick={() => setActiveTab('verification')} style={{ padding: '8px 16px', background: activeTab === 'verification' ? '#1976d2' : '#eee', color: activeTab === 'verification' ? 'white' : 'black', border: 'none', borderRadius: 4 }}>Verification</button>
      </div>

      {activeTab === 'properties' && (
        <>
          <div style={{ marginBottom: 20 }}>
            <button onClick={() => { resetForm(); setCreating(true); }} style={{ padding: '8px 16px', background: '#4caf50', color: 'white', border: 'none', borderRadius: 4 }}>
              Add Property
            </button>
          </div>

          {(creating || editing) && (
            <form onSubmit={editing ? handleUpdate : handleCreate} style={{ marginBottom: 30, padding: 20, border: '1px solid #ddd', borderRadius: 8, background: '#fafafa' }}>
              <h3>{editing ? 'Edit Property' : 'Create Property'}</h3>
              {error && <div style={{ padding: 10, background: '#fdecea', borderRadius: 4, marginBottom: 15, color: '#c62828' }}>{error}</div>}
              {success && <div style={{ padding: 10, background: '#e8f5e9', borderRadius: 4, marginBottom: 15 }}>{success}</div>}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12, marginBottom: 15 }}>
                <div>
                  <label>Title *</label>
                  <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ width: '100%', padding: 8 }} />
                </div>
                <div>
                  <label>Location *</label>
                  <select value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value })} required style={{ width: '100%', padding: 8 }}>
                    <option value="">Select</option>
                    {locations.map(l => <option key={l.id} value={l.id}>{l.county}, {l.town} {l.estate && `, ${l.estate}`}</option>)}
                  </select>
                </div>
                <div>
                  <label>Property Type *</label>
                  <select value={form.propertyType} onChange={(e) => setForm({ ...form, propertyType: e.target.value })} required style={{ width: '100%', padding: 8 }}>
                    {propertyTypes.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label>Amenities</label>
                  <select multiple value={form.amenities} onChange={(e) => setForm({ ...form, amenities: Array.from(e.target.selectedOptions).map(o => o.value) })} style={{ width: '100%', padding: 8, height: 100 }}>
                    {amenities.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ marginBottom: 15 }}>
                <label>Description *</label>
                <textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} style={{ width: '100%', padding: 8 }} />
              </div>

              <h4>Units</h4>
              {form.units.map((u, idx) => (
                <div key={idx} style={{ border: '1px solid #ddd', borderRadius: 4, padding: 12, marginBottom: 10, background: 'white' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <strong>Unit #{idx + 1}</strong>
                    <button type="button" onClick={() => removeUnit(idx)} style={{ padding: '4px 8px', background: '#f44336', color: 'white', border: 'none', borderRadius: 4 }}>Remove</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                    <div>
                      <label>Type</label>
                      <select value={u.unitType} onChange={(e) => updateUnit(idx, 'unitType', e.target.value)} style={{ width: '100%', padding: 6 }}>
                        {unitTypes.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                      </select>
                    </div>
                    <div>
                      <label>Rent (KES)</label>
                      <input type="number" value={u.rent} onChange={(e) => updateUnit(idx, 'rent', parseInt(e.target.value) || 0)} style={{ width: '100%', padding: 6 }} />
                    </div>
                    <div>
                      <label>Deposit (KES)</label>
                      <input type="number" value={u.deposit} onChange={(e) => updateUnit(idx, 'deposit', parseInt(e.target.value) || 0)} style={{ width: '100%', padding: 6 }} />
                    </div>
                    <div>
                      <label>Bedrooms</label>
                      <input type="number" min="0" max="10" value={u.bedrooms} onChange={(e) => updateUnit(idx, 'bedrooms', parseInt(e.target.value) || 0)} style={{ width: '100%', padding: 6 }} />
                    </div>
                    <div>
                      <label>Bathrooms</label>
                      <input type="number" min="0" max="10" value={u.bathrooms} onChange={(e) => updateUnit(idx, 'bathrooms', parseInt(e.target.value) || 0)} style={{ width: '100%', padding: 6 }} />
                    </div>
                    <div>
                      <label>Furnished</label>
                      <select value={u.furnished ? 'true' : 'false'} onChange={(e) => updateUnit(idx, 'furnished', e.target.value === 'true')} style={{ width: '100%', padding: 6 }}>
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </select>
                    </div>
                    <div>
                      <label>Water</label>
                      <select value={u.waterAvailability} onChange={(e) => updateUnit(idx, 'waterAvailability', e.target.value)} style={{ width: '100%', padding: 6 }}>
                        <option value="constant">Constant</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="borehole">Borehole</option>
                        <option value="none">None</option>
                      </select>
                    </div>
                    <div>
                      <label>Electricity</label>
                      <select value={u.electricity} onChange={(e) => updateUnit(idx, 'electricity', e.target.value)} style={{ width: '100%', padding: 6 }}>
                        <option value="grid">Grid</option>
                        <option value="solar">Solar</option>
                        <option value="backup_generator">Backup Generator</option>
                        <option value="none">None</option>
                      </select>
                    </div>
                    <div>
                      <label>Security</label>
                      <select value={u.security} onChange={(e) => updateUnit(idx, 'security', e.target.value)} style={{ width: '100%', padding: 6 }}>
                        <option value="gate_guard">Gate Guard</option>
                        <option value="cctv">CCTV</option>
                        <option value="electric_fence">Electric Fence</option>
                        <option value="none">None</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
              <button type="button" onClick={addUnit} style={{ marginBottom: 15, padding: '8px 16px', background: '#2196f3', color: 'white', border: 'none', borderRadius: 4 }}>
                Add Unit
              </button>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" style={{ padding: '10px 20px', background: editing ? '#ff9800' : '#4caf50', color: 'white', border: 'none', borderRadius: 4 }}>
                  {editing ? 'Update' : 'Create Property'}
                </button>
                <button type="button" onClick={resetForm} style={{ padding: '10px 20px', background: '#9e9e9e', color: 'white', border: 'none', borderRadius: 4 }}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          <h3>Your Properties ({props.length})</h3>
          {props.length === 0 ? (
            <p style={{ color: '#888' }}>No properties yet. Click "Add Property" to get started.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
              {props.map((p) => (
                <div key={p.id} style={{ border: '1px solid #ddd', borderRadius: 8, padding: 15, background: 'white' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <h4 style={{ margin: 0 }}>{p.title}</h4>
                    <span style={{
                      padding: '2px 8px', borderRadius: 12, fontSize: '0.8em',
                      background: p.status === 'published' ? '#e8f5e9' : p.status === 'draft' ? '#fff3e0' : '#fdecea',
                      color: p.status === 'published' ? '#2e7d32' : p.status === 'draft' ? '#e65100' : '#c62828'
                    }}>
                      {p.status}
                    </span>
                  </div>
                  <p style={{ margin: '4px 0', color: '#666', fontSize: '0.9em' }}>{p.description.slice(0, 100)}...</p>
                  <p style={{ margin: '4px 0', fontSize: '0.85em', color: '#888' }}>
                    {p.county}, {p.town} {p.estate && `, ${p.estate}`}
                  </p>
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <button onClick={() => editProperty(p)} style={{ padding: '6px 12px', background: '#2196f3', color: 'white', border: 'none', borderRadius: 4 }}>Edit</button>
                    <button onClick={() => deleteProperty(p.id)} style={{ padding: '6px 12px', background: '#f44336', color: 'white', border: 'none', borderRadius: 4 }}>Archive</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'verification' && (
        <div style={{ padding: 20, border: '1px solid #ddd', borderRadius: 8 }}>
          <h3>Advertiser Verification</h3>
          <p>Verification stages: Phone → Identity → Authorization → Physical Inspection</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 15 }}>
            <button onClick={() => alert('Integrate with backend /api/verification/phone-otp')} style={{ padding: '8px 16px', background: '#2196f3', color: 'white', border: 'none', borderRadius: 4 }}>Request Phone OTP</button>
            <button onClick={() => alert('Integrate with backend /api/verification/identity')} style={{ padding: '8px 16px', background: '#2196f3', color: 'white', border: 'none', borderRadius: 4 }}>Submit Identity Docs</button>
            <button onClick={() => alert('Integrate with backend /api/verification/authorization')} style={{ padding: '8px 16px', background: '#2196f3', color: 'white', border: 'none', borderRadius: 4 }}>Submit Authorization</button>
            <button onClick={() => alert('Integrate with backend /api/verification/request')} style={{ padding: '8px 16px', background: '#2196f3', color: 'white', border: 'none', borderRadius: 4 }}>Request Physical Check</button>
          </div>
        </div>
      )}
    </div>
  );
}
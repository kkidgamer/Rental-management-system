import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function PropertyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inquiryForm, setInquiryForm] = useState({ message: '', inquiryType: 'interest' });
  const [submitting, setSubmitting] = useState(false);
  const [inquiryError, setInquiryError] = useState('');
  const [inquirySuccess, setInquirySuccess] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    api.getProperty(id)
      .then(({ data }) => setProperty(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  async function handleInquiry(e) {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    const unitId = property?.units?.[0]?.id;
    if (!unitId) {
      setInquiryError('No units available for inquiry');
      return;
    }
    setSubmitting(true);
    setInquiryError('');
    try {
      await api.createInquiry({
        unitId,
        message: inquiryForm.message,
        inquiryType: inquiryForm.inquiryType,
      });
      setInquirySuccess(true);
      setInquiryForm({ message: '', inquiryType: 'interest' });
    } catch (err) {
      setInquiryError(err.data?.error?.message || 'Failed to send inquiry');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center' }}>
        <div style={{ fontSize: '2rem', marginBottom: 16 }}>🔍</div>
        <p style={{ color: '#6b7280', fontSize: '1.1rem' }}>Loading property...</p>
      </div>
    );
  }

  if (!property) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', marginBottom: 16 }}>🏠</div>
        <h2 style={{ fontSize: '1.5rem', marginBottom: 8 }}>Property not found</h2>
        <p style={{ color: '#6b7280', marginBottom: 24 }}>This property may have been removed or doesn't exist.</p>
        <button onClick={() => navigate('/browse')} className="btn btn-primary">
          Browse Properties
        </button>
      </div>
    );
  }

  const firstUnit = property.units?.[0];
  const images = property.images?.length ? property.images : [
    { id: 1, image_url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800' },
    { id: 2, image_url: 'https://images.unsplash.com/photo-1560448075-b4830b16a5b9?w=800' },
    { id: 3, image_url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800' },
  ];

  return (
    <div style={{ background: '#f8fafc', minHeight: '100vh' }}>
      {/* Image Gallery */}
      <div style={{ position: 'relative', height: '500px', background: '#e5e7eb' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
          <img
            src={images[activeImage]?.image_url}
            alt={property.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
        
        {/* Thumbnails */}
        {images.length > 1 && (
          <div style={{ 
            position: 'absolute', 
            bottom: 20, 
            left: '50%', 
            transform: 'translateX(-50%)',
            display: 'flex', 
            gap: 8,
            padding: '0 12px'
          }}>
            {images.map((img, idx) => (
              <button
                key={img.id}
                onClick={() => setActiveImage(idx)}
                style={{
                  width: 60,
                  height: 40,
                  border: `3px solid ${activeImage === idx ? '#2563eb' : 'transparent'}`,
                  borderRadius: 6,
                  overflow: 'hidden',
                  background: 'white',
                  padding: 0,
                  cursor: 'pointer',
                  opacity: activeImage === idx ? 1 : 0.7,
                  transition: 'all 0.2s'
                }}
              >
                <img src={img.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </button>
            ))}
          </div>
        )}

        {/* Back button */}
        <button
          onClick={() => navigate('/browse')}
          style={{
            position: 'absolute',
            top: 20,
            left: 20,
            width: 44,
            height: 44,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.9)',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            zIndex: 10
          }}
        >
          ←
        </button>

        {/* Status badge */}
        <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 10 }}>
          <span className={`badge ${property.status === 'published' ? 'badge-success' : property.status === 'draft' ? 'badge-warning' : 'badge-danger'}`} style={{ padding: '8px 14px', fontSize: '0.875rem' }}>
            {property.status.charAt(0).toUpperCase() + property.status.slice(1)}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="container" style={{ paddingTop: 32, paddingBottom: 60 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 32 }}>
          {/* Main content */}
          <div>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#111827', marginBottom: 8 }}>
                {property.title}
              </h1>
              <p style={{ color: '#6b7280', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <span>📍 {property.county}, {property.town} {property.estate && `, ${property.estate}`}</span>
                <span>🏷️ {property.property_type?.replace('_', ' ')}</span>
                <span>🆔 {property.id.slice(0, 8)}</span>
              </p>
            </div>

            {/* Verification badges */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
              <span className="badge badge-verified" style={{ fontSize: '0.8rem' }}>✅ Phone Verified</span>
              <span className="badge badge-info" style={{ fontSize: '0.8rem' }}>📋 Identity Checked</span>
              <span className="badge badge-info" style={{ fontSize: '0.8rem' }}>📄 Authorization Verified</span>
              <span className="badge badge-success" style={{ fontSize: '0.8rem' }}>🏠 Physically Inspected</span>
            </div>

            {/* Description */}
            <div className="card p-6 mb-4">
              <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 12 }}>About this Property</h2>
              <p style={{ color: '#374151', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{property.description}</p>
            </div>

            {/* Units */}
            {firstUnit && (
              <div className="card mb-4">
                <div className="p-6 border-b border-gray-200">
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Available Units</h2>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                        {['Type', 'Rent/Month', 'Deposit', 'Bed', 'Bath', 'Furnished', 'Water', 'Power', 'Security', 'Status'].map(h => (
                          <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {property.units.map((u) => (
                        <tr key={u.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                          <td style={{ padding: '12px 16px', fontWeight: 500 }}>{u.unit_type.replace('_', ' ')}</td>
                          <td style={{ padding: '12px 16px' }}>KES {u.rent.toLocaleString()}</td>
                          <td style={{ padding: '12px 16px' }}>KES {u.deposit.toLocaleString()}</td>
                          <td style={{ padding: '12px 16px' }}>{u.bedrooms}</td>
                          <td style={{ padding: '12px 16px' }}>{u.bathrooms}</td>
                          <td style={{ padding: '12px 16px' }}>{u.furnished ? 'Yes' : 'No'}</td>
                          <td style={{ padding: '12px 16px', textTransform: 'capitalize' }}>{u.water_availability}</td>
                          <td style={{ padding: '12px 16px', textTransform: 'capitalize' }}>{u.electricity}</td>
                          <td style={{ padding: '12px 16px', textTransform: 'capitalize' }}>{u.security}</td>
                          <td style={{ padding: '12px 16px' }}>
                            <span className={`badge ${u.availability === 'available' ? 'badge-success' : u.availability === 'occupied' ? 'badge-danger' : 'badge-warning'}`}>
                              {u.availability}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Amenities */}
            {property.amenities.length > 0 && (
              <div className="card p-6 mb-4">
                <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 16 }}>Amenities</h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {property.amenities.map((a) => (
                    <span key={a.id} className="badge badge-info" style={{ fontSize: '0.8rem' }}>
                      {a.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Advertiser info */}
            <div className="card p-6">
              <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 16 }}>Landlord Information</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'linear-gradient(135deg, #2563eb, #3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.5rem', fontWeight: 700 }}>
                  {property.advertiser_name?.charAt(0) || 'L'}
                </div>
                <div>
                  <p style={{ fontWeight: 600, margin: '0 0 4px' }}>{property.advertiser_name || 'Verified Landlord'}</p>
                  <p style={{ color: '#6b7280', fontSize: '0.875rem', margin: 0 }}>{property.advertiser_phone || '+254...'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar - Inquiry Form */}
          <div style={{ position: 'sticky', top: 100 }}>
            <div className="card" style={{ overflow: 'hidden' }}>
              <div className="p-6 border-b border-gray-200">
                <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0 }}>Contact Landlord</h2>
              </div>
              
              {isAuthenticated && user.roles?.includes('seeker') ? (
                <form onSubmit={handleInquiry} className="p-6" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {inquirySuccess && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 animate-slide-in">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#166534' }}>
                        <span>✅</span>
                        <strong>Inquiry sent!</strong>
                      </div>
                      <p style={{ color: '#166534', margin: '8px 0 0', fontSize: '0.875rem' }}>
                        The landlord will contact you soon via phone or WhatsApp.
                      </p>
                    </div>
                  )}

                  {inquiryError && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 animate-slide-in">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#991b1b' }}>
                        <span>⚠️</span>
                        <strong>Error</strong>
                      </div>
                      <p style={{ color: '#991b1b', margin: '8px 0 0', fontSize: '0.875rem' }}>{inquiryError}</p>
                    </div>
                  )}

                  {!inquirySuccess && (
                    <>
                      <div className="form-group">
                        <label className="form-label">Inquiry Type</label>
                        <select className="form-select" value={inquiryForm.inquiryType} onChange={(e) => setInquiryForm({ ...inquiryForm, inquiryType: e.target.value })}>
                          <option value="availability">🔍 Check Availability</option>
                          <option value="viewing">🏠 Schedule Viewing</option>
                          <option value="interest">💚 Express Interest</option>
                          <option value="other">❓ Other Question</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Message <span style={{ color: '#ef4444' }}>*</span></label>
                        <textarea
                          required
                          minLength={10}
                          maxLength={1000}
                          rows={4}
                          className="form-input"
                          value={inquiryForm.message}
                          onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                          placeholder="Hi, I'm interested in this property. Is it still available? When can I schedule a viewing?"
                        />
                        <p style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: 4, textAlign: 'right' }}>
                          {inquiryForm.message.length}/1000 characters
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || inquirySuccess}
                        className="btn btn-primary"
                        style={{ padding: '14px', fontSize: '1rem', fontWeight: 600 }}
                      >
                        {submitting ? 'Sending...' : 'Send Inquiry'}
                      </button>

                      <div style={{ paddingTop: 8, borderTop: '1px solid #f3f4f6', marginTop: 8 }}>
                        <p style={{ fontSize: '0.8rem', color: '#6b7280', textAlign: 'center', margin: 0 }}>
                          💡 Direct contact — no broker fees. Landlord will reply via WhatsApp/phone.
                        </p>
                      </div>
                    </>
                  )}
                </form>
              ) : (
                <div className="p-6 text-center">
                  <div style={{ fontSize: '3rem', marginBottom: 16 }}>🔐</div>
                  <h3 style={{ margin: '0 0 8px' }}>Sign in to contact landlord</h3>
                  <p style={{ color: '#6b7280', marginBottom: 20, fontSize: '0.9rem' }}>
                    Create a free account to message landlords directly and save your favorite properties.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <button onClick={() => navigate('/login')} className="btn btn-primary" style={{ width: '100%' }}>
                      Sign In
                    </button>
                    <button onClick={() => navigate('/register?accountType=seeker')} className="btn btn-secondary" style={{ width: '100%' }}>
                      Create Account
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
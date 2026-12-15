import { useState, useEffect } from 'react';
import { api } from '../../services/api.js';

export default function AdvertiserVerification() {
  const [status, setStatus] = useState(null);
  const [otpStep, setOtpStep] = useState(false);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [identity, setIdentity] = useState({ documentType: 'national_id', documentNumber: '', documentUrl: '' });
  const [authorization, setAuthorization] = useState({ authorizationType: 'ownership', evidenceUrl: '', propertyId: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStatus();
  }, []);

  async function loadStatus() {
    setLoading(true);
    try {
      // In a real app this would call GET /api/verification/status with the user's profile.
      // For MVP, we show the current flow. Backend keeps records server-side.
      setMessage('');
    } catch (err) {
      setError('Failed to load verification status');
    } finally {
      setLoading(false);
    }
  }

  async function sendOtp(e) {
    e.preventDefault();
    setError(''); setMessage(''); setOtpStep(true);
    try {
      await api.requestOtp(phone);
      setMessage('OTP sent to ' + phone + '. Enter the 6-digit code below.');
    } catch (err) {
      setError(err.data?.error?.message || 'Failed to send OTP');
      setOtpStep(false);
    }
  }

  async function verifyOtp(e) {
    e.preventDefault();
    setError(''); setMessage('');
    try {
      await api.verifyOtp(phone, otp);
      setMessage('Phone verified!');
      setOtpStep(false);
      setOtp('');
      loadStatus();
    } catch (err) {
      setError(err.data?.error?.message || 'Invalid OTP');
    }
  }

  async function submitIdentity(e) {
    e.preventDefault();
    setError(''); setMessage('');
    try {
      await api.submitIdentity(identity);
      setMessage('Identity documents submitted for review.');
      setIdentity({ documentType: 'national_id', documentNumber: '', documentUrl: '' });
    } catch (err) {
      setError(err.data?.error?.message || 'Failed to submit identity');
    }
  }

  async function submitAuthorization(e) {
    e.preventDefault();
    setError(''); setMessage('');
    try {
      await api.submitAuthorization(authorization);
      setMessage('Authorization evidence submitted for review.');
      setAuthorization({ authorizationType: 'ownership', evidenceUrl: '', propertyId: '' });
    } catch (err) {
      setError(err.data?.error?.message || 'Failed to submit authorization');
    }
  }

  if (loading) return <div>Loading...</div>;

  return (
    <div style={{ padding: 20, maxWidth: 800, margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: '0 0 8px' }}>Advertiser Verification</h1>
      <p style={{ color: '#6b7280', margin: '0 0 24px' }}>
        Complete verification in stages: Phone → Identity → Authorization → Physical inspection.
      </p>

      {message && <div style={{ padding: 12, background: '#e8f5e9', borderRadius: 8, color: '#166534', marginBottom: 16 }}>{message}</div>}
      {error && <div style={{ padding: 12, background: '#fdecea', borderRadius: 8, color: '#991b1b', marginBottom: 16 }}>{error}</div>}

      {/* Stage 1: Phone */}
      <div style={{ border: '1px solid #ddd', borderRadius: 12, padding: 20, marginBottom: 20, background: '#fff' }}>
        <h2 style={{ fontSize: '1.2rem', margin: '0 0 12px' }}>Stage 1: Phone Verification</h2>
        {!otpStep ? (
          <form onSubmit={sendOtp} style={{ display: 'flex', gap: 10 }}>
            <input className="form-input" placeholder="+2547XXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} required style={{ flex: 1 }} />
            <button type="submit" className="btn btn-primary">Send OTP</button>
          </form>
        ) : (
          <form onSubmit={verifyOtp} style={{ display: 'flex', gap: 10 }}>
            <input className="form-input" placeholder="6-digit OTP" value={otp} onChange={(e) => setOtp(e.target.value)} required maxLength={6} style={{ flex: 1 }} />
            <button type="submit" className="btn btn-primary">Verify</button>
          </form>
        )}
      </div>

      {/* Stage 2: Identity */}
      <div style={{ border: '1px solid #ddd', borderRadius: 12, padding: 20, marginBottom: 20, background: '#fff' }}>
        <h2 style={{ fontSize: '1.2rem', margin: '0 0 12px' }}>Stage 2: Identity Verification</h2>
        <form onSubmit={submitIdentity} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label">Document Type</label>
              <select className="form-select" value={identity.documentType} onChange={(e) => setIdentity({ ...identity, documentType: e.target.value })}>
                <option value="national_id">National ID</option>
                <option value="passport">Passport</option>
                <option value="alien_id">Alien ID</option>
              </select>
            </div>
            <div>
              <label className="form-label">Document Number</label>
              <input className="form-input" value={identity.documentNumber} onChange={(e) => setIdentity({ ...identity, documentNumber: e.target.value })} required />
            </div>
          </div>
          <div>
            <label className="form-label">Document URL (secure upload)</label>
            <input className="form-input" type="url" value={identity.documentUrl} onChange={(e) => setIdentity({ ...identity, documentUrl: e.target.value })} required />
          </div>
          <button type="submit" className="btn btn-primary">Submit for Review</button>
        </form>
      </div>

      {/* Stage 3: Authorization */}
      <div style={{ border: '1px solid #ddd', borderRadius: 12, padding: 20, marginBottom: 20, background: '#fff' }}>
        <h2 style={{ fontSize: '1.2rem', margin: '0 0 12px' }}>Stage 3: Authorization</h2>
        <form onSubmit={submitAuthorization} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="form-label">Authorization Type</label>
              <select className="form-select" value={authorization.authorizationType} onChange={(e) => setAuthorization({ ...authorization, authorizationType: e.target.value })}>
                <option value="ownership">Ownership (landlord)</option>
                <option value="agency">Agency (agent)</option>
                <option value="management">Management (manager)</option>
              </select>
            </div>
            <div>
              <label className="form-label">Property ID (optional)</label>
              <input className="form-input" value={authorization.propertyId} onChange={(e) => setAuthorization({ ...authorization, propertyId: e.target.value })} placeholder="Leave blank for general" />
            </div>
          </div>
          <div>
            <label className="form-label">Evidence URL</label>
            <input className="form-input" type="url" value={authorization.evidenceUrl} onChange={(e) => setAuthorization({ ...authorization, evidenceUrl: e.target.value })} required />
          </div>
          <button type="submit" className="btn btn-primary">Submit for Review</button>
        </form>
      </div>

      <div style={{ padding: 20, background: '#f9fafb', borderRadius: 12, color: '#6b7280', fontSize: '0.9rem' }}>
        <strong>Note:</strong> Physical inspection requests are made after authorization is complete.
        An administrator and field verifier will schedule and review the inspection.
      </div>
    </div>
  );
}
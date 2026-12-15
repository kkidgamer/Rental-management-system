import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';

export default function RegisterPage() {
  const [form, setForm] = useState({
    name: '', phone: '', email: '', password: '',
    accountType: 'seeker', advertiserCategory: 'landlord',
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { register } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.data?.error?.message || 'Registration failed');
    }
  }

  return (
    <div style={{ padding: 20, maxWidth: 450, margin: '0 auto' }}>
      <h1>Create Account</h1>
      {error && <div style={{ color: 'red', marginBottom: 10 }}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <label>Full Name</label><br />
        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ width: '100%', marginBottom: 10, padding: 6 }} /><br />
        <label>Phone (+254XXXXXXXXX)</label><br />
        <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ width: '100%', marginBottom: 10, padding: 6 }} /><br />
        <label>Email</label><br />
        <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ width: '100%', marginBottom: 10, padding: 6 }} /><br />
        <label>Password (8+ chars)</label><br />
        <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} style={{ width: '100%', marginBottom: 10, padding: 6 }} /><br />
        <label>Account Type</label><br />
        <select value={form.accountType} onChange={(e) => setForm({ ...form, accountType: e.target.value })} style={{ width: '100%', marginBottom: 10, padding: 6 }}>
          <option value="seeker">Seeker (Tenant)</option>
          <option value="lister">Lister (Landlord/Agent)</option>
        </select><br />
        {form.accountType === 'lister' && (
          <>
            <label>Category</label><br />
            <select value={form.advertiserCategory} onChange={(e) => setForm({ ...form, advertiserCategory: e.target.value })} style={{ width: '100%', marginBottom: 10, padding: 6 }}>
              <option value="landlord">Landlord</option>
              <option value="agent">Agent</option>
              <option value="property_manager">Property Manager</option>
            </select><br />
          </>
        )}
        <button type="submit" style={{ padding: '8px 16px' }}>Create Account</button>
      </form>
      <p style={{ marginTop: 15 }}>Have an account? <a href="/login">Sign in</a></p>
    </div>
  );
}

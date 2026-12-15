import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const [form, setForm] = useState({ phone: '', password: '' });
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await login(form);
      navigate('/');
    } catch (err) {
      setError(err.data?.error?.message || 'Login failed');
    }
  }

  return (
    <div style={{ padding: 20, maxWidth: 400, margin: '0 auto' }}>
      <h1>Sign In</h1>
      {error && <div style={{ color: 'red', marginBottom: 10 }}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <label>Phone (+254...)</label><br />
        <input
          required
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          style={{ width: '100%', marginBottom: 10, padding: 6 }}
        /><br />
        <label>Password</label><br />
        <input
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          style={{ width: '100%', marginBottom: 15, padding: 6 }}
        /><br />
        <button type="submit" style={{ padding: '8px 16px' }}>Sign In</button>
      </form>
      <p style={{ marginTop: 15 }}>New here? <a href="/register">Create an account</a></p>
    </div>
  );
}

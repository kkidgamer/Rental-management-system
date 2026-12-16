import { BrowserRouter, Routes, Route, Navigate, Link, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import LoginPage from './pages/public/Login.jsx';
import RegisterPage from './pages/public/Register.jsx';
import LandingPage from './pages/public/LandingPage.jsx';
import PropertyListPage from './pages/public/PropertyList.jsx';
import PropertyDetailPage from './pages/public/PropertyDetail.jsx';
import AdvertiserDashboard from './pages/advertiser/Dashboard.jsx';
import AdvertiserVerification from './pages/advertiser/Verification.jsx';
import HousingRequestsPage from './pages/tenant/HousingRequests.jsx';
import MyInquiriesPage from './pages/tenant/MyInquiries.jsx';
import SavedPropertiesPage from './pages/tenant/SavedProperties.jsx';

function PublicLayout() {
  return (
    <div style={{ minHeight: '100vh' }}>
      <header style={{ padding: '15px 20px', borderBottom: '1px solid #ddd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/" style={{ fontSize: '1.2em', fontWeight: 'bold', textDecoration: 'none', color: '#1976d2' }}>Rental Platform</Link>
        <nav style={{ display: 'flex', gap: 15, alignItems: 'center' }}>
          <Link to="/browse">Browse</Link>
          <Link to="/login">Sign In</Link>
          <Link to="/register">Register</Link>
        </nav>
      </header>
      <main style={{ padding: 20 }}><Outlet /></main>
    </div>
  );
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function TenantLayout() {
  const { user, logout } = useAuth();
  return (
    <div style={{ minHeight: '100vh' }}>
      <header style={{ padding: '15px 20px', borderBottom: '1px solid #ddd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/browse" style={{ fontSize: '1.2em', fontWeight: 'bold', textDecoration: 'none', color: '#1976d2' }}>Rental Platform</Link>
        <nav style={{ display: 'flex', gap: 15, alignItems: 'center', flexWrap: 'wrap' }}>
          <Link to="/browse">Browse</Link>
          <Link to="/saved-properties">Saved</Link>
          <Link to="/housing-requests">Housing Requests</Link>
          <Link to="/my-inquiries">My Inquiries</Link>
          <span style={{ color: '#666' }}>Hi, {user?.name}</span>
          <button onClick={logout} style={{ padding: '6px 12px', background: '#f44336', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer' }}>Logout</button>
        </nav>
      </header>
      <main style={{ padding: 20 }}><Outlet /></main>
    </div>
  );
}

function AdvertiserLayout() {
  const { user, logout } = useAuth();
  return (
    <div style={{ minHeight: '100vh' }}>
      <header style={{ padding: '15px 20px', borderBottom: '1px solid #ddd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/advertiser" style={{ fontSize: '1.2em', fontWeight: 'bold', textDecoration: 'none', color: '#1976d2' }}>Advertiser Dashboard</Link>
        <nav style={{ display: 'flex', gap: 15, alignItems: 'center' }}>
          <Link to="/advertiser">Properties</Link>
          <Link to="/advertiser/verification">Verification</Link>
          <Link to="/browse">Browse Public</Link>
          <span style={{ color: '#666' }}>{user?.name}</span>
          <button onClick={logout} style={{ padding: '6px 12px', background: '#f44336', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer' }}>Logout</button>
        </nav>
      </header>
      <main style={{ padding: 20 }}><Outlet /></main>
    </div>
  );
}

function RequireRole({ allowed, children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  const roles = user.roles || [];
  const has = allowed.some((r) => roles.includes(r));
  if (!has) {
    // Redirect to the dashboard appropriate for the user's role.
    const target = roles.includes('lister') || roles.includes('admin') ? '/advertiser' : '/browse';
    return <Navigate to={target} replace />;
  }
  return children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<LandingPage />} />
          <Route
            element={<PublicLayout />}
          >
            <Route path="/browse" element={<PropertyListPage />} />
            <Route path="/properties/:id" element={<PropertyDetailPage />} />
          </Route>
          {/* Role enforcement: tenant pages require seeker; advertiser pages require lister/admin. */}
          <Route
            element={<RequireRole allowed={['seeker']}><TenantLayout /></RequireRole>}
          >
            <Route path="/saved-properties" element={<SavedPropertiesPage />} />
            <Route path="/housing-requests" element={<HousingRequestsPage />} />
            <Route path="/my-inquiries" element={<MyInquiriesPage />} />
          </Route>
          <Route
            element={<RequireRole allowed={['lister', 'admin']}><AdvertiserLayout /></RequireRole>}
          >
            <Route path="/advertiser" element={<AdvertiserDashboard />} />
            <Route path="/advertiser/verification" element={<AdvertiserVerification />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
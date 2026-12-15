import { Link } from 'react-router-dom';

export default function LandingPage() {
  return (
    <div>
      {/* Hero Section */}
      <section style={{ 
        padding: '80px 20px', 
        background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
        color: 'white'
      }}>
        <div className="container" style={{ maxWidth: 900, textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.15)', padding: '8px 16px', borderRadius: 9999, marginBottom: 24, fontSize: 0.875 }}>
            <span>🇰🇪</span> Trusted student housing in Kenya
          </div>
          <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', fontWeight: 800, lineHeight: 1.2, marginBottom: 16 }}>
            Find your perfect home away from home
          </h1>
          <p style={{ fontSize: '1.25rem', opacity: 0.9, maxWidth: 600, margin: '0 auto 32px', lineHeight: 1.6 }}>
            Verified hostels & apartments near your campus. Direct from landlords, no broker fees.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 48 }}>
            <Link to="/register?accountType=seeker" className="btn btn-primary" style={{ padding: '16px 32px', fontSize: '1.1rem', background: 'white', color: '#2563eb' }}>
              I'm a Student
            </Link>
            <Link to="/register?accountType=lister" className="btn btn-secondary" style={{ padding: '16px 32px', fontSize: '1.1rem', background: 'transparent', borderColor: 'white', color: 'white' }}>
              I'm a Landlord
            </Link>
          </div>
          
          {/* Stats */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 48, flexWrap: 'wrap', marginTop: 32, paddingTop: 32, borderTop: '1px solid rgba(255,255,255,0.2)' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 700 }}>2,000+</div>
              <div style={{ opacity: 0.8, fontSize: 0.875 }}>Students housed</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 700 }}>500+</div>
              <div style={{ opacity: 0.8, fontSize: 0.875 }}>Verified landlords</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 700 }}>15+</div>
              <div style={{ opacity: 0.8, fontSize: 0.875 }}>Universities covered</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 700 }}>98%</div>
              <div style={{ opacity: 0.8, fontSize: 0.875 }}>Satisfaction rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section style={{ padding: '60px 20px', background: 'white' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: 8 }}>Why students trust us</h2>
            <p style={{ color: '#6b7280', fontSize: '1.1rem' }}>Built for peace of mind — yours and your parents'</p>
          </div>
          <div className="grid grid-4" style={{ maxWidth: 1000, margin: '0 auto' }}>
            <div className="card p-6" style={{ textAlign: 'center', border: 'none', background: '#f8fafc' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>✅</div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Verified Listings</h3>
              <p style={{ color: '#6b7280', fontSize: 0.875 }}>Every property undergoes identity, ownership & physical checks</p>
            </div>
            <div className="card p-6" style={{ textAlign: 'center', border: 'none', background: '#f8fafc' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>📸</div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Real Photos</h3>
              <p style={{ color: '#6b7280', fontSize: 0.875 }}>Authentic images — what you see is what you get</p>
            </div>
            <div className="card p-6" style={{ textAlign: 'center', border: 'none', background: '#f8fafc' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>💬</div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Direct Contact</h3>
              <p style={{ color: '#6b7280', fontSize: 0.875 }}>Message landlords directly — no middlemen, no extra fees</p>
            </div>
            <div className="card p-6" style={{ textAlign: 'center', border: 'none', background: '#f8fafc' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🛡️</div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Safe & Secure</h3>
              <p style={{ color: '#6b7280', fontSize: 0.875 }}>Report suspicious listings, verified landlord profiles</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ padding: '60px 20px', background: '#f8fafc' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: 8 }}>How it works</h2>
            <p style={{ color: '#6b7280', fontSize: '1.1rem' }}>From search to move-in in 4 simple steps</p>
          </div>
          <div className="grid grid-4" style={{ maxWidth: 1000, margin: '0 auto' }}>
            {[
              { icon: '🔍', title: 'Search & Filter', desc: 'Browse by campus, budget, room type, amenities' },
              { icon: '❤️', title: 'Save Favorites', desc: 'Bookmark properties and compare side-by-side' },
              { icon: '💬', title: 'Contact Landlord', desc: 'Message directly, schedule viewings, ask questions' },
              { icon: '🎉', title: 'Move In', desc: 'Secure your room and start your semester stress-free' },
            ].map((step, i) => (
              <div key={i} className="card p-6" style={{ textAlign: 'center', border: 'none' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>{step.icon}</div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>{step.title}</h3>
                <p style={{ color: '#6b7280', fontSize: 0.875 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '60px 20px', background: '#1e3a8a' }}>
        <div className="container" style={{ textAlign: 'center', maxWidth: 600 }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 700, color: 'white', marginBottom: 12 }}>
            Ready to find your place?
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '1.1rem', marginBottom: 24 }}>
            Join thousands of students who found verified housing near campus
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/register?accountType=seeker" className="btn btn-primary" style={{ padding: '16px 32px', fontSize: '1.1rem', background: 'white', color: '#2563eb' }}>
              Start Searching as Student
            </Link>
            <Link to="/register?accountType=lister" className="btn" style={{ padding: '16px 32px', fontSize: '1.1rem', background: 'transparent', borderColor: 'white', color: 'white' }}>
              List Your Property
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: '40px 20px', background: '#111827', color: 'white' }}>
        <div className="container" style={{ maxWidth: 1200 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 32, marginBottom: 32 }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 16 }}>Student Housing KE</h3>
              <p style={{ color: '#9ca3af', fontSize: 0.875, lineHeight: 1.6 }}>
                Kenya's trusted platform for verified student accommodation. Connecting students directly with verified landlords.
              </p>
            </div>
            <div style={{ flex: 1, minWidth: 150 }}>
              <h4 style={{ fontWeight: 600, marginBottom: 12 }}>For Students</h4>
              <ul style={{ listStyle: 'none', padding: 0, color: '#9ca3af', fontSize: 0.875, lineHeight: 2 }}>
                <li><Link to="/" style={{ color: '#9ca3af' }}>Browse Properties</Link></li>
                <li><Link to="/register?accountType=seeker" style={{ color: '#9ca3af' }}>Create Account</Link></li>
                <li><Link to="/housing-requests" style={{ color: '#9ca3af' }}>Post Housing Request</Link></li>
              </ul>
            </div>
            <div style={{ flex: 1, minWidth: 150 }}>
              <h4 style={{ fontWeight: 600, marginBottom: 12 }}>For Landlords</h4>
              <ul style={{ listStyle: 'none', padding: 0, color: '#9ca3af', fontSize: 0.875, lineHeight: 2 }}>
                <li><Link to="/register?accountType=lister" style={{ color: '#9ca3af' }}>List Property</Link></li>
                <li><Link to="/advertiser" style={{ color: '#9ca3af' }}>Dashboard</Link></li>
                <li><Link to="/verification" style={{ color: '#9ca3af' }}>Get Verified</Link></li>
              </ul>
            </div>
            <div style={{ flex: 1, minWidth: 150 }}>
              <h4 style={{ fontWeight: 600, marginBottom: 12 }}>Support</h4>
              <ul style={{ listStyle: 'none', padding: 0, color: '#9ca3af', fontSize: 0.875, lineHeight: 2 }}>
                <li><a href="#" style={{ color: '#9ca3af' }}>Help Center</a></li>
                <li><a href="#" style={{ color: '#9ca3af' }}>Report Listing</a></li>
                <li><a href="#" style={{ color: '#9ca3af' }}>Contact Us</a></li>
              </ul>
            </div>
          </div>
          <div style={{ borderTop: '1px solid #374151', paddingTop: 24, textAlign: 'center', color: '#6b7280', fontSize: 0.875 }}>
            © 2025 Student Housing KE. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
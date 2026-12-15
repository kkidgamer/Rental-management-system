import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';

const propertyTypes = [
  { value: 'single_room', label: 'Single Room' },
  { value: 'bedsitter', label: 'Bedsitter' },
  { value: 'studio', label: 'Studio' },
  { value: 'one_bedroom', label: '1 Bedroom' },
  { value: 'two_bedroom', label: '2 Bedroom' },
  { value: 'three_bedroom', label: '3 Bedroom' },
  { value: 'four_plus_bedroom', label: '4+ Bedroom' },
  { value: 'shared', label: 'Shared' },
  { value: 'standalone_house', label: 'Standalone House' },
];

const sortOptions = [
  { value: 'recent', label: 'Recently Added' },
  { value: 'rent_asc', label: 'Lowest Rent' },
  { value: 'rent_desc', label: 'Highest Rent' },
  { value: 'availability_confirmed', label: 'Recently Confirmed' },
];

export default function PropertyListPage() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({
    county: '', town: '', estate: '',
    minRent: '', maxRent: '',
    propertyType: '', bedrooms: '', bathrooms: '',
    furnished: '', availableOnly: 'true',
    sort: 'recent'
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    load();
  }, [filters.county, filters.town, filters.estate, filters.minRent, filters.maxRent,
      filters.propertyType, filters.bedrooms, filters.bathrooms, filters.furnished,
      filters.availableOnly, filters.sort, pagination.page]);

  async function load() {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        county: filters.county || undefined,
        town: filters.town || undefined,
        estate: filters.estate || undefined,
        minRent: filters.minRent || undefined,
        maxRent: filters.maxRent || undefined,
        propertyType: filters.propertyType || undefined,
        bedrooms: filters.bedrooms || undefined,
        bathrooms: filters.bathrooms || undefined,
        furnished: filters.furnished === '' ? undefined : filters.furnished === 'true',
        availableOnly: filters.availableOnly === 'true',
        sort: filters.sort,
      };
      const { data, pagination: pag } = await api.searchProperties(params);
      setProperties(data);
      setPagination(pag);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  function formatRent(min, max) {
    if (!min && !max) return 'Price on request';
    if (min && max && min !== max) return `KES ${min.toLocaleString()} - ${max.toLocaleString()}/month`;
    return `KES ${(min || max).toLocaleString()}/month`;
  }

  const hasActiveFilters = filters.county || filters.town || filters.estate || filters.minRent || 
    filters.maxRent || filters.propertyType || filters.bedrooms || filters.bathrooms || 
    filters.furnished || filters.availableOnly === 'false' || filters.sort !== 'recent';

  if (loading && properties.length === 0) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center' }}>
        <div style={{ fontSize: '2rem', marginBottom: 16 }}>🔍</div>
        <p style={{ color: '#6b7280', fontSize: '1.1rem' }}>Loading properties...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px 20px 60px', background: '#f8fafc', minHeight: 'calc(100vh - 200px)' }}>
      <div className="container">
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#111827', marginBottom: 4 }}>
            Available Properties
          </h1>
          <p style={{ color: '#6b7280' }}>
            {pagination.total} {pagination.total === 1 ? 'property' : 'properties'} found
          </p>
        </div>

        {/* Mobile filter toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="btn btn-outline"
          style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}
        >
          <span>🔍</span> Filters {hasActiveFilters && <span className="badge badge-info">{Object.values(filters).filter(v => v && v !== 'true' && v !== 'recent').length}</span>}
        </button>

        {/* Filters Panel */}
        {(showFilters || hasActiveFilters) && (
          <div className="card p-6" style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, margin: 0 }}>Search Filters</h3>
              {hasActiveFilters && (
                <button onClick={() => setFilters({
                  county: '', town: '', estate: '',
                  minRent: '', maxRent: '',
                  propertyType: '', bedrooms: '', bathrooms: '',
                  furnished: '', availableOnly: 'true',
                  sort: 'recent'
                })} className="btn btn-ghost text-sm">
                Clear all
              </button>
              )}
            </div>
            <div className="grid grid-4" style={{ gap: 16 }}>
              <div className="form-group">
                <label className="form-label">County</label>
                <input className="form-input" placeholder="e.g., Nairobi" value={filters.county} onChange={(e) => setFilters({ ...filters, county: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Town</label>
                <input className="form-input" placeholder="e.g., Westlands" value={filters.town} onChange={(e) => setFilters({ ...filters, town: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estate</label>
                <input className="form-input" placeholder="e.g., Kileleshwa" value={filters.estate} onChange={(e) => setFilters({ ...filters, estate: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Min Rent (KES)</label>
                <input type="number" className="form-input" placeholder="0" value={filters.minRent} onChange={(e) => setFilters({ ...filters, minRent: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Max Rent (KES)</label>
                <input type="number" className="form-input" placeholder="100000" value={filters.maxRent} onChange={(e) => setFilters({ ...filters, maxRent: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Room Type</label>
                <select className="form-select" value={filters.propertyType} onChange={(e) => setFilters({ ...filters, propertyType: e.target.value })}>
                  <option value="">All Types</option>
                  {propertyTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Bedrooms</label>
                <input type="number" min="0" max="10" className="form-input" placeholder="Any" value={filters.bedrooms} onChange={(e) => setFilters({ ...filters, bedrooms: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bathrooms</label>
                <input type="number" min="0" max="10" className="form-input" placeholder="Any" value={filters.bathrooms} onChange={(e) => setFilters({ ...filters, bathrooms: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Furnished</label>
                <select className="form-select" value={filters.furnished} onChange={(e) => setFilters({ ...filters, furnished: e.target.value })}>
                  <option value="">Any</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Availability</label>
                <select className="form-select" value={filters.availableOnly} onChange={(e) => setFilters({ ...filters, availableOnly: e.target.value })}>
                  <option value="true">Available only</option>
                  <option value="false">All listings</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Sort By</label>
                <select className="form-select" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
                  {sortOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Results Grid */}
        <div className="grid grid-3" style={{ gap: 20 }}>
          {properties.map((p) => (
            <Link key={p.id} to={`/properties/${p.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                {/* Property image placeholder */}
                <div style={{ 
                  height: 180, 
                  background: 'linear-gradient(135deg, #dbeafe 0%, #93c5fd 100%)',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  <span style={{ fontSize: '3rem', opacity: 0.5 }}>🏠</span>
                  <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6 }}>
                    <span className={`badge ${p.status === 'published' ? 'badge-success' : p.status === 'draft' ? 'badge-warning' : 'badge-danger'}`}>
                      {p.status}
                    </span>
                    {p.has_available_unit && <span className="badge badge-verified">Available</span>}
                  </div>
                </div>
                
                <div className="p-4" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, margin: '0 0 8px', color: '#111827', lineHeight: 1.3 }}>
                    {p.title}
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0 0 12px', lineHeight: 1.5 }}>
                    📍 {p.county}, {p.town} {p.estate && `, ${p.estate}`}
                  </p>
                  
                  <div style={{ marginBottom: 16, paddingTop: 12, borderTop: '1px solid #f3f4f6' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e3a8a', marginBottom: 4 }}>
                      {formatRent(p.min_rent, p.max_rent)}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                      {p.property_type?.replace('_', ' ')}
                    </div>
                  </div>
                </div>

                {/* Quick info bar */}
                <div style={{ padding: '12px 16px', background: '#f9fafb', borderTop: '1px solid #f3f4f6', display: 'flex', gap: 16, fontSize: '0.75rem', color: '#6b7280' }}>
                  <span>🛏 {p.bedrooms || '?'} bed</span>
                  <span>🛁 {p.bathrooms || '?'} bath</span>
                  <span>{p.furnished ? '🛋️ Furnished' : '📦 Unfurnished'}</span>
                </div>
              </div>
            </Link>
          ))}
          {properties.length === 0 && (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px 20px' }}>
              <div style={{ fontSize: '3rem', marginBottom: 16 }}>🏠</div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: 8 }}>No properties found</h3>
              <p style={{ color: '#6b7280', marginBottom: 20 }}>
                Try adjusting your filters or search in a different area
              </p>
              {hasActiveFilters && (
                <button onClick={() => setFilters({
                  county: '', town: '', estate: '',
                  minRent: '', maxRent: '',
                  propertyType: '', bedrooms: '', bathrooms: '',
                  furnished: '', availableOnly: 'true',
                  sort: 'recent'
                })} className="btn btn-primary">
                  Clear Filters
                </button>
              )}
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 32 }}>
            <button
              onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
              disabled={pagination.page === 1}
              className="btn btn-outline"
            >
              ← Previous
            </button>
            <span style={{ display: 'flex', alignItems: 'center', padding: '0 16px', color: '#6b7280' }}>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
              disabled={pagination.page >= pagination.totalPages}
              className="btn btn-outline"
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
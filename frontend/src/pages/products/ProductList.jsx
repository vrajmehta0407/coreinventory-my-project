import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Package } from 'lucide-react';
import api from '../../api/axios';

export default function ProductList() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const fetchProducts = async () => {
    try {
      const { data } = await api.get('/products', { params: { search, status, limit: 100 } });
      setProducts(data.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchProducts(); }, [search, status]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    await api.delete(`/products/${id}`);
    fetchProducts();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">{products.length} products in catalog</p>
        </div>
        <Link to="/products/new" className="btn btn-primary"><Plus size={16} />Add Product</Link>
      </div>

      <div className="card">
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="input" placeholder="Search by name or SKU…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2rem' }} />
          </div>
          <select className="input" style={{ width: 160 }} value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>

        {loading ? <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div> : products.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Package size={40} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
            <p>No products found</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>SKU</th><th>Name</th><th>Category</th><th>UoM</th><th>Total Stock</th><th>Status</th><th>Min Level</th><th></th></tr></thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id}>
                    <td><code style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>{p.sku}</code></td>
                    <td><Link to={`/products/${p.id}`} style={{ color: 'var(--text-primary)', textDecoration: 'none', fontWeight: 500 }}>{p.name}</Link></td>
                    <td>{p.category?.name || '—'}</td>
                    <td>{p.unit_of_measure}</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.total_quantity}</td>
                    <td><span className={`badge badge-${p.stock_status.replace('_', '-')}`}>{p.stock_status.replace('_', ' ')}</span></td>
                    <td style={{ color: 'var(--text-muted)' }}>{p.min_stock_level}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Link to={`/products/${p.id}`} className="btn btn-secondary btn-sm">Edit</Link>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

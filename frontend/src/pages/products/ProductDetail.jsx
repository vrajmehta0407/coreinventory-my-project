import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Edit } from 'lucide-react';
import api from '../../api/axios';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);

  useEffect(() => {
    api.get(`/products/${id}`).then(r => setProduct(r.data.data)).catch(() => navigate('/products'));
  }, [id]);

  if (!product) return <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>Loading...</div>;

  const total = product.stock?.reduce((s, r) => s + r.quantity, 0) || 0;
  const stockStatus = total === 0 ? 'out-of-stock' : total <= product.min_stock_level ? 'low-stock' : 'in-stock';

  return (
    <div style={{ maxWidth: 700 }}>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}><ArrowLeft size={15} /></button>
          <div>
            <h1 className="page-title">{product.name}</h1>
            <p className="page-subtitle"><code style={{ color: 'var(--accent)' }}>{product.sku}</code></p>
          </div>
        </div>
        <Link to={`/products/${id}`} state={{ edit: true }} className="btn btn-secondary"><Edit size={15} />Edit</Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
        {[
          ['Category', product.category_name || 'Uncategorized'],
          ['Unit of Measure', product.unit_of_measure],
          ['Total Stock', `${total} ${product.unit_of_measure}`],
          ['Min Stock Level', product.min_stock_level],
        ].map(([label, value]) => (
          <div key={label} className="card" style={{ padding: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{label}</div>
            <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{value}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>Stock by Location</h3>
          <span className={`badge badge-${stockStatus}`}>{stockStatus.replace('-', ' ')}</span>
        </div>
        {!product.stock?.length ? <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No stock recorded yet</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Warehouse</th><th>Location</th><th>Quantity</th></tr></thead>
              <tbody>
                {product.stock.map(s => (
                  <tr key={s.id}>
                    <td>{s.warehouse_name}</td>
                    <td>{s.location_name}</td>
                    <td style={{ fontWeight: 600, color: s.quantity === 0 ? 'var(--stock-out)' : 'var(--text-primary)' }}>{s.quantity} {product.unit_of_measure}</td>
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

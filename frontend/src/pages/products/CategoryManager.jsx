import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function CategoryManager() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(false);

  const fetch = () => api.get('/categories').then(r => setCategories(r.data.data));
  useEffect(() => { fetch(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/categories', form);
      toast.success('Category added!');
      setForm({ name: '', description: '' });
      fetch();
    } finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete category?')) return;
    await api.delete(`/categories/${id}`);
    toast.success('Deleted');
    fetch();
  };

  return (
    <div style={{ maxWidth: 640 }}>
      <div className="page-header">
        <div><h1 className="page-title">Categories</h1><p className="page-subtitle">Manage product categories</p></div>
      </div>
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '1rem', fontSize: '0.95rem' }}>Add New Category</h3>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input className="input" placeholder="Category name *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required style={{ flex: 1, minWidth: 160 }} />
          <input className="input" placeholder="Description (optional)" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} style={{ flex: 2, minWidth: 200 }} />
          <button type="submit" className="btn btn-primary" disabled={loading}><Plus size={15} />Add</button>
        </form>
      </div>
      <div className="card">
        {categories.length === 0 ? <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No categories yet</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Name</th><th>Description</th><th></th></tr></thead>
              <tbody>
                {categories.map(c => (
                  <tr key={c.id}>
                    <td>{c.id}</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</td>
                    <td>{c.description || '—'}</td>
                    <td><button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}><Trash2 size={13} /></button></td>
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

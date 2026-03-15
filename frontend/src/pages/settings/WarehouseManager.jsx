import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function WarehouseManager() {
  const [warehouses, setWarehouses] = useState([]);
  const [locations, setLocations] = useState([]);
  const [whForm, setWhForm] = useState({ name: '', address: '' });
  const [locForm, setLocForm] = useState({ warehouse_id: '', name: '' });

  const fetchAll = async () => {
    const [wh, lc] = await Promise.all([api.get('/warehouses'), api.get('/locations')]);
    setWarehouses(wh.data.data);
    setLocations(lc.data.data);
  };
  useEffect(() => { fetchAll(); }, []);

  const addWarehouse = async (e) => {
    e.preventDefault();
    await api.post('/warehouses', whForm);
    toast.success('Warehouse added!');
    setWhForm({ name: '', address: '' });
    fetchAll();
  };

  const addLocation = async (e) => {
    e.preventDefault();
    await api.post('/locations', locForm);
    toast.success('Location added!');
    setLocForm({ warehouse_id: '', name: '' });
    fetchAll();
  };

  const deleteWarehouse = async (id) => {
    if (!confirm('Delete warehouse and all its locations?')) return;
    await api.delete(`/warehouses/${id}`);
    toast.success('Deleted'); fetchAll();
  };

  const deleteLocation = async (id) => {
    if (!confirm('Delete location?')) return;
    await api.delete(`/locations/${id}`);
    toast.success('Deleted'); fetchAll();
  };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Warehouse Manager</h1><p className="page-subtitle">Manage warehouses and locations</p></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        {/* Warehouses */}
        <div>
          <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.75rem' }}>Add Warehouse</h3>
            <form onSubmit={addWarehouse} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <input className="input" placeholder="Warehouse name *" value={whForm.name} onChange={e => setWhForm(f => ({ ...f, name: e.target.value }))} required />
              <input className="input" placeholder="Address (optional)" value={whForm.address} onChange={e => setWhForm(f => ({ ...f, address: e.target.value }))} />
              <button type="submit" className="btn btn-primary"><Plus size={15} />Add Warehouse</button>
            </form>
          </div>
          <div className="card">
            <div className="table-wrap"><table>
              <thead><tr><th>Name</th><th>Address</th><th></th></tr></thead>
              <tbody>{warehouses.map(w => (
                <tr key={w.id}>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{w.name}</td>
                  <td>{w.address || '—'}</td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => deleteWarehouse(w.id)}><Trash2 size={13} /></button></td>
                </tr>
              ))}</tbody>
            </table></div>
          </div>
        </div>

        {/* Locations */}
        <div>
          <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.75rem' }}>Add Location</h3>
            <form onSubmit={addLocation} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <select className="input" value={locForm.warehouse_id} onChange={e => setLocForm(f => ({ ...f, warehouse_id: e.target.value }))} required>
                <option value="">Select warehouse…</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
              <input className="input" placeholder="Location name *" value={locForm.name} onChange={e => setLocForm(f => ({ ...f, name: e.target.value }))} required />
              <button type="submit" className="btn btn-primary"><Plus size={15} />Add Location</button>
            </form>
          </div>
          <div className="card">
            <div className="table-wrap"><table>
              <thead><tr><th>Warehouse</th><th>Location</th><th></th></tr></thead>
              <tbody>{locations.map(l => (
                <tr key={l.id}>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{l.warehouse_name}</td>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{l.name}</td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => deleteLocation(l.id)}><Trash2 size={13} /></button></td>
                </tr>
              ))}</tbody>
            </table></div>
          </div>
        </div>
      </div>
    </div>
  );
}

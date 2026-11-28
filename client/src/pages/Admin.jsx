import Icon from '../components/Icon.jsx';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { BIZ, rs } from '../config.js';

const ORDER_STATUS = [['new', 'New'], ['preparing', 'Preparing'], ['on-the-way', 'On the way'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']];
const TOKEN_KEY = 't';
const store = {
  get: () => { try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: v => { try { v ? sessionStorage.setItem(TOKEN_KEY, v) : sessionStorage.removeItem(TOKEN_KEY); } catch { /* storage blocked */ } },
};
const when = d => new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

const ico = d => <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const EditIc = ico(<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4" />);
const TrashIc = ico(<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />);
const MapIc = ico(<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />);
const CheckIc = ico(<path d="m5 12.5 4.5 4.5L19 7.5" />);
const XIc = ico(<path d="M6 6l12 12M18 6 6 18" />);
const EMPTY_ITEM = { name: '', desc: '', price: '', cat: '', emoji: '', badge: '', img: '', details: '', deal: '', soldOut: false };
const EMPTY_DEAL = { name: '', price: '', desc: '', img: '', cat: 'Deals', badge: 'Deal', soldOut: false, dealItems: [] };

function Login({ onToken }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const submit = async e => {
    e.preventDefault();
    try {
      const d = await api('/api/login', { method: 'POST', body: { password: pw } });
      store.set(d.token);
      onToken(d.token);
    } catch (x) { setErr(x.offline ? 'Server is not connected.' : x.message); }
  };
  return (
    <div className="login">
      <form className="panel" onSubmit={submit}>
        <h2>Admin Login</h2>
        <label className="lab" htmlFor="pw"><span>Password</span></label>
        <input id="pw" className="inp" type="password" autoFocus value={pw} onChange={e => setPw(e.target.value)} />
        {err && <p className="err banner-err" role="alert">{err}</p>}
        <button className="btn-primary mt" type="submit">Login</button>
        <a className="continue" href="#/"><span>← Back to site</span></a>
      </form>
    </div>
  );
}

export default function Admin() {
  const [token, setToken] = useState(store.get);
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [menu, setMenu] = useState([]);
  const [cats, setCats] = useState([]);
  const [visitors, setVisitors] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(null); // item being added (no _id) or edited
  const [catForm, setCatForm] = useState(null);
  const [badges, setBadges] = useState([]);
  const [newBadge, setNewBadge] = useState('');
  const [dealForm, setDealForm] = useState(null);
  const [pick, setPick] = useState({ qty: 1, q: '' });
  const [filter, setFilter] = useState('');
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');

  const logout = useCallback(() => { store.set(null); setToken(null); }, []);
  const load = useCallback(async () => {
    try {
      const [o, b, m, c, v] = await Promise.all([api('/api/admin/orders', { token }), api('/api/admin/bookings', { token }), api('/api/menu'), api('/api/admin/categories', { token }), api('/api/admin/visitors', { token })]);
      setOrders(o); setBookings(b); setMenu(m); setCats(c); setVisitors(v);
      api('/api/admin/users', { token }).then(setUsers).catch(() => {});
      api('/api/admin/badges', { token }).then(setBadges).catch(() => {});
    } catch (e) { if (e.status === 401) logout(); else setMsg(e.offline ? 'Server is not connected.' : e.message); }
  }, [token, logout]);
  useEffect(() => { if (token) load(); }, [token, load]);

  if (!token) return <Login onToken={setToken} />;

  const run = async (fn) => { setMsg(''); try { await fn(); await load(); } catch (e) { if (e.status === 401) logout(); else setMsg(e.message); } };
  const patch = (kind, id, status) => run(() => api(`/api/admin/${kind}/${id}`, { method: 'PATCH', body: { status }, token }));
  const payPatch = (id, paymentStatus) => run(() => api(`/api/admin/orders/${id}`, { method: 'PATCH', body: { paymentStatus }, token }));
  const del = (kind, id, label) => { if (window.confirm(`Delete ${label}?`)) run(() => api(`/api/admin/${kind}/${id}`, { method: 'DELETE', token })); };
  const saveItem = e => {
    e.preventDefault();
    const { _id, ...body } = form;
    run(async () => {
      await api(_id ? `/api/admin/menu/${_id}` : '/api/admin/menu', { method: _id ? 'PATCH' : 'POST', body: { ...body, price: Number(body.price) }, token });
      setForm(null);
    });
  };
  const toggleSold = m => run(() => { const { _id, ...rest } = m; return api(`/api/admin/menu/${_id}`, { method: 'PATCH', body: { ...rest, soldOut: !m.soldOut }, token }); });
  const addBadge = e => {
    e.preventDefault();
    if (!newBadge.trim()) return;
    run(async () => { await api('/api/admin/badges', { method: 'POST', body: { name: newBadge }, token }); setNewBadge(''); });
  };
  const addDealItem = it => {
    const qty = Math.max(1, Math.min(50, parseInt(pick.qty, 10) || 1));
    const cur = dealForm.dealItems.find(x => x.name === it.name);
    setDealForm({ ...dealForm, dealItems: cur ? dealForm.dealItems.map(x => (x === cur ? { ...x, qty: x.qty + qty } : x)) : [...dealForm.dealItems, { name: it.name, qty }] });
  };
  const saveDeal = e => {
    e.preventDefault();
    if (!dealForm.dealItems.length) { setMsg('Add at least one item to the deal'); return; }
    const { _id, ...body } = dealForm;
    const list = body.dealItems.map(x => `${x.qty}× ${x.name}`).join(' + ');
    run(async () => {
      await api(_id ? `/api/admin/menu/${_id}` : '/api/admin/menu', { method: _id ? 'PATCH' : 'POST', body: { ...body, price: Number(body.price), isDeal: true, desc: body.desc || list.slice(0, 120), details: list, cat: body.cat || 'Deals' }, token });
      setDealForm(null);
    });
  };
  const saveCat = e => {
    e.preventDefault();
    const { _id, name, emoji } = catForm;
    run(async () => {
      await api(_id ? `/api/admin/categories/${_id}` : '/api/admin/categories', { method: _id ? 'PATCH' : 'POST', body: { name, emoji }, token });
      setCatForm(null);
    });
  };

  const shown = menu.filter(m => !m.isDeal && (!filter || m.cat === filter) && (!q || `${m.name} ${m.cat}`.toLowerCase().includes(q.toLowerCase())));
  const tabs = [['orders', `Orders (${orders.length})`], ['bookings', `Bookings (${bookings.length})`], ['menu', `Menu (${menu.filter(m => !m.isDeal).length})`], ['deals', `Deals (${menu.filter(m => m.isDeal).length})`], ['badges', `Badges (${badges.length})`], ['cats', `Categories (${cats.length})`], ['visitors', `Customers (${visitors.length})`], ['users', `Accounts (${users.length})`]];

  return (
    <div className="adm">
      <div className="adm-top">
        <h1>{BIZ.short} Admin</h1>
        <div><a href="#/">View site</a><button onClick={logout}>Logout</button></div>
      </div>
      <div className="stats">
        <div><b>{orders.filter(o => o.status === 'new').length}</b>New orders</div>
        <div><b>{orders.length}</b>All orders</div>
        <div><b>{bookings.filter(b => b.status === 'pending').length}</b>Pending bookings</div>
        <div><b>{rs(orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0))}</b>Order value</div>
      </div>
      <div className="adm-tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {msg && <p className="err banner-err" role="alert">{msg}</p>}

      {tab === 'orders' && (
        <div className="tw"><table>
          <thead><tr><th>Order</th><th>Customer</th><th>Delivery</th><th>Items</th><th>Total</th><th>Status</th><th className="act">Action</th></tr></thead>
          <tbody>
            {orders.length === 0 && <tr><td colSpan="7" className="muted">No orders yet.</td></tr>}
            {orders.map(o => (
              <tr key={o._id}>
                <td><b>{o.orderNo}</b><small>{when(o.createdAt)}</small></td>
                <td>{o.title} {o.name}<small>{o.phone}{o.altPhone ? ` / ${o.altPhone}` : ''}</small></td>
                <td>{o.orderType === 'pickup' ? <b>Pickup</b> : o.address}{Number.isFinite(o.lat) && Number.isFinite(o.lng) && <a className="map-link" href={`https://www.google.com/maps?q=${o.lat},${o.lng}`} target="_blank" rel="noreferrer">{MapIc} Customer location</a>}<small>{o.orderType === 'pickup' ? '' : o.area}{o.landmark ? ` · near ${o.landmark}` : ''}{o.instructions ? ` · “${o.instructions}”` : ''}</small></td>
                <td>{o.items.map(i => <div key={i.menuId}>{i.qty}× {i.name}</div>)}</td>
                <td><b>{rs(o.total)}</b><small>{o.orderType === 'pickup' ? 'incl. no delivery' : `incl. ${rs(o.deliveryFee)} delivery`}</small>
                  {(o.payment || 'cod') === 'cod'
                    ? <small>Cash ({o.orderType === 'pickup' ? 'at pickup' : 'on delivery'})</small>
                    : <><small>{o.payment === 'jazzcash' ? 'JazzCash online' : 'Wallet transfer'}{o.payRef ? ` · ${o.payRef}` : ''}</small>
                      <button className={`avail${o.paymentStatus === 'paid' ? '' : ' off'}`} onClick={() => payPatch(o._id, o.paymentStatus === 'paid' ? 'unpaid' : 'paid')} title="Click to change">{o.paymentStatus === 'paid' ? 'Paid ✓' : o.paymentStatus === 'failed' ? 'Failed · mark paid' : 'Not verified · mark paid'}</button></>}
                </td>
                <td><select className={`st-sel ${o.status}`} value={o.status} onChange={e => patch('orders', o._id, e.target.value)} aria-label={`Status of order ${o.orderNo}`}>{ORDER_STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></td>
                <td><button className="icon-btn" onClick={() => del('orders', o._id, `order ${o.orderNo}`)} aria-label={`Delete order ${o.orderNo}`} title="Delete">{TrashIc}</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}

      {tab === 'bookings' && (
        <div className="tw"><table>
          <thead><tr><th>Name</th><th>Phone</th><th>Date</th><th>Time</th><th>Guests</th><th>Status</th><th className="act">Action</th></tr></thead>
          <tbody>
            {bookings.length === 0 && <tr><td colSpan="7" className="muted">No bookings yet.</td></tr>}
            {bookings.map(b => (
              <tr key={b._id}>
                <td>{b.name}<small>{b.note}</small></td><td>{b.phone}</td><td>{b.date}</td><td>{b.time}</td><td>{b.guests}</td>
                <td><span className={`st ${b.status}`}>{b.status}</span></td>
                <td>
                  <button className="icon-btn" onClick={() => patch('bookings', b._id, 'confirmed')} aria-label={`Confirm booking for ${b.name}`} title="Confirm">{CheckIc}</button>
                  <button className="icon-btn" onClick={() => patch('bookings', b._id, 'cancelled')} aria-label={`Cancel booking for ${b.name}`} title="Cancel">{XIc}</button>
                  <button className="icon-btn" onClick={() => del('bookings', b._id, `booking for ${b.name}`)} aria-label={`Delete booking for ${b.name}`} title="Delete">{TrashIc}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}

      {tab === 'menu' && (
        <>
          <div className="adm-bar">
            <input className="adm-search" type="search" placeholder="Search items…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search items" />
            <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter by category">
              <option value="">All categories</option>
              {cats.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
            </select>
            <button className="btn-primary slim" onClick={() => setForm({ ...EMPTY_ITEM, cat: filter })}>+ Add item</button>
          </div>

          {form && (
            <form onSubmit={saveItem} className="mf panel-form">
              <h3>{form._id ? 'Edit item' : 'New item'}</h3>
              <input required placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <input required type="number" min="0" placeholder="Price (Rs.)" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
              <select required value={form.cat} onChange={e => setForm({ ...form, cat: e.target.value })} aria-label="Category">
                <option value="" disabled>Choose category</option>
                {cats.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
              </select>
              <input placeholder="Description (optional)" value={form.desc} onChange={e => setForm({ ...form, desc: e.target.value })} />
              <select value={form.badge} onChange={e => setForm({ ...form, badge: e.target.value })} aria-label="Badge">
                <option value="">No badge</option>
                {form.badge && !badges.some(b => b.name === form.badge) && <option value={form.badge}>{form.badge}</option>}
                {badges.map(b => <option key={b._id} value={b.name}>{b.name}</option>)}
              </select>
              <label className="chk"><input type="checkbox" checked={!!form.soldOut} onChange={e => setForm({ ...form, soldOut: e.target.checked })} /> Not available (sold out)</label>
              <input type="url" placeholder="Image URL (optional)" value={form.img} onChange={e => setForm({ ...form, img: e.target.value })} />
              <input placeholder="More details (optional)" value={form.details} onChange={e => setForm({ ...form, details: e.target.value })} />
              <input placeholder="Deal text, e.g. Buy 2 get a drink free (optional)" value={form.deal} onChange={e => setForm({ ...form, deal: e.target.value })} />
              <div className="form-actions">
                <button className="btn-primary slim" type="submit">{form._id ? 'Save changes' : 'Add item'}</button>
                <button className="btn-cancel" type="button" onClick={() => setForm(null)}>Cancel</button>
              </div>
            </form>
          )}

          <div className="tw"><table>
            <thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Badge</th><th className="act">Action</th></tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan="5" className="muted">No items found.</td></tr>}
              {shown.map(m => (
                <tr key={m._id}>
                  <td><div className="item-cell"><span className="item-ic"><Icon name="utensils" size={20} /></span><span><b>{m.name}</b><small>{m.desc}</small></span></div></td>
                  <td>{m.cat}</td>
                  <td><b>{rs(m.price)}</b></td>
                  <td>{m.badge ? <span className="st">{m.badge}</span> : <small>—</small>}</td>
                  <td className="act">
                    <button className={`avail${m.soldOut ? ' off' : ''}`} onClick={() => toggleSold(m)} title="Click to change">{m.soldOut ? 'Not available' : 'Available'}</button>
                    <button className="icon-btn" onClick={() => { setForm({ ...EMPTY_ITEM, ...m, price: String(m.price) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-label={`Edit ${m.name}`} title="Edit">{EditIc}</button>
                    <button className="icon-btn danger" onClick={() => del('menu', m._id, m.name)} aria-label={`Delete ${m.name}`} title="Delete">{TrashIc}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </>
      )}

      {tab === 'badges' && (
        <>
          <p className="muted-l" style={{ marginBottom: 12 }}>These are the choices in the item form's Badge dropdown. Add new ones or remove the ones you do not use.</p>
          <form onSubmit={addBadge} className="adm-bar">
            <input className="adm-search" placeholder="New badge name, e.g. Hot Deal" maxLength={30} value={newBadge} onChange={e => setNewBadge(e.target.value)} aria-label="New badge name" />
            <button className="btn-primary slim" type="submit">+ Add badge</button>
          </form>
          <div className="chip-list">
            {badges.length === 0 && <span className="muted">No badges yet.</span>}
            {badges.map(b => <span key={b._id} className="chip-x">{b.name}<button type="button" onClick={() => del('badges', b._id, `badge “${b.name}”`)} aria-label={`Remove ${b.name}`}>{XIc}</button></span>)}
          </div>
        </>
      )}

      {tab === 'deals' && (
        <>
          <div className="adm-bar">
            <span className="muted-l" style={{ flex: 1 }}>Combine menu items into one deal with its own price. Customers see deals at the top of the menu.</span>
            <button className="btn-primary slim" onClick={() => setDealForm({ ...EMPTY_DEAL, cat: menu.find(m => m.isDeal)?.cat || 'Deals' })}>+ New deal</button>
          </div>
          {dealForm && (
            <form onSubmit={saveDeal} className="mf panel-form">
              <h3>{dealForm._id ? 'Edit deal' : 'New deal'}</h3>
              <input required placeholder="Deal name, e.g. Family Fries Deal" value={dealForm.name} onChange={e => setDealForm({ ...dealForm, name: e.target.value })} />
              <input required type="number" min="0" placeholder="Deal price (Rs.)" value={dealForm.price} onChange={e => setDealForm({ ...dealForm, price: e.target.value })} />
              <div className="deal-pick full">
                <div className="deal-add">
                  <input type="search" placeholder="Search items to add…" value={pick.q} onChange={e => setPick({ ...pick, q: e.target.value })} aria-label="Search items" />
                  <input type="number" min="1" max="50" value={pick.qty} onChange={e => setPick({ ...pick, qty: e.target.value })} aria-label="Quantity" title="Quantity to add" />
                </div>
                <div className="pick-list">
                  {(() => {
                    const ql = pick.q.trim().toLowerCase();
                    const groups = [...new Set(menu.filter(m => !m.isDeal).map(m => m.cat))].map(c => [c, menu.filter(m => !m.isDeal && m.cat === c && (!ql || `${m.name} ${m.cat}`.toLowerCase().includes(ql)))]).filter(([, l]) => l.length);
                    if (!groups.length) return <p className="muted" style={{ padding: 12 }}>No items found.</p>;
                    return groups.map(([c, l]) => (
                      <div key={c}>
                        <h4>{c}</h4>
                        {l.map(m => <button type="button" key={m._id} onClick={() => addDealItem(m)}><span>{m.name}</span><small>{rs(m.price)}</small><b>+</b></button>)}
                      </div>
                    ));
                  })()}
                </div>
              </div>
              <div className="chip-list full">
                {dealForm.dealItems.length === 0 && <span className="muted">No items yet.</span>}
                {dealForm.dealItems.map(x => <span key={x.name} className="chip-x">{x.qty}× {x.name}<button type="button" onClick={() => setDealForm({ ...dealForm, dealItems: dealForm.dealItems.filter(y => y !== x) })} aria-label={`Remove ${x.name}`}>{XIc}</button></span>)}
              </div>
              {dealForm.dealItems.length > 0 && (() => {
                const sum = dealForm.dealItems.reduce((t, x) => t + x.qty * (menu.find(m => m.name === x.name)?.price || 0), 0);
                return <small className="full">Items normally cost {rs(sum)}{Number(dealForm.price) > 0 && sum > Number(dealForm.price) ? ` · customer saves ${rs(sum - Number(dealForm.price))}` : ''}</small>;
              })()}
              <input placeholder="Short description (optional)" value={dealForm.desc} onChange={e => setDealForm({ ...dealForm, desc: e.target.value })} />
              <select value={dealForm.badge} onChange={e => setDealForm({ ...dealForm, badge: e.target.value })} aria-label="Badge">
                <option value="">No badge</option>
                {dealForm.badge && !badges.some(b => b.name === dealForm.badge) && <option value={dealForm.badge}>{dealForm.badge}</option>}
                {badges.map(b => <option key={b._id} value={b.name}>{b.name}</option>)}
              </select>
              <input type="url" placeholder="Image URL (optional)" value={dealForm.img} onChange={e => setDealForm({ ...dealForm, img: e.target.value })} />
              <label className="chk"><input type="checkbox" checked={!!dealForm.soldOut} onChange={e => setDealForm({ ...dealForm, soldOut: e.target.checked })} /> Not available right now</label>
              <div className="form-actions">
                <button className="btn-primary slim" type="submit">{dealForm._id ? 'Save deal' : 'Add deal'}</button>
                <button className="btn-cancel" type="button" onClick={() => setDealForm(null)}>Cancel</button>
              </div>
            </form>
          )}
          <div className="tw"><table>
            <thead><tr><th>Deal</th><th>Includes</th><th>Price</th><th className="act">Action</th></tr></thead>
            <tbody>
              {menu.filter(m => m.isDeal).length === 0 && <tr><td colSpan="4" className="muted">No deals yet. Click “+ New deal”.</td></tr>}
              {menu.filter(m => m.isDeal).map(m => (
                <tr key={m._id}>
                  <td><b>{m.name}</b>{m.badge && <small>{m.badge}</small>}</td>
                  <td>{(m.dealItems || []).map(x => <div key={x.name}>{x.qty}× {x.name}</div>)}</td>
                  <td><b>{rs(m.price)}</b></td>
                  <td className="act">
                    <button className={`avail${m.soldOut ? ' off' : ''}`} onClick={() => toggleSold(m)} title="Click to change">{m.soldOut ? 'Not available' : 'Available'}</button>
                    <button className="icon-btn" onClick={() => { setDealForm({ ...EMPTY_DEAL, ...m, price: String(m.price), dealItems: m.dealItems || [] }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-label={`Edit ${m.name}`} title="Edit">{EditIc}</button>
                    <button className="icon-btn danger" onClick={() => del('menu', m._id, m.name)} aria-label={`Delete ${m.name}`} title="Delete">{TrashIc}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </>
      )}

      {tab === 'visitors' && (
        <>
          <p className="muted-l" style={{ marginBottom: 12 }}>Customers who gave their name (and location) on the welcome screen.</p>
          <div className="tw"><table>
            <thead><tr><th>Name</th><th>Location</th><th>When</th><th className="act">Action</th></tr></thead>
            <tbody>
              {visitors.length === 0 && <tr><td colSpan="4" className="muted">No customers yet.</td></tr>}
              {visitors.map(v => {
                const geo = Number.isFinite(v.lat) && Number.isFinite(v.lng);
                return (
                  <tr key={v._id}>
                    <td><b>{v.name}</b></td>
                    <td>
                      {geo ? <a className="map-link" href={`https://www.google.com/maps?q=${v.lat},${v.lng}`} target="_blank" rel="noreferrer">{MapIc} Open in Google Maps</a> : <small>Not shared</small>}
                      {geo && <small>{v.lat.toFixed(5)}, {v.lng.toFixed(5)}{v.accuracy ? ` · ±${v.accuracy} m` : ''}</small>}
                      {v.address && <small>{v.address}</small>}
                    </td>
                    <td>{when(v.createdAt)}</td>
                    <td className="act">
                      {geo && <a className="icon-btn" href={`https://www.google.com/maps?q=${v.lat},${v.lng}`} target="_blank" rel="noreferrer" aria-label={`Open ${v.name} on the map`} title="Map">{MapIc}</a>}
                      <button className="icon-btn danger" onClick={() => del('visitors', v._id, v.name)} aria-label={`Delete ${v.name}`} title="Delete">{TrashIc}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        </>
      )}

      {tab === 'users' && (
        <>
          <p className="muted-l" style={{ marginBottom: 12 }}>Customers who created an account (login with mobile number or e-mail). Their orders and bookings are saved under the account.</p>
          <div className="tw"><table>
            <thead><tr><th>Name</th><th>Mobile</th><th>E-mail</th><th>Orders</th><th>Joined</th><th className="act">Action</th></tr></thead>
            <tbody>
              {users.length === 0 && <tr><td colSpan="6" className="muted">No accounts yet.</td></tr>}
              {users.map(u => (
                <tr key={u.id}>
                  <td><b>{u.name}</b>{u.address && <small>{u.address}</small>}</td>
                  <td>{u.phone || '-'}</td>
                  <td>{u.email || '-'}</td>
                  <td>{u.orders}</td>
                  <td>{when(u.createdAt)}</td>
                  <td className="act"><button className="icon-btn danger" onClick={() => del('users', u.id, u.name)} aria-label={`Delete ${u.name}`} title="Delete">{TrashIc}</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </>
      )}

      {tab === 'cats' && (
        <>
          <div className="adm-bar">
            <span className="muted-l">Categories group the menu. Create one here, then choose it when adding items.</span>
            <button className="btn-primary slim" onClick={() => setCatForm({ name: '', emoji: '' })}>+ Add category</button>
          </div>
          {catForm && (
            <form onSubmit={saveCat} className="mf panel-form">
              <h3>{catForm._id ? 'Edit category' : 'New category'}</h3>
              <input required placeholder="Category name" value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value })} />
              <div className="form-actions">
                <button className="btn-primary slim" type="submit">{catForm._id ? 'Save changes' : 'Add category'}</button>
                <button className="btn-cancel" type="button" onClick={() => setCatForm(null)}>Cancel</button>
              </div>
            </form>
          )}
          <div className="tw"><table>
            <thead><tr><th>Category</th><th>Items</th><th className="act">Action</th></tr></thead>
            <tbody>
              {cats.length === 0 && <tr><td colSpan="3" className="muted">No categories yet.</td></tr>}
              {cats.map(c => (
                <tr key={c._id}>
                  <td><div className="item-cell"><span className="item-ic"><Icon name="folder" size={20} /></span><b>{c.name}</b></div></td>
                  <td>{c.count}</td>
                  <td className="act">
                    <button className="icon-btn" onClick={() => setCatForm({ _id: c._id, name: c.name, emoji: c.emoji || '' })} aria-label={`Edit ${c.name}`} title="Edit">{EditIc}</button>
                    <button className="icon-btn danger" onClick={() => del('categories', c._id, `category ${c.name}`)} aria-label={`Delete ${c.name}`} title="Delete">{TrashIc}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </>
      )}
    </div>
  );
}

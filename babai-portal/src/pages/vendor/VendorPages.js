import React, { useState, useEffect, useCallback } from 'react';
import { vendorsAPI, ordersAPI, offersAPI, deliveryAPI, plansAPI, unwrap } from '../../api';
import {
  Card, CardHeader, StatCard, Table, StatusBadge, Badge, Button, FilterTabs,
  Modal, Input, Select, FormRow, Textarea, ImageUpload, EmojiPicker, ColorPicker,
  TeluguInput, Toggle, useToast, Alert, Spinner, ErrorState, CLR
} from '../../components/ui';
import { PageHeader } from '../../components/layout';
import ProductsPage from '../admin/Products';

// ── VENDOR DASHBOARD ──────────────────────────────────────────
export function VendorDashboard() {
  const [profile, setProfile] = useState(null);
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [pRes, oRes] = await Promise.allSettled([
        vendorsAPI.myProfile(),
        vendorsAPI.myOrders({ pageSize: 6, page: 1 }),
      ]);
      if (pRes.status === 'fulfilled') setProfile(pRes.value.data);
      if (oRes.status === 'fulfilled') setOrders(unwrap(oRes.value).slice(0, 6));
      if (pRes.status === 'rejected')  setError('Could not load vendor profile');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Spinner text="Loading dashboard…" />;

  const p = profile || {};

  const orderCols = [
    { header: 'Order',    render: r => <span style={{ color: CLR.blue, fontWeight: 500 }}>{r.id || r.orderId}</span> },
    { header: 'Customer', render: r => <span>{r.customerName || r.user?.name || '—'}</span> },
    { header: 'Total',    render: r => <span style={{ fontWeight: 500 }}>₹{r.totalAmount || r.total || 0}</span> },
    { header: 'Status',   render: r => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title={p.businessName || 'My Store'}
        subtitle={`${p.businessType || ''} · ${p.city || ''} · ${p.planName || p.plan || 'FREE'} Plan`}
        action={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Badge color={p.isOpen ? 'green' : 'red'}>{p.isOpen ? '● Open' : '● Closed'}</Badge>
            <Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>
          </div>
        }
      />
      {error && <Alert type="warning">{error}</Alert>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 16 }}>
        <StatCard label="Revenue"      value={p.revenue ? `₹${Number(p.revenue).toLocaleString('en-IN')}` : '—'} icon="ti-currency-rupee" iconBg={CLR.greenL}  iconColor={CLR.green}  />
        <StatCard label="Total Orders" value={p.totalOrders ?? orders.length}                                      icon="ti-package"        iconBg={CLR.blueL}   iconColor={CLR.blue}   />
        <StatCard label="Rating"       value={p.rating ? `⭐ ${p.rating}` : '—'}                                  icon="ti-star"           iconBg={CLR.amberL}  iconColor={CLR.amber}  />
        <StatCard label="Plan"         value={p.planName || p.plan || 'FREE'}                                      icon="ti-crown"          iconBg={CLR.purpleL} iconColor={CLR.purple} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
        <Card>
          <CardHeader title="Recent Orders" subtitle="GET /api/vendors/my/orders"
            action={<Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>} />
          <Table columns={orderCols} data={orders} emptyText="No orders yet" />
        </Card>
        <Card>
          <CardHeader title="Account" />
          {[
            ['Status',   p.status],
            ['Phone',    p.ownerPhone || p.phone || '—'],
            ['City',     p.city || '—'],
            ['GST',      p.gstNumber || '—'],
            ['Plan',     p.planName || p.plan || 'FREE'],
            ['Commission', p.commissionRate ? `${p.commissionRate}%` : '—'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `0.5px solid #F0F1F8`, fontSize: 13 }}>
              <span style={{ color: CLR.text3 }}>{k}</span>
              <span style={{ fontWeight: 500 }}>{v || '—'}</span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ── VENDOR ORDERS ─────────────────────────────────────────────
export function VendorOrders() {
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [filter,  setFilter]  = useState('All');
  const [detail,  setDetail]  = useState(null);
  const { toast, ToastContainer } = useToast();

  const statuses = ['All', 'CONFIRMED', 'ASSIGNED_TO_DELIVERY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setOrders(unwrap(await vendorsAPI.myOrders({ pageSize: 100 }))); }
    catch (e) { setError(e?.response?.data?.message || 'Failed to load orders'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filter === 'All' ? orders : orders.filter(o => o.status === filter);

  const updateStatus = async (o, status) => {
    try { await ordersAPI.updateStatus(o.id || o.Id, status); toast(`→ ${status}`); load(); setDetail(null); }
    catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
  };

  const cols = [
    { header: 'Order',    render: r => <span style={{ color: CLR.blue, fontWeight: 500, cursor: 'pointer' }} onClick={() => setDetail(r)}>{r.id || r.orderId}</span> },
    { header: 'Customer', render: r => <div><div style={{ fontWeight: 500 }}>{r.customerName || r.user?.name || '—'}</div><div style={{ fontSize: 11, color: CLR.text3 }}>{r.customerPhone || ''}</div></div> },
    { header: 'Total',    render: r => <span style={{ fontWeight: 500 }}>₹{r.totalAmount || r.total || 0}</span> },
    { header: 'Payment',  render: r => <Badge color="blue">{r.paymentMethod || r.payment || '—'}</Badge> },
    { header: 'Delivery', render: r => r.deliveryBoyName ? <Badge color="blue">{r.deliveryBoyName}</Badge> : <Badge color="gray">Unassigned</Badge> },
    { header: 'Status',   render: r => <StatusBadge status={r.status} /> },
    { header: 'Date',     render: r => <span style={{ fontSize: 11, color: CLR.text3 }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}</span> },
    { header: '',         render: r => <Button size="sm" variant="ghost" onClick={() => setDetail(r)}>View</Button> },
  ];

  return (
    <div>
      <ToastContainer />
      <PageHeader title="My Orders" subtitle="GET /api/vendors/my/orders"
        action={<Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>} />
      <div style={{ marginBottom: 14 }}><FilterTabs tabs={statuses} active={filter} onChange={setFilter} /></div>
      {error && <ErrorState error={error} onRetry={load} />}
      {loading && <Spinner />}
      {!loading && !error && <Card><Table columns={cols} data={filtered} emptyText="No orders" /></Card>}

      <Modal open={!!detail} onClose={() => setDetail(null)} title={`Order #${detail?.id || detail?.orderId}`} width={520}>
        {detail && <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
            {[['Customer', detail.customerName || '—'], ['Phone', detail.customerPhone || '—'], ['Payment', detail.paymentMethod || '—'], ['Total', `₹${detail.totalAmount || detail.total || 0}`], ['Address', detail.deliveryAddress || detail.address || '—'], ['Delivery Boy', detail.deliveryBoyName || 'Unassigned']].map(([k, v]) => (
              <div key={k} style={{ background: '#F8F9FD', borderRadius: 8, padding: '8px 10px' }}>
                <div style={{ fontSize: 10, color: CLR.text3, marginBottom: 2 }}>{k}</div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 8 }}>Update Status</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['CONFIRMED', 'ASSIGNED_TO_DELIVERY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'].map(s => (
              <Button key={s} size="sm" variant={detail.status === s ? 'primary' : 'default'} onClick={() => updateStatus(detail, s)}>{s.replace(/_/g, ' ')}</Button>
            ))}
          </div>
        </>}
      </Modal>
    </div>
  );
}

// ── VENDOR PRODUCTS ───────────────────────────────────────────
export function VendorProducts() {
  return <ProductsPage vendorMode={true} />;
}

// ── VENDOR OFFERS ─────────────────────────────────────────────
export function VendorOffers() {
  const [offers,   setOffers]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem,  setEditItem]  = useState(null);
  const [form,     setForm]     = useState({});
  const [saving,   setSaving]   = useState(false);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setOffers(unwrap(await offersAPI.list())); }
    catch (e) { setError(e?.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = k => v => setForm(p => ({ ...p, [k]: typeof v === 'object' && v?.target ? v.target.value : v }));

  const openAdd = () => { setEditItem(null); setForm({ type: 'PERCENT', emoji: '🎉', color: '#E8420A', isActive: true }); setShowModal(true); };
  const openEdit = o => {
    setEditItem(o);
    setForm({ titleEn: o.titleEn || o.title || '', titleTe: o.titleTe || '', type: o.type || 'PERCENT', value: o.value || o.discount || '', minOrder: o.minOrder || '', maxDiscount: o.maxDiscount || '', validTill: o.validTill || '', emoji: o.emoji || '🎉', color: o.color || '#E8420A' });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.titleEn?.trim()) { toast('Title required', 'error'); return; }
    setSaving(true);
    try {
      const payload = { titleEn: form.titleEn.trim(), titleTe: form.titleTe || '', type: form.type || 'PERCENT', value: parseFloat(form.value || 0), minOrder: parseFloat(form.minOrder || 0), maxDiscount: parseFloat(form.maxDiscount || 0), validTill: form.validTill || '', emoji: form.emoji || '🎉', color: form.color || '#E8420A', isActive: true };
      if (editItem) { await offersAPI.update(editItem.id || editItem.Id, payload); toast('Offer updated ✓'); }
      else { await offersAPI.create(payload); toast('Offer created ✓ — POST /api/offers'); }
      setShowModal(false); setForm({}); setEditItem(null); load();
    } catch (e) { toast(e?.response?.data?.message || 'Save failed', 'error'); }
    finally { setSaving(false); }
  };

  const toggle   = async o => { try { await offersAPI.toggleActive(o.id || o.Id); load(); } catch { toast('Toggle failed', 'error'); } };
  const doDelete = async o => { try { await offersAPI.delete(o.id || o.Id); toast('Deleted'); load(); } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); } };

  return (
    <div>
      <ToastContainer />
      <PageHeader title="My Offers" subtitle="POST /api/offers — PRO plan required"
        action={<div style={{ display: 'flex', gap: 8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" onClick={openAdd}><i className="ti ti-plus" aria-hidden="true" /> Create Offer</Button></div>} />
      {error && <ErrorState error={error} onRetry={load} />}
      {loading && <Spinner />}
      {!loading && !error && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(270px,1fr))', gap: 12 }}>
          {offers.map(o => (
            <Card key={o.id || o.Id} style={{ opacity: o.isActive !== false ? 1 : 0.55 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: (o.color || '#E8420A') + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>{o.emoji || '🎉'}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{o.titleEn || o.title}</div>
                  <div style={{ fontSize: 11, color: CLR.text3, fontFamily: "'Noto Sans Telugu',system-ui" }}>{o.titleTe || ''}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
                <Badge color="gray">{o.type}</Badge>
                <span style={{ fontWeight: 500, color: o.color || CLR.orange }}>{o.type === 'PERCENT' ? `${o.value || o.discount}% OFF` : o.type === 'FLAT' ? `₹${o.value || o.discount} OFF` : 'FREE DEL'}</span>
                {o.minOrder ? <Badge color="gray">Min ₹{o.minOrder}</Badge> : null}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Button size="sm" variant="ghost" onClick={() => openEdit(o)}><i className="ti ti-edit" aria-hidden="true" /></Button>
                  <Button size="sm" variant="danger" onClick={() => doDelete(o)}><i className="ti ti-trash" aria-hidden="true" /></Button>
                </div>
                <Toggle checked={o.isActive !== false} onChange={() => toggle(o)} />
              </div>
            </Card>
          ))}
          {offers.length === 0 && <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 60, color: CLR.text3 }}>No offers yet. Create your first!</div>}
        </div>
      )}

      <Modal open={showModal} onClose={() => { setShowModal(false); setForm({}); setEditItem(null); }} title={editItem ? 'Edit Offer' : 'Create Offer'} width={520}>
        <Alert type="info">{editItem ? `PUT /api/offers/${editItem?.id}` : 'POST /api/offers'}</Alert>
        <EmojiPicker label="Emoji" value={form.emoji} onChange={v => setForm(p => ({ ...p, emoji: v }))} />
        <FormRow>
          <Input label="Title (EN) *" value={form.titleEn || ''} onChange={f('titleEn')} placeholder="Weekend Sale" />
          <TeluguInput label="Title (TE)" value={form.titleTe || ''} onChange={v => setForm(p => ({ ...p, titleTe: v }))} placeholder="వీకెండ్ సేల్" />
        </FormRow>
        <FormRow>
          <Select label="Type" value={form.type || 'PERCENT'} onChange={f('type')}>
            <option value="PERCENT">Percent Off</option>
            <option value="FLAT">Flat Off (₹)</option>
            <option value="FREE_DELIVERY">Free Delivery</option>
          </Select>
          <Input label="Value" type="number" value={form.value || ''} onChange={f('value')} placeholder="20" />
        </FormRow>
        <FormRow>
          <Input label="Min Order (₹)" type="number" value={form.minOrder || ''} onChange={f('minOrder')} />
          <Input label="Valid Till" type="date" value={form.validTill || ''} onChange={f('validTill')} />
        </FormRow>
        <ColorPicker label="Accent Colour" value={form.color} onChange={v => setForm(p => ({ ...p, color: v }))} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" style={{ flex: 1 }} onClick={save} loading={saving}>{editItem ? 'Update' : 'Create'}</Button>
          <Button style={{ flex: 1 }} onClick={() => { setShowModal(false); setForm({}); setEditItem(null); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ── VENDOR DELIVERY BOYS ──────────────────────────────────────
export function VendorDeliveryBoys() {
  const [list,    setList]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setList(unwrap(await deliveryAPI.list({ pageSize: 100 }))); }
    catch (e) { setError(e?.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const addDB = async () => {
    if (!form.name?.trim() || !form.phone?.trim()) { toast('Name and phone required', 'error'); return; }
    setSaving(true);
    try {
      await deliveryAPI.register({ name: form.name.trim(), phone: form.phone.replace(/\D/g, ''), vehicleType: form.vehicle || 'Bike', vehicleNumber: form.vehicleNumber || '', aadhaarNumber: form.aadhaar || '' });
      toast('Registered ✓'); setShowAdd(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <ToastContainer />
      <PageHeader title="My Delivery Boys" subtitle="GET /api/delivery-boys"
        action={<div style={{ display: 'flex', gap: 8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" size="sm" onClick={() => { setForm({}); setShowAdd(true); }}><i className="ti ti-plus" aria-hidden="true" /> Add</Button></div>} />
      {error && <ErrorState error={error} onRetry={load} />}
      {loading && <Spinner />}
      {!loading && !error && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 12 }}>
          {list.map(d => (
            <Card key={d.id || d.Id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#F8F9FD', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', flexShrink: 0 }}>
                  <i className="ti ti-bike" style={{ fontSize: 18, color: CLR.text2 }} aria-hidden="true" />
                  <span style={{ position: 'absolute', bottom: -1, right: -1, width: 12, height: 12, borderRadius: '50%', background: d.isOnline ? CLR.green : CLR.border2, border: '2px solid #fff' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{d.name || d.userName || '—'}</div>
                  <div style={{ fontSize: 11, color: CLR.text3 }}>{d.vehicleType || '—'} · {d.vehicleNumber || '—'}</div>
                </div>
                <StatusBadge status={d.status} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {[['⭐' + (d.rating || 0), 'Rating'], [d.totalDeliveries ?? d.deliveries ?? 0, 'Deliveries']].map(([v, l]) => (
                  <div key={l} style={{ background: '#F8F9FD', borderRadius: 7, padding: 6, textAlign: 'center' }}>
                    <div style={{ fontSize: 11, fontWeight: 500 }}>{v}</div>
                    <div style={{ fontSize: 9, color: CLR.text3 }}>{l}</div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
          {list.length === 0 && <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 60, color: CLR.text3 }}>No delivery boys yet</div>}
        </div>
      )}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setForm({}); }} title="Register Delivery Boy" width={460}>
        <Alert type="info">POST /api/delivery-boys/register</Alert>
        <FormRow>
          <Input label="Name *" value={form.name || ''} onChange={f('name')} placeholder="Suresh Kumar" />
          <Input label="Phone *" value={form.phone || ''} onChange={f('phone')} placeholder="9876543210" prefix="+91" />
        </FormRow>
        <FormRow>
          <Select label="Vehicle" value={form.vehicle || 'Bike'} onChange={f('vehicle')}>
            <option>Bike</option><option>Scooter</option><option>Cycle</option><option>Van</option>
          </Select>
          <Input label="Vehicle No." value={form.vehicleNumber || ''} onChange={f('vehicleNumber')} placeholder="TS09AB1234" />
        </FormRow>
        <Input label="Aadhaar No." value={form.aadhaar || ''} onChange={f('aadhaar')} placeholder="XXXX XXXX XXXX" />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" style={{ flex: 1 }} onClick={addDB} loading={saving}>Register</Button>
          <Button style={{ flex: 1 }} onClick={() => { setShowAdd(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ── VENDOR TEAM ───────────────────────────────────────────────
export function VendorTeam() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try { const r = await vendorsAPI.myProfile(); setMembers(unwrap(r.data?.users || r.data?.teamMembers || [])); }
    catch (_) {}
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const addMember = async () => {
    if (!form.phone?.trim()) { toast('Phone required', 'error'); return; }
    setSaving(true);
    try {
      await vendorsAPI.mapUser({ phone: form.phone.replace(/\D/g, ''), role: form.role || 'Manager' });
      toast('Member added ✓ — POST /api/vendors/my/users');
      setShowAdd(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  const removeMember = async m => {
    try { await vendorsAPI.removeUser(m.id || m.userId); toast('Removed'); load(); }
    catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
  };

  const cols = [
    { header: 'Member', render: r => <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={{ width: 28, height: 28, borderRadius: '50%', background: CLR.orangeL, color: CLR.orange, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 500 }}>{(r.name || r.Name || '?')[0]}</div><div><div style={{ fontWeight: 500 }}>{r.name || r.Name || '—'}</div><div style={{ fontSize: 11, color: CLR.text3 }}>{r.phone || ''}</div></div></div> },
    { header: 'Role',   render: r => <Badge color={r.role === 'Owner' ? 'orange' : 'gray'}>{r.role || '—'}</Badge> },
    { header: 'Status', render: r => <StatusBadge status={r.isActive !== false ? 'ACTIVE' : 'INACTIVE'} /> },
    { header: '',       render: r => r.role !== 'Owner' && <Button size="sm" variant="danger" onClick={() => removeMember(r)}>Remove</Button> },
  ];

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Team Members" subtitle="POST /api/vendors/my/users"
        action={<div style={{ display: 'flex', gap: 8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" size="sm" onClick={() => { setForm({ role: 'Manager' }); setShowAdd(true); }}><i className="ti ti-plus" aria-hidden="true" /> Add Member</Button></div>} />
      <Alert type="info">Team members can log in to the vendor portal and manage orders, products and offers.</Alert>
      {loading && <Spinner />}
      {!loading && <Card><Table columns={cols} data={members} emptyText="No team members yet" /></Card>}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setForm({}); }} title="Add Team Member" width={440}>
        <Alert type="info">User must already have a Babai Bazaar account (matched by phone number)</Alert>
        <Input label="Phone *" value={form.phone || ''} onChange={f('phone')} placeholder="9876543210" prefix="+91" />
        <Select label="Role" value={form.role || 'Manager'} onChange={f('role')}>
          <option value="Manager">Manager</option>
          <option value="Operator">Operator</option>
          <option value="Delivery Supervisor">Delivery Supervisor</option>
        </Select>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" style={{ flex: 1 }} onClick={addMember} loading={saving}>Add Member</Button>
          <Button style={{ flex: 1 }} onClick={() => { setShowAdd(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ── VENDOR PAYOUTS ────────────────────────────────────────────
export function VendorPayouts() {
  const [payouts,  setPayouts]  = useState([]);
  const [profile,  setProfile]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const pRes = await vendorsAPI.myProfile();
      setProfile(pRes.data);
      const id = pRes.data?.id || pRes.data?.Id;
      if (id) { const payRes = await vendorsAPI.payouts(id); setPayouts(unwrap(payRes)); }
    } catch (e) { setError(e?.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const cols = [
    { header: 'Txn ID',      render: r => <span style={{ fontFamily: 'monospace', fontWeight: 500 }}>{r.id || r.transactionId || '—'}</span> },
    { header: 'Gross',       render: r => <span>₹{Number(r.grossAmount || r.gross || 0).toLocaleString('en-IN')}</span> },
    { header: 'Commission',  render: r => <span style={{ color: CLR.red }}>-₹{Number(r.commission || 0).toLocaleString('en-IN')}</span> },
    { header: 'Net Payout',  render: r => <span style={{ fontWeight: 500, color: CLR.green }}>₹{Number(r.netAmount || r.net || 0).toLocaleString('en-IN')}</span> },
    { header: 'Date',        render: r => <span style={{ fontSize: 11, color: CLR.text3 }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}</span> },
    { header: 'Status',      render: r => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Payouts" subtitle={`GET /api/vendors/${profile?.id}/payouts`}
        action={<Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>} />
      {error && <ErrorState error={error} onRetry={load} />}
      {loading && <Spinner />}
      {!loading && !error && <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 16 }}>
          <StatCard label="Total Earned"    value={profile?.revenue ? `₹${Number(profile.revenue).toLocaleString('en-IN')}` : '—'} icon="ti-currency-rupee" iconBg={CLR.greenL}  iconColor={CLR.green}  />
          <StatCard label="Commission Rate" value={profile?.commissionRate ? `${profile.commissionRate}%` : '—'}                    icon="ti-percent"        iconBg={CLR.purpleL} iconColor={CLR.purple} />
          <StatCard label="Pending"         value={payouts.filter(p => p.status === 'PENDING').length > 0 ? `₹${Number(payouts.find(p => p.status === 'PENDING')?.netAmount || 0).toLocaleString('en-IN')}` : '₹0'} icon="ti-clock" iconBg={CLR.amberL} iconColor={CLR.amber} />
        </div>
        <Card><Table columns={cols} data={payouts} emptyText="No payout records yet" /></Card>
      </>}
    </div>
  );
}

// ── VENDOR SUBSCRIPTION ───────────────────────────────────────
export function VendorSubscription() {
  const [plans,   setPlans]   = useState([]);
  const [current, setCurrent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [subbing, setSubbing] = useState(null);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [pRes, cRes] = await Promise.allSettled([plansAPI.list(), plansAPI.myPlan()]);
      if (pRes.status === 'fulfilled') setPlans(unwrap(pRes.value));
      if (cRes.status === 'fulfilled') setCurrent(cRes.value.data);
    } catch (e) { setError(e?.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const subscribe = async plan => {
    setSubbing(plan.id || plan.Id);
    try { await plansAPI.subscribe({ planId: plan.id || plan.Id }); toast(`Subscribed to ${plan.name} ✓`); load(); }
    catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setSubbing(null); }
  };

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Subscription" subtitle="POST /api/vendor-plans/subscribe"
        action={<Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>} />
      {current && <Alert type="success">Current plan: <strong>{current.name || current.planName}</strong> — ₹{current.price || 0}/month</Alert>}
      {error && <ErrorState error={error} onRetry={load} />}
      {loading && <Spinner />}
      {!loading && !error && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 12 }}>
          {plans.map(p => {
            const isCurrent = current?.planId === (p.id || p.Id) || current?.code === p.code;
            return (
              <Card key={p.id || p.Id} style={{ border: isCurrent ? `2px solid ${p.color || CLR.orange}` : `0.5px solid ${CLR.border}` }}>
                {isCurrent && <div style={{ background: CLR.orangeL, color: CLR.orangeD, fontSize: 10, fontWeight: 500, padding: '3px 10px', borderRadius: 8, marginBottom: 10, display: 'inline-block' }}>Current Plan</div>}
                <div style={{ fontSize: 26, marginBottom: 6 }}>{p.emoji || '📦'}</div>
                <div style={{ fontSize: 15, fontWeight: 500, color: p.color || CLR.blue, marginBottom: 4 }}>{p.name}</div>
                <div style={{ fontSize: 13, color: CLR.text3, marginBottom: 8 }}>{p.description}</div>
                <div style={{ fontSize: 22, fontWeight: 500, marginBottom: 12 }}>
                  {p.price === 0 ? 'Free' : `₹${Number(p.price).toLocaleString()}`}
                  {p.price > 0 && <span style={{ fontSize: 12, color: CLR.text3, fontWeight: 400 }}>/mo</span>}
                </div>
                {[
                  `${p.commissionPct || p.commission || '?'}% commission`,
                  `${p.maxProducts === 99999 || p.maxProducts === 9999 ? 'Unlimited' : (p.maxProducts || '?')} products`,
                  `${p.maxDeliveryBoys || '?'} delivery boys`,
                  p.canCreateOffers ? '✓ Create offers' : '✗ No offers',
                  p.analyticsDashboard ? '✓ Analytics' : '✗ Basic stats',
                ].map(feat => (
                  <div key={feat} style={{ fontSize: 12, color: CLR.text2, padding: '4px 0', display: 'flex', gap: 6 }}>
                    <i className="ti ti-check" style={{ color: p.color || CLR.blue, fontSize: 12 }} aria-hidden="true" /> {feat}
                  </div>
                ))}
                <Button variant={isCurrent ? 'default' : 'primary'} size="sm" style={{ width: '100%', marginTop: 12 }}
                  disabled={isCurrent || subbing === (p.id || p.Id)}
                  onClick={() => !isCurrent && subscribe(p)}>
                  {isCurrent ? 'Current plan' : subbing === (p.id || p.Id) ? 'Subscribing…' : `Switch to ${p.name}`}
                </Button>
              </Card>
            );
          })}
          {plans.length === 0 && <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 60, color: CLR.text3 }}>No plans available</div>}
        </div>
      )}
    </div>
  );
}

// ── VENDOR PROFILE ────────────────────────────────────────────
export function VendorProfile() {
  const [profile, setProfile] = useState({});
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [saving,  setSaving]  = useState(false);
  const [form,    setForm]    = useState({});
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await vendorsAPI.myProfile();
      const d = res.data || {};
      setProfile(d);
      setForm({ businessName: d.businessName || '', businessType: d.businessType || 'Grocery', city: d.city || '', pincode: d.pincode || '', gstNumber: d.gstNumber || '', fssaiNumber: d.fssaiNumber || '', operatingFrom: d.operatingFrom || '08:00', operatingTo: d.operatingTo || '22:00', logoUrl: d.logoUrl || d.logo || '', ownerName: d.ownerName || '', ownerPhone: d.ownerPhone || d.phone || '', email: d.email || '', description: d.description || '' });
    } catch (e) { setError(e?.response?.data?.message || 'Failed to load profile'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const save = async () => {
    setSaving(true);
    try { await vendorsAPI.update(profile.id || profile.Id, form); toast('Profile saved ✓ — PUT /api/vendors/' + (profile.id || profile.Id)); load(); }
    catch (e) { toast(e?.response?.data?.message || 'Save failed', 'error'); }
    finally { setSaving(false); }
  };

  if (loading) return <Spinner />;
  if (error)   return <ErrorState error={error} onRetry={load} />;

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Business Profile" subtitle={`PUT /api/vendors/${profile.id || profile.Id}`}
        action={<Button variant="primary" onClick={save} loading={saving}><i className="ti ti-check" aria-hidden="true" /> Save All</Button>} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <Card>
          <CardHeader title="Business Info" />
          <ImageUpload label="Logo" folder="logos" value={form.logoUrl} onUpload={url => setForm(p => ({ ...p, logoUrl: url }))} />
          <Input label="Business Name" value={form.businessName} onChange={f('businessName')} />
          <Select label="Business Type" value={form.businessType} onChange={f('businessType')}>
            <option>Grocery</option><option>Food</option><option>Pharmacy</option><option>Services</option><option>Beauty</option>
          </Select>
          <Textarea label="Description" value={form.description} onChange={f('description')} rows={2} />
        </Card>
        <Card>
          <CardHeader title="Contact & Location" />
          <Input label="Owner Name" value={form.ownerName} onChange={f('ownerName')} />
          <Input label="Phone" value={form.ownerPhone} onChange={f('ownerPhone')} />
          <Input label="Email" type="email" value={form.email} onChange={f('email')} />
          <FormRow>
            <Input label="City" value={form.city} onChange={f('city')} />
            <Input label="Pincode" value={form.pincode} onChange={f('pincode')} />
          </FormRow>
        </Card>
        <Card>
          <CardHeader title="Operating Hours" />
          <Alert type="info">These control when customers can place orders from your store.</Alert>
          <FormRow>
            <Input label="Opens At" type="time" value={form.operatingFrom} onChange={f('operatingFrom')} />
            <Input label="Closes At" type="time" value={form.operatingTo} onChange={f('operatingTo')} />
          </FormRow>
        </Card>
        <Card>
          <CardHeader title="Compliance" />
          <Input label="GST Number" value={form.gstNumber} onChange={f('gstNumber')} placeholder="29XXXXX" />
          <Input label="FSSAI Number" value={form.fssaiNumber} onChange={f('fssaiNumber')} placeholder="12345678" />
          {[['Status', profile.status], ['Plan', profile.planName || profile.plan || '—'], ['Rating', profile.rating ? `⭐ ${profile.rating}` : '—'], ['Orders', profile.totalOrders ?? '—']].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: `0.5px solid #F0F1F8`, fontSize: 12 }}>
              <span style={{ color: CLR.text3 }}>{k}</span><span style={{ fontWeight: 500 }}>{v || '—'}</span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ── VENDOR BANK ───────────────────────────────────────────────
export function VendorBank() {
  const [form,   setForm]   = useState({});
  const [saving, setSaving] = useState(false);
  const { toast, ToastContainer } = useToast();

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const save = async () => {
    if (!form.accountNumber?.trim() || !form.ifsc?.trim()) { toast('Account number and IFSC required', 'error'); return; }
    setSaving(true);
    try {
      await vendorsAPI.bank({ accountHolderName: form.holderName, accountNumber: form.accountNumber, ifscCode: form.ifsc, bankName: form.bankName, branch: form.branch, upiId: form.upiId });
      toast('Bank details saved ✓ — PUT /api/vendors/my/bank');
    } catch (e) { toast(e?.response?.data?.message || 'Save failed', 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Bank Details" subtitle="PUT /api/vendors/my/bank — used for weekly payouts" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <Card>
          <CardHeader title="Bank Account" />
          <Alert type="warning">Bank details are encrypted and used only for payout processing.</Alert>
          <Input label="Account Holder Name *" value={form.holderName || ''} onChange={f('holderName')} placeholder="Anita Reddy" />
          <Input label="Account Number *" value={form.accountNumber || ''} onChange={f('accountNumber')} placeholder="XXXXXXXXXXXX" />
          <Input label="IFSC Code *" value={form.ifsc || ''} onChange={f('ifsc')} placeholder="SBIN0001234" />
          <FormRow>
            <Input label="Bank Name" value={form.bankName || ''} onChange={f('bankName')} placeholder="State Bank of India" />
            <Input label="Branch" value={form.branch || ''} onChange={f('branch')} placeholder="Banjara Hills" />
          </FormRow>
          <Button variant="primary" style={{ width: '100%' }} onClick={save} loading={saving}>Save Bank Details</Button>
        </Card>
        <Card>
          <CardHeader title="UPI (optional)" />
          <Input label="UPI ID" value={form.upiId || ''} onChange={f('upiId')} placeholder="vendor@upi" />
          <Button variant="primary" style={{ width: '100%' }} onClick={save} loading={saving}>Save UPI</Button>
          <div style={{ marginTop: 16, padding: '12px 14px', background: '#F8F9FD', borderRadius: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>
              <i className="ti ti-info-circle" style={{ marginRight: 6 }} aria-hidden="true" />Payout Schedule
            </div>
            {[['Frequency', 'Every Monday'], ['Deduction', 'Platform commission per plan'], ['Min Payout', '₹500'], ['Processing', '1–2 business days']].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '5px 0', borderBottom: `0.5px solid ${CLR.border}` }}>
                <span style={{ color: CLR.text3 }}>{k}</span><span style={{ fontWeight: 500 }}>{v}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

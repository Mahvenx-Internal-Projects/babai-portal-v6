import React, { useState, useEffect, useCallback } from 'react';
import { ordersAPI, servicesAPI, packsAPI, vendorsAPI, usersAPI, deliveryAPI, spAPI, plansAPI, unwrap } from '../../api';
import {
  Card, CardHeader, Table, StatusBadge, Badge, Button, FilterTabs, SearchBox,
  Modal, Input, Select, FormRow, Textarea, ImageUpload, EmojiPicker, TeluguInput,
  Toggle, useToast, Alert, Spinner, ErrorState, ConfirmDialog, CLR
} from '../../components/ui';
import { PageHeader } from '../../components/layout';
import { translateToTelugu } from "../../utils/translate";

// ── ORDERS ────────────────────────────────────────────────────
export function OrdersPage() {
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [filter,  setFilter]  = useState('All');
  const [search,  setSearch]  = useState('');
  const [detail,  setDetail]  = useState(null);
  const { toast, ToastContainer } = useToast();

  const statuses = ['All','CONFIRMED','ASSIGNED_TO_DELIVERY','OUT_FOR_DELIVERY','DELIVERED','CANCELLED'];

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setOrders(unwrap(await ordersAPI.list({ pageSize:100 }))); }
    catch (e) { setError(e?.response?.data?.message||'GET /api/orders failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = orders.filter(o => {
    const matchF = filter==='All' || o.status===filter;
    const matchS = !search || (o.customerName||o.user?.name||'').toLowerCase().includes(search.toLowerCase()) || String(o.id||'').includes(search);
    return matchF && matchS;
  });

  const updateStatus = async (o, status) => {
    try { await ordersAPI.updateStatus(o.id||o.Id, status); toast(`→ ${status}`); load(); setDetail(null); }
    catch (e) { toast(e?.response?.data?.message||'Update failed','error'); }
  };

  const cols = [
    { header:'Order', render:r=><span style={{ color:CLR.blue, fontWeight:500, cursor:'pointer' }} onClick={() => setDetail(r)}>{r.id||r.orderId}</span> },
    { header:'Customer', render:r=><div><div style={{ fontWeight:500 }}>{r.customerName||r.user?.name||'—'}</div><div style={{ fontSize:11, color:CLR.text3 }}>{r.customerPhone||r.user?.phone||''}</div></div> },
    { header:'Vendor',  render:r=><span style={{ fontSize:12 }}>{r.vendorName||r.vendor?.businessName||'—'}</span> },
    { header:'Total',   render:r=><span style={{ fontWeight:500 }}>₹{r.totalAmount||r.total||0}</span> },
    { header:'Payment', render:r=><Badge color="blue">{r.paymentMethod||r.payment||'—'}</Badge> },
    { header:'Status',  render:r=><StatusBadge status={r.status} /> },
    { header:'Date',    render:r=><span style={{ fontSize:11, color:CLR.text3 }}>{r.createdAt?new Date(r.createdAt).toLocaleDateString('en-IN'):'—'}</span> },
    { header:'',        render:r=><Button size="sm" variant="ghost" onClick={() => setDetail(r)}>View</Button> },
  ];

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Orders" subtitle={`${orders.length} orders — GET /api/orders`}
        action={<div style={{ display:'flex', gap:8 }}><SearchBox value={search} onChange={setSearch} /><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button></div>} />
      <div style={{ marginBottom:14 }}><FilterTabs tabs={statuses} active={filter} onChange={setFilter} /></div>
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&<Card><Table columns={cols} data={filtered} emptyText="No orders found" /></Card>}

      <Modal open={!!detail} onClose={() => setDetail(null)} title={`Order #${detail?.id||detail?.orderId}`} width={540}>
        {detail && <>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:14 }}>
            {[['Customer',detail.customerName||'—'],['Phone',detail.customerPhone||'—'],['Vendor',detail.vendorName||'—'],['Payment',detail.paymentMethod||'—'],['Total',`₹${detail.totalAmount||detail.total||0}`],['Address',detail.deliveryAddress||detail.address||'—'],['Status',detail.status||'—'],['Date',detail.createdAt?new Date(detail.createdAt).toLocaleString('en-IN'):'—']].map(([k,v]) => (
              <div key={k} style={{ background:'#F8F9FD', borderRadius:8, padding:'8px 10px' }}>
                <div style={{ fontSize:10, color:CLR.text3, marginBottom:2 }}>{k}</div>
                <div style={{ fontSize:13, fontWeight:500 }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize:12, fontWeight:500, marginBottom:8 }}>Update Status</div>
          <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
            {['CONFIRMED','ASSIGNED_TO_DELIVERY','OUT_FOR_DELIVERY','DELIVERED','CANCELLED'].map(s => (
              <Button key={s} size="sm" variant={detail.status===s?'primary':'default'} onClick={() => updateStatus(detail,s)}>{s.replace(/_/g,' ')}</Button>
            ))}
          </div>
        </>}
      </Modal>
    </div>
  );
}

// ── BOOKINGS ──────────────────────────────────────────────────
export function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [sps,      setSps]      = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [filter,   setFilter]   = useState('All');
  const [detail,   setDetail]   = useState(null);
  const [allocModal, setAllocModal] = useState(false);
  const [allocForm,  setAllocForm]  = useState({});
  const { toast, ToastContainer } = useToast();

  const statuses = ['All','CONFIRMED','ASSIGNED','IN_PROGRESS','COMPLETED','CANCELLED'];

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [bRes, spRes] = await Promise.allSettled([
        servicesAPI.bookings({ pageSize:100 }),
        spAPI.list({ status:'ACTIVE', pageSize:100 }),
      ]);
      if (bRes.status==='fulfilled') setBookings(unwrap(bRes.value));
      if (spRes.status==='fulfilled') setSps(unwrap(spRes.value));
      if (bRes.status==='rejected') setError(bRes.reason?.response?.data?.message||'Failed');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = filter==='All' ? bookings : bookings.filter(b => b.status===filter);

  const updateStatus = async (b, status) => {
    try { await servicesAPI.updateStatus(b.id||b.Id, status); toast(`→ ${status}`); load(); setDetail(null); }
    catch (e) { toast(e?.response?.data?.message||'Update failed','error'); }
  };

  const allocate = async () => {
    if (!allocForm.bookingId || !allocForm.spId) { toast('Select booking and service person','error'); return; }
    try {
      await spAPI.allocate({ bookingId:parseInt(allocForm.bookingId), servicePersonId:parseInt(allocForm.spId) });
      toast('Service person allocated ✓'); setAllocModal(false); setAllocForm({}); load();
    } catch (e) { toast(e?.response?.data?.message||'Allocation failed','error'); }
  };

  const cols = [
    { header:'#', render:r=><span style={{ color:CLR.purple, fontWeight:500, cursor:'pointer' }} onClick={() => setDetail(r)}>{r.id||r.bookingId}</span> },
    { header:'Service', render:r=><span style={{ fontSize:12 }}>{r.serviceName||r.service?.name||'—'}</span> },
    { header:'Customer', render:r=><div><div style={{ fontWeight:500 }}>{r.customerName||r.user?.name||'—'}</div><div style={{ fontSize:11, color:CLR.text3 }}>{r.customerPhone||''}</div></div> },
    { header:'Pro', render:r=>r.professionalName||r.professional?.name ? <Badge color="green">{r.professionalName||r.professional?.name}</Badge> : <Badge color="gray">Unassigned</Badge> },
    { header:'Slot', render:r=><span style={{ fontSize:11, color:CLR.text2 }}>{r.scheduledDate?new Date(r.scheduledDate).toLocaleDateString('en-IN'):'—'} {r.timeSlot||''}</span> },
    { header:'Amt', render:r=><span style={{ fontWeight:500 }}>₹{r.amount||r.totalAmount||0}</span> },
    { header:'Status', render:r=><StatusBadge status={r.status} /> },
    { header:'', render:r=>(
      <div style={{ display:'flex', gap:4 }}>
        <Button size="sm" variant="ghost" onClick={() => setDetail(r)}>View</Button>
        {r.status==='CONFIRMED' && <Button size="sm" variant="info" onClick={() => { setAllocForm({ bookingId:r.id||r.Id }); setAllocModal(true); }}>Assign</Button>}
      </div>
    )},
  ];

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Service Bookings" subtitle={`${bookings.length} bookings`}
        action={<div style={{ display:'flex', gap:8 }}><Button variant="primary" size="sm" onClick={() => setAllocModal(true)}><i className="ti ti-user-check" aria-hidden="true" /> Allocate SP</Button><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button></div>} />
      <div style={{ marginBottom:14 }}><FilterTabs tabs={statuses} active={filter} onChange={setFilter} /></div>
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&<Card><Table columns={cols} data={filtered} emptyText="No bookings" /></Card>}

      <Modal open={!!detail} onClose={() => setDetail(null)} title={`Booking #${detail?.id}`} width={540}>
        {detail && <>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:14 }}>
            {[['Service',detail.serviceName||'—'],['Customer',detail.customerName||'—'],['Phone',detail.customerPhone||'—'],['Professional',detail.professionalName||'Unassigned'],['Amount',`₹${detail.amount||0}`],['OTP',detail.otp||'—'],['Address',detail.address||'—'],['Status',detail.status||'—']].map(([k,v]) => (
              <div key={k} style={{ background:'#F8F9FD', borderRadius:8, padding:'8px 10px' }}>
                <div style={{ fontSize:10, color:CLR.text3, marginBottom:2 }}>{k}</div>
                <div style={{ fontSize:13, fontWeight:500 }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize:12, fontWeight:500, marginBottom:8 }}>Update Status</div>
          <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
            {['CONFIRMED','ASSIGNED','IN_PROGRESS','COMPLETED','CANCELLED','RESCHEDULED'].map(s => (
              <Button key={s} size="sm" variant={detail.status===s?'primary':'default'} onClick={() => updateStatus(detail,s)}>{s.replace(/_/g,' ')}</Button>
            ))}
          </div>
        </>}
      </Modal>

      <Modal open={allocModal} onClose={() => { setAllocModal(false); setAllocForm({}); }} title="Allocate Service Person" width={460}>
        <Alert type="info">POST /api/service-persons/allocate</Alert>
        <Select label="Booking *" value={allocForm.bookingId||''} onChange={e => setAllocForm(p => ({ ...p, bookingId:e.target.value }))}>
          <option value="">Select confirmed booking</option>
          {bookings.filter(b => b.status==='CONFIRMED').map(b => <option key={b.id||b.Id} value={b.id||b.Id}>{b.id} — {b.serviceName||'—'} ({b.customerName||'—'})</option>)}
        </Select>
        <Select label="Service Person *" value={allocForm.spId||''} onChange={e => setAllocForm(p => ({ ...p, spId:e.target.value }))}>
          <option value="">Select professional</option>
          {sps.map(s => <option key={s.id||s.Id} value={s.id||s.Id}>{s.name||s.userName} — {(s.skills||[]).join(', ')}</option>)}
        </Select>
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={allocate}>Allocate</Button>
          <Button style={{ flex:1 }} onClick={() => setAllocModal(false)}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ── SERVICES ──────────────────────────────────────────────────
export function ServicesPage() {
  const [services, setServices] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [showModal,setShowModal]= useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form,     setForm]     = useState({});
  const [saving,   setSaving]   = useState(false);
  const [confirm,  setConfirm]  = useState(null);
  const { toast, ToastContainer } = useToast();

const load = useCallback(async () => {

  setLoading(true);
  setError("");

  try {
    const res = await servicesAPI.list();

    const data = res?.data?.items || res?.items || [];

    setServices(data);
  } catch (e) {

    setError(e?.response?.data?.message || "Failed");
  } finally {
    setLoading(false);
  }
}, []);
useEffect(() => {
  load();
}, [load]);

  const f = k => v => setForm(p => ({ ...p, [k]: typeof v==='object'&&v?.target ? v.target.value : v }));
  const handleNameEnChange = async (e) => {
  const value = e.target.value;

  setForm(p => ({
    ...p,
    nameEn: value
  }));

  if (!value.trim()) {
    setForm(p => ({
      ...p,
      nameTe: ""
    }));
    return;
  }

  const telugu = await translateToTelugu(value);

  setForm(p => ({
    ...p,
    nameTe: telugu
  }));
};
  const openAdd  = () => { setEditItem(null); setForm({ emoji:'🔧', isActive:true }); setShowModal(true); };
 const openEdit = s => {
  setEditItem(s);

  setForm({
    nameEn: s.nameEn || s.NameEn || '',
    nameTe: s.nameTe || s.NameTe || '',

    emoji: s.emoji || s.Emoji || '🔧',

    price: s.price ?? s.Price ?? '',
    mrp: s.mrp ?? s.Mrp ?? '',

    category: s.category ?? s.Category ?? '',

    duration:
      s.duration ??
      s.Duration ??
      s.durationLabel ??
      s.DurationLabel ??
      '',

    description:
      s.description ??
      s.Description ??
      '',

    imageUrl:
      s.imageUrl ??
      s.ImageUrl ??
      '',

    isActive:
      s.isActive ??
      s.IsActive ??
      true,
  });

  setShowModal(true);
};

  const save = async () => {
    if (!form.nameEn?.trim()) { toast('Name required','error'); return; }
    if (!form.price) { toast('Price required','error'); return; }
    setSaving(true);
    try {
      const payload = { nameEn:form.nameEn.trim(), nameTe:form.nameTe||'', emoji:form.emoji||'🔧', price:parseFloat(form.price), mrp:parseFloat(form.mrp||form.price), category:form.category||'', durationLabel:form.duration||'', description:form.description||'', imageUrl:form.imageUrl||'', isActive:form.isActive!==false };
      if (editItem) { await servicesAPI.update(editItem.id||editItem.Id, payload); toast('Updated ✓'); }
      else { await servicesAPI.create(payload); toast('Created ✓'); }
      setShowModal(false); setForm({}); setEditItem(null); load();
    } catch (e) { toast(e?.response?.data?.message||'Save failed','error'); }
    finally { setSaving(false); }
  };

  const doDelete = async s => {
    try { await servicesAPI.delete(s.id||s.Id); toast('Deleted'); load(); }
    catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
    setConfirm(null);
  };

  const toggle = async s => {
    try { await servicesAPI.toggleActive(s.id||s.Id); toast('Status updated'); load(); }
    catch (e) { toast('Toggle failed','error'); }
  };

  const cols = [
    {
  header:'',
  render:r => (
    (r.ImageUrl || r.imageUrl)
      ? (
          <img
            src={r.ImageUrl || r.imageUrl}
            alt=""
            style={{
              width:40,
              height:40,
              borderRadius:8,
              objectFit:'cover'
            }}
          />
        )
      : (
          <span style={{ fontSize:26 }}>
            {r.Emoji || r.emoji || '🔧'}
          </span>
        )
  )
},
    {
  header:'Service',
  render:r=><div>
    <div style={{ fontWeight:500 }}>
      {r.NameEn || r.nameEn || r.name}
    </div>
    <div
      style={{
        fontSize:11,
        color:CLR.text3,
        fontFamily:"'Noto Sans Telugu',system-ui"
      }}
    >
      {r.NameTe || r.nameTe || ''}
    </div>
  </div>
},
    { header:'Category', render:r=><Badge color="blue">
  {r.Category || r.category || r.cat || '—'}
</Badge> },
    { header:'Price', render:r=><span>
  ₹{r.Price ?? r.price}
</span> },
    { header:'MRP',render:r=><span>
  ₹{r.Mrp ?? r.mrp}
</span> },
    { header:'Duration', render:r=><span>
  {r.DurationLabel || r.durationLabel || r.duration || '—'}
</span> },
    { header:'Active', render:r=><Toggle checked={(r.IsActive ?? r.isActive) !== false} onChange={() => toggle(r)} /> },
    { header:'', render:r=>(
      <div style={{ display:'flex', gap:4 }}>
        <Button size="sm" variant="ghost" onClick={() => openEdit(r)}><i className="ti ti-edit" aria-hidden="true" /></Button>
        <Button size="sm" variant="danger" onClick={() => setConfirm(r)}><i className="ti ti-trash" aria-hidden="true" /></Button>
      </div>
    )},
  ];

  return (
    <div>
      <ToastContainer />
      <ConfirmDialog open={!!confirm} title="Delete Service" message={`Delete "${confirm?.nameEn||confirm?.name}"?`} danger onConfirm={() => doDelete(confirm)} onCancel={() => setConfirm(null)} />
      <PageHeader title="Services" subtitle={`${services.length} services — GET /api/services`}
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" onClick={openAdd}><i className="ti ti-plus" aria-hidden="true" /> Add Service</Button></div>} />
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&<Card><Table columns={cols} data={services} emptyText="No services" /></Card>}

      <Modal open={showModal} onClose={() => { setShowModal(false); setForm({}); setEditItem(null); }} title={editItem?`Edit — ${editItem.nameEn||editItem.name}`:'Add Service'} width={560}>
        <Alert type="info">{editItem?`PUT /api/services/${editItem?.id}`:'POST /api/services'}</Alert>
        <ImageUpload label="Service Image" folder="services" value={form.imageUrl} onUpload={url => setForm(p => ({ ...p, imageUrl:url }))} />
        <EmojiPicker label="Emoji" value={form.emoji} onChange={v => setForm(p => ({ ...p, emoji:v }))} />
        <FormRow>
          <Input label="Name (EN) *" value={form.nameEn||''}   onChange={handleNameEnChange}placeholder="Full Home Deep Clean" />
          <TeluguInput label="Name (TE)" value={form.nameTe||''} onChange={v => setForm(p => ({ ...p, nameTe:v }))} placeholder="పూర్తి ఇల్లు శుభ్రపరచడం" />
        </FormRow>
        <FormRow>
          <Input label="Price (₹) *" type="number" value={form.price||''} onChange={f('price')} placeholder="999" />
          <Input label="MRP (₹)" type="number" value={form.mrp||''} onChange={f('mrp')} placeholder="1399" />
        </FormRow>
        <FormRow>
          <Input label="Category" value={form.category||''} onChange={f('category')} placeholder="Cleaning / Plumbing / Electrician" />
          <Input label="Duration" value={form.duration||''} onChange={f('duration')} placeholder="4-5 hrs" />
        </FormRow>
        <Textarea label="Description" value={form.description||''} onChange={f('description')} rows={2} />
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
          <Toggle checked={form.isActive!==false} onChange={v => setForm(p => ({ ...p, isActive:v }))} />
          <span style={{ fontSize:13 }}>Active on app</span>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={save} loading={saving}>{editItem?'Update':'Add Service'}</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowModal(false); setForm({}); setEditItem(null); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ── VENDORS ───────────────────────────────────────────────────
export function VendorsPage() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [filter,  setFilter]  = useState('All');
  const [showAdd, setShowAdd] = useState(false);
  const [showUser,setShowUser]= useState(false);  // map user to vendor
  const [detail,  setDetail]  = useState(null);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const [confirm, setConfirm] = useState(null);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setVendors(unwrap(await vendorsAPI.list({ pageSize:200 }))); }
    catch (e) { setError(e?.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const tabs = ['All','PENDING','APPROVED','SUSPENDED'];
  const filtered = filter==='All' ? vendors : vendors.filter(v => v.status===filter);
  const f = k => v => setForm(p => ({ ...p, [k]: typeof v==='object'&&v?.target ? v.target.value : v }));

  const approve = async v => {
    try { await vendorsAPI.approve(v.id||v.Id); toast('Vendor approved ✓'); load(); setDetail(null); }
    catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
  };
  const suspend = async v => {
    try { await vendorsAPI.suspend(v.id||v.Id, 'Suspended by admin'); toast('Suspended'); load(); setDetail(null); }
    catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
    setConfirm(null);
  };

  const addVendor = async () => {
    if (!form.businessName?.trim() || !form.phone?.trim()) { toast('Business name and phone required','error'); return; }
    setSaving(true);
    try {
      await vendorsAPI.register({ businessName:form.businessName.trim(), businessType:form.businessType||'Grocery', phone:form.phone.replace(/\D/g,''), city:form.city||'', pincode:form.pincode||'', gstNumber:form.gstNumber||'', fssaiNumber:form.fssaiNumber||'' });
      toast('Vendor registered ✓ — POST /api/vendors/register'); setShowAdd(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message||'Registration failed','error'); }
    finally { setSaving(false); }
  };

  // Create a new user AND map them to vendor
  const mapUserToVendor = async () => {
    if (!form.phone?.trim()) { toast('Phone required','error'); return; }
    setSaving(true);
    try {
      await vendorsAPI.mapUser({ phone:form.phone.replace(/\D/g,''), role:form.role||'Manager' });
      toast('User mapped to vendor ✓ — POST /api/vendors/my/users'); setShowUser(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <ToastContainer />
      <ConfirmDialog open={!!confirm} title="Suspend Vendor" message={`Suspend "${confirm?.businessName}"?`} danger onConfirm={() => suspend(confirm)} onCancel={() => setConfirm(null)} />
      <PageHeader title="Vendors" subtitle={`${vendors.filter(v=>v.status==='PENDING').length} pending approval`}
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" size="sm" onClick={() => { setForm({}); setShowAdd(true); }}><i className="ti ti-plus" aria-hidden="true" /> Register Vendor</Button></div>} />

      <div style={{ marginBottom:14 }}><FilterTabs tabs={tabs} active={filter} onChange={setFilter} /></div>
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&(
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:12 }}>
          {filtered.map(v => (
            <Card key={v.id||v.Id}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}>
                <div>
                  <div style={{ fontWeight:500, fontSize:14 }}>{v.businessName}</div>
                  <div style={{ fontSize:12, color:CLR.text3 }}>{v.ownerPhone||v.phone||'—'}</div>
                </div>
                <StatusBadge status={v.status} />
              </div>
              <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:10 }}>
                <Badge color="blue">{v.businessType||'—'}</Badge>
                <Badge color="gray">{v.city||'—'}</Badge>
                {v.planName&&<Badge color="purple">{v.planName}</Badge>}
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:6, marginBottom:10 }}>
                {[['Orders',v.totalOrders||0],['Rating',v.rating?`⭐${v.rating}`:'—'],['Revenue',v.revenue?`₹${Number(v.revenue).toLocaleString('en-IN')}`:'—']].map(([l,val]) => (
                  <div key={l} style={{ background:'#F8F9FD', borderRadius:8, padding:'6px 8px', textAlign:'center' }}>
                    <div style={{ fontSize:12, fontWeight:500 }}>{val}</div>
                    <div style={{ fontSize:10, color:CLR.text3 }}>{l}</div>
                  </div>
                ))}
              </div>
              <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                {v.status==='PENDING'
                  ? <Button variant="success" size="sm" style={{ flex:1 }} onClick={() => approve(v)}><i className="ti ti-check" aria-hidden="true" /> Approve</Button>
                  : <Button size="sm" style={{ flex:1 }} onClick={() => setDetail(v)}>Details</Button>}
                {v.status==='PENDING' && <Button variant="danger" size="sm" onClick={() => suspend(v)}>Reject</Button>}
                {v.status==='APPROVED' && <Button variant="danger" size="sm" onClick={() => setConfirm(v)}>Suspend</Button>}
              </div>
            </Card>
          ))}
          {filtered.length===0&&!loading&&<div style={{ gridColumn:'1/-1', textAlign:'center', padding:60, color:CLR.text3 }}>No vendors in this category</div>}
        </div>
      )}

      {/* Detail */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.businessName||'Vendor Details'} width={520}>
        {detail && <>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:14 }}>
            {[['Business Type',detail.businessType],['Phone',detail.ownerPhone||detail.phone],['City',detail.city],['Pincode',detail.pincode],['GST',detail.gstNumber||'—'],['FSSAI',detail.fssaiNumber||'—'],['Plan',detail.planName||'—'],['Status',detail.status]].map(([k,v]) => (
              <div key={k} style={{ background:'#F8F9FD', borderRadius:8, padding:'8px 10px' }}>
                <div style={{ fontSize:10, color:CLR.text3, marginBottom:2 }}>{k}</div>
                <div style={{ fontSize:13, fontWeight:500 }}>{v||'—'}</div>
              </div>
            ))}
          </div>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            <Button size="sm" onClick={() => { setDetail(null); setShowUser(true); }}><i className="ti ti-user-plus" aria-hidden="true" /> Add Team Member</Button>
            <Button size="sm">View Orders</Button>
            <Button size="sm">Create Payout</Button>
          </div>
        </>}
      </Modal>

      {/* Register Vendor */}
      <Modal open={showAdd} onClose={() => { setShowAdd(false); setForm({}); }} title="Register Vendor" width={520}>
        <Alert type="info">POST /api/vendors/register — creates vendor account</Alert>
        <FormRow>
          <Input label="Business Name *" value={form.businessName||''} onChange={f('businessName')} placeholder="Fresh Greens Store" />
          <Select label="Business Type" value={form.businessType||'Grocery'} onChange={f('businessType')}>
            <option>Grocery</option><option>Food</option><option>Pharmacy</option><option>Services</option><option>Beauty</option>
          </Select>
        </FormRow>
        <FormRow>
          <Input label="Owner Phone *" value={form.phone||''} onChange={f('phone')} placeholder="9876543210" prefix="+91" />
          <Input label="City" value={form.city||''} onChange={f('city')} placeholder="Hyderabad" />
        </FormRow>
        <FormRow>
          <Input label="Pincode" value={form.pincode||''} onChange={f('pincode')} placeholder="500081" />
          <Input label="GST Number" value={form.gstNumber||''} onChange={f('gstNumber')} placeholder="29XXXXX" />
        </FormRow>
        <Input label="FSSAI Number" value={form.fssaiNumber||''} onChange={f('fssaiNumber')} placeholder="12345678" />
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={addVendor} loading={saving}>Register Vendor</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowAdd(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>

      {/* Map user to vendor (create new user) */}
      <Modal open={showUser} onClose={() => { setShowUser(false); setForm({}); }} title="Add Team Member to Vendor" width={460}>
        <Alert type="info">POST /api/vendors/my/users — maps an existing user to a vendor by phone number</Alert>
        <Input label="User Phone Number *" value={form.phone||''} onChange={f('phone')} placeholder="9876543210" prefix="+91" />
        <Select label="Role in Vendor" value={form.role||'Manager'} onChange={f('role')}>
          <option value="Manager">Manager</option>
          <option value="Operator">Operator</option>
          <option value="Delivery Supervisor">Delivery Supervisor</option>
        </Select>
        <Alert type="warning">The user must already have a Babai Bazaar account. They will be able to log in to the vendor portal.</Alert>
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={mapUserToVendor} loading={saving}>Add Team Member</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowUser(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ── USERS ─────────────────────────────────────────────────────
export function UsersPage() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [search,  setSearch]  = useState('');
  const { toast, ToastContainer } = useToast();

const load = useCallback(async () => {
  setLoading(true);
  setError('');

  try {
    const data = unwrap(await usersAPI.list({ pageSize: 200 }));

    const normalizedUsers = data.map(u => ({
      ...u,
      id: u.id ?? u.Id,
      name: u.name ?? u.Name,
      phone: u.phone ?? u.Phone,
      role: u.role ?? u.Role,
      language: u.language ?? u.Language,
      isActive: u.isActive ?? u.IsActive,
      createdAt: u.createdAt ?? u.CreatedAt,
      updatedAt: u.updatedAt ?? u.UpdatedAt,
      username: u.username ?? u.Username,
    }));

    setUsers(normalizedUsers);
  } catch (e) {
    setError(e?.response?.data?.message || 'Failed');
  } finally {
    setLoading(false);
  }
}, []);

useEffect(() => {
  load();
}, [load]);

  const filtered = users.filter(u =>
  (u.name || u.phone || '')
    .toLowerCase()
    .includes(search.toLowerCase())
);

  const toggleBlock = async u => {
    try {
      u.isActive!==false ? await usersAPI.block(u.id||u.Id) : await usersAPI.unblock(u.id||u.Id);
      toast(`User ${u.isActive!==false?'blocked':'unblocked'}`); load();
    } catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
  };

  const cols = [
    { header:'User', render:r=><div style={{ display:'flex', alignItems:'center', gap:8 }}><div style={{ width:28, height:28, borderRadius:'50%', background:CLR.orangeL, color:CLR.orange, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:500 }}>{(r.name||r.Name||'?')[0]}</div><div><div style={{ fontWeight:500 }}>{r.name||r.Name||'—'}</div><div style={{ fontSize:11, color:CLR.text3 }}>{r.email||''}</div></div></div> },
    { header:'Phone', render:r=><span style={{ fontSize:12 }}>{r.phone||'—'}</span> },
    { header:'City',  render:r=><span>{r.city||'—'}</span> },
    { header:'Orders',render:r=><span style={{ fontWeight:500 }}>{r.totalOrders??r.orderCount??'—'}</span> },
    { header:'Role',  render:r=><Badge color="gray">{r.role||r.Role||'Customer'}</Badge> },
    { header:'Lang',  render:r=><Badge color={r.language==='te'?'purple':'blue'}>{(r.language||r.preferredLanguage||'en').toUpperCase()}</Badge> },
    { header:'Joined',render:r=><span style={{ fontSize:11, color:CLR.text3 }}>{r.createdAt?new Date(r.createdAt).toLocaleDateString('en-IN'):'—'}</span> },
    { header:'Status',render:r=><StatusBadge status={r.isActive!==false?'ACTIVE':'Blocked'} /> },
    { header:'',      render:r=><Button size="sm" variant={r.isActive!==false?'danger':'success'} onClick={() => toggleBlock(r)}>{r.isActive!==false?'Block':'Unblock'}</Button> },
  ];

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Users" subtitle={`${users.length} registered users — GET /api/users`}
        action={<div style={{ display:'flex', gap:8 }}><SearchBox value={search} onChange={setSearch} placeholder="Search users…" /><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button></div>} />
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&<Card><Table columns={cols} data={filtered} emptyText="No users" /></Card>}
    </div>
  );
}

// ── DELIVERY BOYS ─────────────────────────────────────────────
export function DeliveryBoysPage() {
  const [list,    setList]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [showView, setShowView] = useState(false);
  const [filter,  setFilter]  = useState('All');
  const [showAdd, setShowAdd] = useState(false);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const { toast, ToastContainer } = useToast();
  const [showPayout, setShowPayout] = useState(false);
const [selectedBoy, setSelectedBoy] = useState(null);
const [payoutAmount, setPayoutAmount] = useState('');
const [payoutReason, setPayoutReason] = useState('');
const [showEdit, setShowEdit] = useState(false);
const [editForm, setEditForm] = useState({});
  const viewDeliveryBoy = async (id) => {
  try {
    const data = unwrap(await deliveryAPI.get(id));

    setSelectedBoy(data);
    setShowView(true);
  } catch (e) {
    toast(
      e?.response?.data?.message || 'Failed to load details',
      'error'
    );
  }
};

 const load = useCallback(async () => {
  setLoading(true);
  setError('');

  try {
    const response = await deliveryAPI.list({ pageSize: 200 });

    const data = unwrap(response);

    const formattedData = data.map(d => ({
      id: d.Id,
      name: d.Name,
      phone: d.Phone,
      status: d.Status,
      vehicleType: d.VehicleType,
      vehicleNumber: d.VehicleNumber,
      aadhaarNumber: d.AadhaarNumber,
      isOnline: d.IsOnline,
      rating: d.Rating,
      totalDeliveries: d.TotalDeliveries,
      walletBalance: d.WalletBalance,
      createdAt: d.CreatedAt
    }));

    setList(formattedData);
  } catch (e) {
    setError(e?.response?.data?.message || 'Failed');
  } finally {
    setLoading(false);
  }
}, []);

useEffect(() => {
  load();
}, [load]);

  const tabs = ['All','PENDING','ACTIVE','INACTIVE'];
  const filtered = filter==='All' ? list : list.filter(d => d.status===filter);
  const f = k => v => setForm(p => ({ ...p, [k]: typeof v==='object'&&v?.target ? v.target.value : v }));

  const approve = async d => {
    try { await deliveryAPI.approve(d.id||d.Id); toast('Approved ✓'); load(); }
    catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
  };
  const editDeliveryBoy = (boy) => {
  setEditForm({
    id: boy.id,
    name: boy.name,
    phone: boy.phone,
    vehicleType: boy.vehicleType,
    vehicleNumber: boy.vehicleNumber,
    aadhaarNumber: boy.aadhaarNumber
  });

  setShowEdit(true);
};

const updateDeliveryBoy = async () => {
  try {
    await deliveryAPI.update(editForm.id, {
      name: editForm.name,
      phone: editForm.phone,
      aadhaarNumber: editForm.aadhaarNumber,
      vehicleType: editForm.vehicleType,
      vehicleNumber: editForm.vehicleNumber
    });

    toast('Delivery Boy Updated ✓');

    setShowEdit(false);

    load();
  }
  catch (e) {
    toast(
      e?.response?.data?.message || 'Update Failed',
      'error'
    );
  }
};
  const submitPayout = async () => {
  if (!payoutAmount || Number(payoutAmount) <= 0) {
    toast('Enter valid amount', 'error');
    return;
  }

  try {
    await deliveryAPI.payout(
      selectedBoy.id,
      {
        amount: Number(payoutAmount),
        reason: payoutReason
      }
    );

    toast('Payout processed ✓');

    setShowPayout(false);
    setPayoutAmount('');
    setPayoutReason('');

    load();
  }
  catch (e) {
    toast(
      e?.response?.data?.message || 'Payout failed',
      'error'
    );
  }
};
const deleteDeliveryBoy = async (id) => {
  if (!window.confirm('Are you sure you want to delete this delivery boy?'))
    return;

  try {
    await deliveryAPI.remove(id);

    toast('Delivery Boy Deleted ✓');

    load();
  }
  catch (e) {
    toast(
      e?.response?.data?.message || 'Delete Failed',
      'error'
    );
  }
};


  const addDB = async () => {
    if (!form.name?.trim()) {
  toast('Name is required','error');
  return;
}

if (!form.phone?.trim()) {
  toast('Phone is required','error');
  return;
}

if (!form.aadhaar?.trim()) {
  toast('Aadhaar Number is required','error');
  return;
}

if (!/^\d{12}$/.test(form.aadhaar)) {
  toast('Aadhaar Number must be 12 digits','error');
  return;
}
    setSaving(true);
    try {
      await deliveryAPI.register({ name:form.name.trim(), phone:form.phone.replace(/\D/g,''), vehicleType:form.vehicle||'Bike', vehicleNumber:form.vehicleNumber||'', aadhaarNumber:form.aadhaar||'' });
      toast('Registered ✓'); setShowAdd(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Delivery Boys" subtitle={`${list.filter(d=>d.status==='PENDING').length} pending — GET /api/delivery-boys`}
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" size="sm" onClick={() => { setForm({}); setShowAdd(true); }}><i className="ti ti-plus" aria-hidden="true" /> Add</Button></div>} />
      <div style={{ marginBottom:14 }}><FilterTabs tabs={tabs} active={filter} onChange={setFilter} /></div>
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading && !error && (
  <div
    style={{
      background: '#fff',
      border: '1px solid #E9ECF5',
      borderRadius: 12,
      overflow: 'hidden'
    }}
  >
    <table
      style={{
        width: '100%',
        borderCollapse: 'collapse'
      }}
    >
      <thead>
        <tr
          style={{
            background: '#F8F9FD',
            borderBottom: '1px solid #E9ECF5'
          }}
        >
          <th style={{ padding: '14px', textAlign: 'left' }}>Name</th>
          <th style={{ padding: '14px', textAlign: 'left' }}>Mobile Number</th>
          <th style={{ padding: '14px', textAlign: 'left' }}>Vehicle</th>
          <th style={{ padding: '14px', textAlign: 'left' }}>Rating</th>
          <th style={{ padding: '14px', textAlign: 'left' }}>Deliveries</th>
          <th style={{ padding: '14px', textAlign: 'left' }}>Status</th>
          <th style={{ padding: '14px', textAlign: 'center' }}>Actions</th>
        </tr>
      </thead>

      <tbody>
        {filtered.map(d => (
          <tr
            key={d.id}
            style={{
              borderBottom: '1px solid #EEF1F7'
            }}
          >
            <td style={{ padding: '14px' }}>
              <div style={{ fontWeight: 500 }}>
                {d.name}
              </div>
            </td>

            <td style={{ padding: '14px' }}>
              {d.phone}
            </td>

            <td style={{ padding: '14px' }}>
              {d.vehicleType}
            </td>

            <td style={{ padding: '14px' }}>
              ⭐ {d.rating}
            </td>

            <td style={{ padding: '14px' }}>
              {d.totalDeliveries}
            </td>

            <td style={{ padding: '14px' }}>
              <StatusBadge status={d.status} />
            </td>

            <td style={{ padding: '14px' }}>
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  justifyContent: 'center'
                }}
              >
                {d.status === 'PENDING' && (
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() => approve(d)}
                  >
                    <i className="ti ti-check" />
                  </Button>
                )}

                <Button
                  size="sm"
                  onClick={() => viewDeliveryBoy(d.id)}
                >
                  <i className="ti ti-eye" />
                </Button>

                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedBoy(d);
                    setShowPayout(true);
                  }}
                >
                  <i className="ti ti-currency-rupee" />
                </Button>

               <Button
  size="sm"
  variant="secondary"
  onClick={() => editDeliveryBoy(d)}
>
  <i className="ti ti-edit" />
</Button>

                <Button
  size="sm"
  variant="danger"
  onClick={() => deleteDeliveryBoy(d.id)}
>
  <i className="ti ti-trash" />
</Button>
              </div>
            </td>
          </tr>
        ))}

        {filtered.length === 0 && (
          <tr>
            <td
              colSpan="7"
              style={{
                textAlign: 'center',
                padding: 40
              }}
            >
              No delivery boys found
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
)}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setForm({}); }} title="Register Delivery Boy" width={460}>
        <Alert type="info">POST /api/delivery-boys/register</Alert>
        <FormRow>
          <Input label="Full Name *" value={form.name||''} onChange={f('name')} placeholder="Suresh Kumar" />
          <Input label="Phone *" value={form.phone||''} onChange={f('phone')} placeholder="9876543210" prefix="+91" />
        </FormRow>
        <FormRow>
          <Select label="Vehicle Type" value={form.vehicle||'Bike'} onChange={f('vehicle')}>
            <option>Bike</option><option>Scooter</option><option>Cycle</option><option>Van</option>
          </Select>
          <Input label="Vehicle Number" value={form.vehicleNumber||''} onChange={f('vehicleNumber')} placeholder="TS09AB1234" />
        </FormRow>
        <Input
  label="Aadhaar Number *"
  value={form.aadhaar || ''}
  maxLength={12}
  onChange={(e)=>{
    const value = e.target.value.replace(/\D/g,'');
    setForm(p=>({...p,aadhaar:value}));
  }}
  placeholder="XXXX XXXX XXXX"
/>
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={addDB} loading={saving}>Register</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowAdd(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>
      <Modal
  open={showView}
  onClose={() => {
    setShowView(false);
    setSelectedBoy(null);
  }}
  title="Delivery Boy Details"
  width={500}
>
  {selectedBoy && (
    <div style={{
  display:'grid',
  gridTemplateColumns:'150px 1fr',
  gap:'10px 20px'
}}>
  <b>Name</b><span>{selectedBoy.Name}</span>
  <b>Phone</b><span>{selectedBoy.Phone}</span>
  <b>Status</b><span>{selectedBoy.Status}</span>
  <b>Vehicle Type</b><span>{selectedBoy.VehicleType}</span>
  <b>Vehicle Number</b><span>{selectedBoy.VehicleNumber}</span>
  <b>Aadhaar Number</b><span>{selectedBoy.AadhaarNumber}</span>
  <b>Wallet Balance</b><span>₹{selectedBoy.WalletBalance}</span>
</div>
  )}
</Modal>
<Modal
  open={showPayout}
  onClose={() => {
    setShowPayout(false);
    setPayoutAmount('');
    setPayoutReason('');
  }}
  title="Process Payout"
  width={450}
>
  <Input
    label="Amount *"
    value={payoutAmount}
    onChange={(e) => setPayoutAmount(e.target.value)}
    placeholder="Enter amount"
  />

  <Input
    label="Reason"
    value={payoutReason}
    onChange={(e) => setPayoutReason(e.target.value)}
    placeholder="Weekly payout"
  />

  <div style={{ display:'flex', gap:8, marginTop:12 }}>
    <Button
      variant="primary"
      style={{ flex:1 }}
      onClick={submitPayout}
    >
      Submit
    </Button>

    <Button
      style={{ flex:1 }}
      onClick={() => setShowPayout(false)}
    >
      Cancel
    </Button>
  </div>
</Modal>
<Modal
  open={showEdit}
  onClose={() => setShowEdit(false)}
  title="Edit Delivery Boy"
  width={500}
>
  <Input
    label="Name"
    value={editForm.name || ''}
    onChange={(e) =>
      setEditForm(p => ({
        ...p,
        name: e.target.value
      }))
    }
  />

  <Input
    label="Phone"
    value={editForm.phone || ''}
    onChange={(e) =>
      setEditForm(p => ({
        ...p,
        phone: e.target.value
      }))
    }
  />

  <Input
    label="Aadhaar Number"
    value={editForm.aadhaarNumber || ''}
    onChange={(e) =>
      setEditForm(p => ({
        ...p,
        aadhaarNumber: e.target.value
      }))
    }
  />

  <Input
    label="Vehicle Type"
    value={editForm.vehicleType || ''}
    onChange={(e) =>
      setEditForm(p => ({
        ...p,
        vehicleType: e.target.value
      }))
    }
  />

  <Input
    label="Vehicle Number"
    value={editForm.vehicleNumber || ''}
    onChange={(e) =>
      setEditForm(p => ({
        ...p,
        vehicleNumber: e.target.value
      }))
    }
  />

  <div style={{ display:'flex', gap:8, marginTop:12 }}>
    <Button
      variant="primary"
      style={{ flex:1 }}
      onClick={updateDeliveryBoy}
    >
      Update
    </Button>

    <Button
      style={{ flex:1 }}
      onClick={() => setShowEdit(false)}
    >
      Cancel
    </Button>
  </div>
</Modal>
    </div>
    
  );
}

// ── SERVICE PERSONS ───────────────────────────────────────────
export function ServicePersonsPage() {
  const [list,    setList]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [filter,  setFilter]  = useState('All');
  const [showAdd, setShowAdd] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const [selSP,   setSelSP]   = useState(null);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setList(unwrap(await spAPI.list({ pageSize:200 }))); }
    catch (e) { setError(e?.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const tabs = ['All','PENDING','ACTIVE','INACTIVE'];
  const filtered = filter==='All' ? list : list.filter(s => s.status===filter);
  const f = k => v => setForm(p => ({ ...p, [k]: typeof v==='object'&&v?.target ? v.target.value : v }));

  const approve = async s => {
    try {
      await spAPI.approve(s.id||s.Id);
      try { await spAPI.verify(s.id||s.Id); } catch(_) {}
      toast('Approved & verified ✓'); load();
    } catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
  };

  const setPay = async () => {
    if (!selSP) return;
    try {
      await spAPI.setPayment(selSP.id||selSP.Id, { paymentType:form.payType||'PER_JOB', rateAmount:parseFloat(form.rate||0) });
      toast('Payment config saved ✓ — PUT /api/service-persons/{id}/payment-config');
      setShowPay(false); setSelSP(null); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
  };

  const addSP = async () => {
    if (!form.name?.trim()||!form.phone?.trim()) { toast('Name and phone required','error'); return; }
    setSaving(true);
    try {
      await spAPI.register({ name:form.name.trim(), phone:form.phone.replace(/\D/g,''), bio:form.bio||'', skills:(form.skills||'').split(',').map(s=>s.trim()).filter(Boolean), experience:form.experience||'' });
      toast('Registered ✓'); setShowAdd(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Service Persons" subtitle={`${list.filter(s=>s.status==='PENDING').length} pending — GET /api/service-persons`}
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" size="sm" onClick={() => { setForm({}); setShowAdd(true); }}><i className="ti ti-plus" aria-hidden="true" /> Add</Button></div>} />
      <div style={{ marginBottom:14 }}><FilterTabs tabs={tabs} active={filter} onChange={setFilter} /></div>
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&(
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(250px,1fr))', gap:12 }}>
          {filtered.map(s => (
            <Card key={s.id||s.Id}>
              <div style={{ display:'flex', alignItems:'flex-start', gap:10, marginBottom:10 }}>
                <div style={{ width:42, height:42, borderRadius:'50%', background:s.status==='ACTIVE'?CLR.greenL:'#F8F9FD', display:'flex', alignItems:'center', justifyContent:'center', position:'relative', flexShrink:0 }}>
                  <i className="ti ti-user" style={{ fontSize:18, color:s.status==='ACTIVE'?CLR.green:CLR.text2 }} aria-hidden="true" />
                  {s.isVerified&&<span style={{ position:'absolute', bottom:-2, right:-2, width:16, height:16, borderRadius:'50%', background:CLR.green, border:'2px solid #fff', display:'flex', alignItems:'center', justifyContent:'center' }}><i className="ti ti-check" style={{ fontSize:9, color:'#fff' }} aria-hidden="true" /></span>}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:500, fontSize:13 }}>{s.name||s.userName||'—'}</div>
                  <div style={{ fontSize:11, color:CLR.text3 }}>{s.phone||'—'}</div>
                  <div style={{ display:'flex', gap:4, marginTop:4, flexWrap:'wrap' }}>
                    {(s.skills||[]).slice(0,3).map(sk => <Badge key={sk} color="blue">{sk}</Badge>)}
                  </div>
                </div>
                <StatusBadge status={s.status} />
              </div>
              <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:10 }}>
                {s.paymentType&&<Badge color="gray">{s.paymentType}{s.rateAmount>0?` ₹${s.rateAmount}`:''}</Badge>}
                {s.walletBalance!==undefined&&<Badge color="green">₹{s.walletBalance||0} wallet</Badge>}
              </div>
              <div style={{ display:'flex', gap:6 }}>
                {s.status==='PENDING'
                  ? <Button variant="success" size="sm" style={{ flex:1 }} onClick={() => approve(s)}><i className="ti ti-check" aria-hidden="true" /> Approve</Button>
                  : <>
                    <Button size="sm" style={{ flex:1 }} onClick={() => { setSelSP(s); setForm({ payType:s.paymentType||'PER_JOB', rate:s.rateAmount||0 }); setShowPay(true); }}>Set Pay</Button>
                    <Button size="sm" style={{ flex:1 }}>Payout</Button>
                  </>}
              </div>
            </Card>
          ))}
          {filtered.length===0&&!loading&&<div style={{ gridColumn:'1/-1', textAlign:'center', padding:60, color:CLR.text3 }}>No service persons found</div>}
        </div>
      )}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setForm({}); }} title="Register Service Person" width={480}>
        <Alert type="info">POST /api/service-persons/register</Alert>
        <FormRow>
          <Input label="Full Name *" value={form.name||''} onChange={f('name')} placeholder="Ravi Kumar" />
          <Input label="Phone *" value={form.phone||''} onChange={f('phone')} placeholder="9876543210" prefix="+91" />
        </FormRow>
        <Input label="Skills (comma-separated)" value={form.skills||''} onChange={f('skills')} placeholder="Cleaning, Plumbing, Electrician" />
        <FormRow>
          <Input label="Experience" value={form.experience||''} onChange={f('experience')} placeholder="3 years" />
        </FormRow>
        <Textarea label="Bio" value={form.bio||''} onChange={f('bio')} placeholder="Brief profile…" rows={2} />
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={addSP} loading={saving}>Register</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowAdd(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>

      <Modal open={showPay} onClose={() => { setShowPay(false); setSelSP(null); setForm({}); }} title="Set Payment Config" width={420}>
        <Alert type="info">PUT /api/service-persons/{'{id}'}/payment-config</Alert>
        {selSP&&<div style={{ padding:'8px 12px', background:'#F8F9FD', borderRadius:8, marginBottom:12, fontWeight:500 }}>{selSP.name||selSP.userName}</div>}
        <FormRow>
          <Select label="Payment Type" value={form.payType||'PER_JOB'} onChange={f('payType')}>
            <option value="PER_JOB">PER_JOB (80% of booking)</option>
            <option value="HOURLY">HOURLY</option>
            <option value="WEEKLY">WEEKLY</option>
            <option value="MONTHLY">MONTHLY</option>
          </Select>
          <Input label="Rate Amount (₹)" type="number" value={form.rate||''} onChange={f('rate')} placeholder="0" />
        </FormRow>
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={setPay}>Save Config</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowPay(false); setSelSP(null); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

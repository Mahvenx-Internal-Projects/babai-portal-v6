import React, { useState, useEffect, useCallback } from 'react';
import { ordersAPI, servicesAPI, packsAPI, vendorsAPI, usersAPI, deliveryAPI, spAPI, plansAPI, unwrap } from '../../api';
import {
  Card, CardHeader, Table, StatusBadge, Badge, Button, FilterTabs, SearchBox,
  Modal, Input, Select, FormRow, Textarea, ImageUpload, EmojiPicker, TeluguInput,
  Toggle, useToast, Alert, Spinner, ErrorState, ConfirmDialog, CLR
} from '../../components/ui';
import { useNavigate } from 'react-router-dom';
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
  {
    header:'Order',
    render:r => (
      <span
        style={{ color:CLR.blue, fontWeight:500, cursor:'pointer' }}
        onClick={() => setDetail(r)}
      >
        {r.Id || r.id}
      </span>
    )
  },

  {
    header:'Customer',
    render:r => (
      <div>
        <div style={{ fontWeight:500 }}>
          {r.User?.Name || '—'}
        </div>
        <div style={{ fontSize:11, color:CLR.text3 }}>
          {r.User?.Phone || ''}
        </div>
      </div>
    )
  },

  {
    header:'Vendor',
    render:r => (
      <span style={{ fontSize:12 }}>
        —
      </span>
    )
  },

  {
    header:'Total',
    render:r => (
      <span style={{ fontWeight:500 }}>
        ₹{r.TotalAmount || 0}
      </span>
    )
  },

  {
    header:'Payment',
    render:r => (
      <Badge color="blue">
        {r.PaymentMethod || '—'}
      </Badge>
    )
  },

  {
    header:'Status',
    render:r => (
      <StatusBadge status={r.Status} />
    )
  },

  {
    header:'Date',
    render:r => (
      <span style={{ fontSize:11, color:CLR.text3 }}>
        {r.CreatedAt
          ? new Date(r.CreatedAt).toLocaleDateString('en-IN')
          : '—'}
      </span>
    )
  },

  {
    header:'',
    render:r => (
      <Button
        size="sm"
        variant="ghost"
        onClick={() => setDetail(r)}
      >
        View
      </Button>
    )
  }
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
  const [showEdit, setShowEdit] = useState(false);
const [editVendor, setEditVendor] = useState(null);
  const { toast, ToastContainer } = useToast();
const navigate = useNavigate();
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
  const data = unwrap(await vendorsAPI.list({ pageSize: 200 }));

  setVendors(data);
}
    
    catch (e) { setError(e?.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const tabs = ['All','PENDING','APPROVED','SUSPENDED'];
  const filtered = filter === 'All'
  ? vendors
  : vendors.filter(v => (v.Status || v.status) === filter);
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
const openEdit = (vendor) => {
  setEditVendor(vendor);

  setForm({
    businessName: vendor.BusinessName || '',
    businessType: vendor.BusinessType || '',
    phone: vendor.Phone || '',
    city: vendor.City || '',
    pincode: vendor.Pincode || '',
    gstNumber: vendor.GstNumber || '',
    fssaiNumber: vendor.FssaiNumber || ''
  });

  setShowEdit(true);
};
const updateVendor = async () => {
  if (!editVendor) return;

  setSaving(true);

  try {
    await vendorsAPI.update(
      editVendor.Id,
      {
        businessName: form.businessName,
        businessType: form.businessType,
        city: form.city,
        pincode: form.pincode,
        gstNumber: form.gstNumber,
        fssaiNumber: form.fssaiNumber,
        ownerPhone: form.phone
      }
    );

    toast('Vendor updated successfully ✓');

    setShowEdit(false);
    setEditVendor(null);
    setForm({});

    load();
  }
  catch (e) {
    toast(
      e?.response?.data?.message || 'Update failed',
      'error'
    );
  }
  finally {
    setSaving(false);
  }
};
const deleteVendor = async (vendor) => {
  try {
    await vendorsAPI.delete(vendor.Id || vendor.id);
    toast('Vendor deleted');
    load();
  } catch (e) {
    toast('Delete failed', 'error');
  }
};
  // Create a new user AND map them to vendor
 const mapUserToVendor = async () => {
  if (!form.phone?.trim()) {
    toast('Phone required', 'error');
    return;
  }

  if (!detail?.Id && !detail?.id) {
    toast('Vendor not selected', 'error');
    return;
  }

  setSaving(true);

  try {
    await vendorsAPI.mapUser({
      vendorId: detail.Id || detail.id,
      phone: form.phone.replace(/\D/g, ''),
      role: form.role || 'Manager'
    });

    toast('User mapped to vendor successfully ✓');

    setShowUser(false);
    setForm({});
    load();
  }
  catch (e) {
    toast(
      e?.response?.data?.message || 'Failed',
      'error'
    );
  }
  finally {
    setSaving(false);
  }
};

  return (
    <div>
      <ToastContainer />
      <ConfirmDialog open={!!confirm} title="Suspend Vendor" message={`Suspend "${confirm?.businessName}"?`} danger onConfirm={() => suspend(confirm)} onCancel={() => setConfirm(null)} />
      <PageHeader title="Vendors" subtitle={`${vendors.filter(v => (v.Status || v.status) === 'PENDING').length} pending approval`}
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" size="sm" onClick={() => { setForm({}); setShowAdd(true); }}><i className="ti ti-plus" aria-hidden="true" /> Register Vendor</Button></div>} />

      <div style={{ marginBottom:14 }}><FilterTabs tabs={tabs} active={filter} onChange={setFilter} /></div>
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&(
       <div style={{ overflowX: 'auto' }}>
  <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
    <thead>
      <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
        <th style={{ padding: 12, textAlign: 'left' }}>Business Name</th>
        <th style={{ padding: 12, textAlign: 'left' }}>Phone</th>
        <th style={{ padding: 12, textAlign: 'left' }}>Type</th>
        <th style={{ padding: 12, textAlign: 'left' }}>City</th>
        <th style={{ padding: 12, textAlign: 'left' }}>Status</th>
        <th style={{ padding: 12, textAlign: 'left' }}>Orders</th>
        <th style={{ padding: 12, textAlign: 'left' }}>Revenue</th>
        <th style={{ padding: 12, textAlign: 'center' }}>Actions</th>
        <th style={{ padding: 12, textAlign: 'center' }}>Approval</th>
      </tr>
    </thead>

    <tbody>
      {filtered.map(v => (
        <tr
          key={v.Id || v.id}
          style={{ borderBottom: '1px solid #f1f5f9' }}
        >
          <td style={{ padding: 12 }}>
            {v.BusinessName || v.businessName}
          </td>

          <td style={{ padding: 12 }}>
            {v.Phone || v.phone}
          </td>

          <td style={{ padding: 12 }}>
            {v.BusinessType || v.businessType}
          </td>

          <td style={{ padding: 12 }}>
            {v.City || v.city}
          </td>

          <td style={{ padding: 12 }}>
            <StatusBadge status={v.Status || v.status} />
          </td>

          <td style={{ padding: 12 }}>
            {v.TotalOrders ?? 0}
          </td>

          <td style={{ padding: 12 }}>
            ₹{Number(v.TotalRevenue ?? 0).toLocaleString('en-IN')}
          </td>

          <td style={{ padding: 12 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <Button
                size="sm"
                onClick={() => setDetail(v)}
              >
                <i className="ti ti-eye" />
              </Button>

           <Button
  size="sm"
  onClick={() => openEdit(v)}
>
  <i className="ti ti-edit" />
</Button>
              <Button
  color="red"
  onClick={() => deleteVendor(v)}
>
  <i className="ti ti-trash" />
</Button>
            </div>
          </td>

          <td style={{ padding: 12 }}>
  <td style={{ padding: 12 }}>
  <div
    style={{
      display: 'flex',
      gap: 8,
      justifyContent: 'center'
    }}
  >
    <button
      onClick={() =>
        navigate(`/admin/onboarding/vendor/${v.Id || v.id}`)
      }
      style={{
        padding: '6px 12px',
        border: '1px solid #3b82f6',
        borderRadius: '8px',
        background: '#eff6ff',
        color: '#1d4ed8',
        cursor: 'pointer',
        fontWeight: 500
      }}
    >
      📤 Upload Docs
    </button>

    <button
      onClick={() =>
        navigate(`/admin/onboarding/docs/vendors?id=${v.Id || v.id}`)
      }
      style={{
        padding: '6px 12px',
        border: '1px solid #f59e0b',
        borderRadius: '8px',
        background: '#fff7ed',
        color: '#b45309',
        cursor: 'pointer',
        fontWeight: 500
      }}
    >
      Review Docs
    </button>
  </div>
</td>
          </td>
        </tr>
      ))}

      {filtered.length === 0 && (
        <tr>
          <td
            colSpan="9"
            style={{
              textAlign: 'center',
              padding: 40,
              color: '#64748b'
            }}
          >
            No vendors found
          </td>
        </tr>
      )}
    </tbody>
  </table>
</div>
      )}

      {/* Detail */}
      <Modal
  open={!!detail}
  onClose={() => setDetail(null)}
  title={detail?.BusinessName || detail?.businessName || 'Vendor Details'}
  width={520}
>
        {detail && <>
         <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:14 }}>
  {[
    ['Business Type', detail.BusinessType || detail.businessType],
    ['Phone', detail.Phone || detail.phone],
    ['City', detail.City || detail.city],
    ['Pincode', detail.Pincode || detail.pincode],
    ['GST', detail.GstNumber || detail.gstNumber || '—'],
    ['FSSAI', detail.FssaiNumber || detail.fssaiNumber || '—'],
    ['Status', detail.Status || detail.status]
  ].map(([k,v]) => (
    <div key={k} style={{ background:'#F8F9FD', borderRadius:8, padding:'8px 10px' }}>
      <div style={{ fontSize:10, color:CLR.text3, marginBottom:2 }}>{k}</div>
      <div style={{ fontSize:13, fontWeight:500 }}>{v || '—'}</div>
    </div>
  ))}
</div>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            <Button
  size="sm"
  onClick={() => {
    setShowUser(true);
  }}
>
  <i className="ti ti-user-plus" /> Add Team Member
</Button>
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
      <Modal
  open={showEdit}
  onClose={() => {
    setShowEdit(false);
    setEditVendor(null);
    setForm({});
  }}
  title="Edit Vendor"
  width={520}
>
  <FormRow>
    <Input
      label="Business Name"
      value={form.businessName || ''}
      onChange={f('businessName')}
    />

    <Input
      label="Business Type"
      value={form.businessType || ''}
      onChange={f('businessType')}
    />
  </FormRow>

  <FormRow>
    <Input
      label="Phone"
      value={form.phone || ''}
      onChange={f('phone')}
    />

    <Input
      label="City"
      value={form.city || ''}
      onChange={f('city')}
    />
  </FormRow>

  <FormRow>
    <Input
      label="Pincode"
      value={form.pincode || ''}
      onChange={f('pincode')}
    />

    <Input
      label="GST Number"
      value={form.gstNumber || ''}
      onChange={f('gstNumber')}
    />
  </FormRow>

  <Input
    label="FSSAI Number"
    value={form.fssaiNumber || ''}
    onChange={f('fssaiNumber')}
  />

  <div style={{ display:'flex', gap:8 }}>
    <Button
      variant="primary"
      style={{ flex:1 }}
      onClick={updateVendor}
      loading={saving}
    >
      Save Changes
    </Button>

    <Button
      style={{ flex:1 }}
      onClick={() => {
        setShowEdit(false);
        setEditVendor(null);
      }}
    >
      Cancel
    </Button>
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
  const handleDelete = async (id) => {
  if (!window.confirm('Delete this user?')) return;

  try {
    await usersAPI.delete(id);

    toast('User deleted successfully');

    load();
  } catch (e) {
    toast(
      e?.response?.data?.message || 'Delete failed',
      'error'
    );
  }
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
    {
  header:'Action',
  render:r =>
    <div
      style={{
        display:'flex',
        alignItems:'center',
        gap:8
      }}
    >
      <Button
        size="sm"
        variant={r.isActive!==false?'danger':'success'}
        onClick={() => toggleBlock(r)}
      >
        {r.isActive!==false ? 'Block' : 'Unblock'}
      </Button>

      <button
        onClick={() => handleDelete(r.id || r.Id)}
        style={{
          border:'none',
          background:'transparent',
          cursor:'pointer',
          color:'#dc2626',
          fontSize:'18px'
        }}
        title="Delete User"
      >
        <i className="ti ti-trash" />
      </button>
    </div>
},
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
const [selSP, setSelSP] = useState(null);
const [isEdit, setIsEdit] = useState(false);
const [errors, setErrors] = useState({});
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
     const newErrors = {};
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
if (!form.skills?.trim()) {
  newErrors.skills = 'Skills are required';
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
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button
  variant="primary"
  size="sm"
  onClick={() => {
    setIsEdit(false);
    setSelSP(null);
    setErrors({});
    setForm({});
    setShowAdd(true);
  }}
>
  <i className="ti ti-plus" /> Add
</Button></div>} />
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

      <Modal
  open={showAdd}
  onClose={() => {
    setShowAdd(false);
    setIsEdit(false);
    setSelSP(null);
    setErrors({});
    setForm({});
  }} title="Register Delivery Boy" width={460}>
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
          <Button
  style={{ flex:1 }}
  onClick={() => {
    setShowAdd(false);
    setIsEdit(false);
    setSelSP(null);
    setErrors({});
    setForm({});
  }}
>
  Cancel
</Button>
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
  const [showView, setShowView] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const [selSP,   setSelSP]   = useState(null);
  const [showPayout, setShowPayout] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const [errors, setErrors] = useState({});
  const { toast, ToastContainer } = useToast();
  const navigate = useNavigate();
const load = useCallback(async () => {
  setLoading(true);
  setError('');

  try {

    const res = await spAPI.list({ pageSize: 200 });


    const data = unwrap(res);

    setList(data);
  }
  catch (e) {
    console.error('ERROR', e);
    setError(e?.response?.data?.message || 'Failed');
  }
  finally {
    setLoading(false);
  }
}, []);
useEffect(() => {
  load();
}, [load]);
  const tabs = ['All','PENDING','ACTIVE','INACTIVE'];
 const filtered = filter === 'All'
  ? list
  : list.filter(
      s => (s.Status || s.status) === filter
    );
  const f = k => v => setForm(p => ({ ...p, [k]: typeof v==='object'&&v?.target ? v.target.value : v }));
const processPayout = async () => {
  if (!selSP) return;

  try {
    await spAPI.payout(
      selSP.id || selSP.Id,
      {
        amount: parseFloat(form.amount || 0)
      }
    );

    toast('Payout processed ✓');

    setShowPayout(false);
    setSelSP(null);
    setForm({});

    load();
  }
  catch (e) {
    toast(
      e?.response?.data?.message || 'Failed',
      'error'
    );
  }
};
const viewSP = async (s) => {
  try {
    const res = await spAPI.get(s.id || s.Id);

    setSelSP(res.data || res);

    setShowView(true);
  }
  catch (e) {
    toast(
      e?.response?.data?.message || 'Failed',
      'error'
    );
  }
};
const editSP = (s) => {
  setSelSP(s);

  setForm({
    name: s.name || s.Name || '',
    phone: s.phone || s.Phone || '',
    email: s.email || s.Email || '',
    skills:
      s.skillTags ||
      s.SkillTags ||
      s.skills ||
      '',
    experience:
      s.experience ||
      s.Experience ||
      '',
    bio:
      s.bio ||
      s.Bio ||
      ''
  });

  setIsEdit(true);
  setShowAdd(true);
};
const updateSP = async () => {
  if (!selSP) return;

  try {
    await spAPI.update(
      selSP.id || selSP.Id,
      {
        name: form.name,
        phone: form.phone,
        email: form.email,
        skills: form.skills,
        experience: form.experience,
        bio: form.bio
      }
    );

    toast('Updated successfully ✓');

    setShowAdd(false);
    setIsEdit(false);
    setSelSP(null);
    setForm({});

    load();
  }
  catch (e) {
    toast(
      e?.response?.data?.message ||
      'Update failed',
      'error'
    );
  }
};
const deleteSP = async (s) => {
  if (!window.confirm(`Delete ${s.name || s.Name}?`)) {
    return;
  }

  try {
    await spAPI.delete(s.id || s.Id);

    toast('Deleted successfully ✓');

    load();
  } catch (e) {
    toast(
      e?.response?.data?.message || 'Delete failed',
      'error'
    );
  }
};
  const approve = async s => {
    try {
      await spAPI.approve(s.id||s.Id);
      try { await spAPI.verify(s.id||s.Id); } catch(_) {}
      toast('Approved & verified ✓'); load();
    } catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
  };
  const rejectSP = async (s) => {
  try {
    await spAPI.reject(s.id || s.Id);

    toast('Service Person Rejected ✓');

    load();
  }
  catch (e) {
    toast(
      e?.response?.data?.message || 'Failed',
      'error'
    );
  }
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
  const newErrors = {};

  // Name Validation
  if (!form.name?.trim()) {
    newErrors.name = 'Name is required';
  }

  // Phone Validation
  if (!form.phone?.trim()) {
    newErrors.phone = 'Phone number is required';
  } else if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, ''))) {
    newErrors.phone = 'Enter valid 10 digit mobile number';
  }

  // Email Validation
  if (!form.email?.trim()) {
    newErrors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    newErrors.email = 'Enter valid email address';
  }

  // Skills Validation
  if (!form.skills?.trim()) {
    newErrors.skills = 'Skills are required';
  }

  setErrors(newErrors);

  // Stop API Call if any validation fails
  if (Object.keys(newErrors).length > 0) {
    return;
  }

  setSaving(true);

  try {
    await spAPI.register({
      name: form.name.trim(),
      phone: form.phone.replace(/\D/g, ''),
      email: form.email.trim(),
      bio: form.bio || '',
      skills: form.skills.trim(),
      experience: form.experience || ''
    });

    toast('Registered ✓');

    setErrors({});
    setShowAdd(false);
    setForm({});
    load();
  } catch (e) {
    toast(
      e?.response?.data?.message || 'Failed',
      'error'
    );
  } finally {
    setSaving(false);
  }
};

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Service Persons" subtitle={`${list.filter(
  s => (s.Status || s.status) === 'PENDING'
).length} pending — GET /api/service-persons`}
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button
  variant="primary"
  size="sm"
  onClick={() => {
    setIsEdit(false);
    setSelSP(null);
    setErrors({});
    setForm({
      name: '',
      phone: '',
      email: '',
      skills: '',
      experience: '',
      bio: ''
    });
    setShowAdd(true);
  }}
>
  <i className="ti ti-plus" /> Add
</Button></div>} />
      <div style={{ marginBottom:14 }}><FilterTabs tabs={tabs} active={filter} onChange={setFilter} /></div>
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
   {!loading && !error && (
  <div
    style={{
      background: '#fff',
      borderRadius: 12,
      overflow: 'hidden',
      border: '1px solid #eee'
    }}
  >
    <table
      style={{
        width: '100%',
        borderCollapse: 'collapse'
      }}
    >
      <thead>
        <tr style={{ background: '#f8f9fd' }}>
          <th style={{ textAlign: 'left', padding: '14px' }}>Name</th>
          <th style={{ textAlign: 'left', padding: '14px' }}>Mobile Number</th>
          <th style={{ textAlign: 'left', padding: '14px' }}>Skills</th>
          <th style={{ textAlign: 'left', padding: '14px' }}>Experience</th>
          <th style={{ textAlign: 'left', padding: '14px' }}>Status</th>
          <th style={{ textAlign: 'left', padding: '14px' }}>Payment</th>
          <th style={{ textAlign: 'left', padding: '14px' }}>Actions</th>
          <th style={{ textAlign: 'left', padding: '14px' }}>Approval</th>
        </tr>
      </thead>

      <tbody>
        {filtered.map((s) => (
          <tr
            key={s.id || s.Id}
            style={{
              borderTop: '1px solid #eee'
            }}
          >
            <td style={{ padding: '14px' }}>
              {s.Name || s.name}
            </td>

            <td style={{ padding: '14px' }}>
              {s.Phone || s.phone}
            </td>

            <td
              style={{
                padding: '14px',
                maxWidth: '250px'
              }}
            >
              {s.SkillTags || s.skills || '-'}
            </td>

            <td style={{ padding: '14px' }}>
              {s.Experience || s.experience || '-'}
            </td>

            <td style={{ padding: '14px' }}>
              <StatusBadge
                status={s.Status || s.status}
              />
            </td>

            <td style={{ padding: '14px' }}>
              <div
                style={{
                  display: 'flex',
                  gap: 8
                }}
              >
                <Button
                  size="sm"
                  onClick={() => {
                    setSelSP(s);
                    setForm({
                      payType:
                        s.paymentType || 'PER_JOB',
                      rate:
                        s.rateAmount || 0
                    });
                    setShowPay(true);
                  }}
                >
                  Set Pay
                </Button>

                <Button
                  size="sm"
                  onClick={() => {
                    setSelSP(s);
                    setForm({});
                    setShowPayout(true);
                  }}
                >
                  Payout
                </Button>
              </div>
            </td>

            <td style={{ padding: '14px' }}>
              <div
                style={{
                  display: 'flex',
                  gap: 8
                }}
              >
               <Button
  size="sm"
  onClick={() => viewSP(s)}
>
  <i className="ti ti-eye" />
</Button>

               <Button
  size="sm"
  onClick={() => editSP(s)}
>
  <i className="ti ti-edit" />
</Button>

           <Button
  size="sm"
  variant="danger"
  onClick={() => deleteSP(s)}
>
  <i className="ti ti-trash" />
</Button>
              </div>
            </td>
            <td>
<td style={{ padding: 12 }}>
  <div
    style={{
      display: 'flex',
      gap: 8,
      justifyContent: 'center'
    }}
  >
    <button
      onClick={() =>
        navigate(`/admin/onboarding/sp/${s.Id || s.id}`)
      }
      style={{
        padding: '6px 12px',
        border: '1px solid #3b82f6',
        borderRadius: '8px',
        background: '#eff6ff',
        color: '#1d4ed8',
        cursor: 'pointer',
        fontWeight: 500
      }}
    >
      Upload Docs
    </button>

    <button
      onClick={() =>
        navigate(`/admin/onboarding/docs/sp?id=${s.Id || s.id}`)
      }
      style={{
        padding: '6px 12px',
        border: '1px solid #f59e0b',
        borderRadius: '8px',
        background: '#fff7ed',
        color: '#b45309',
        cursor: 'pointer',
        fontWeight: 500
      }}
    >
      Review Docs
    </button>
  </div>
</td>
</td>
          </tr>
        ))}

        {filtered.length === 0 && (
          <tr>
            <td
              colSpan="7"
              style={{
                textAlign: 'center',
                padding: '30px'
              }}
            >
              No service persons found
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
)}
      <Modal open={showAdd} onClose={() => { setShowAdd(false); setForm({}); }} title={
  isEdit
    ? 'Edit Service Person'
    : 'Register Service Person'
} width={480}>
        <Alert type="info">POST /api/service-persons/register</Alert>
        <FormRow>
          <Input label="Full Name *" value={form.name||''} onChange={f('name')} placeholder="Ravi Kumar" />
          <>
  <Input
    label="Phone *"
    value={form.phone || ''}
    onChange={f('phone')}
    placeholder="9876543210"
    prefix="+91"
  />

  {errors.phone && (
    <div
      style={{
        color: 'red',
        fontSize: '12px',
        marginTop: '4px'
      }}
    >
      {errors.phone}
    </div>
  )}
</>
        </FormRow>
  <Input
  label="Skills *"
  value={form.skills || ''}
  onChange={f('skills')}
  placeholder="Cleaning, Plumbing, Electrician"
/>

{errors.skills && (
  <div
    style={{
      color: 'red',
      fontSize: '12px',
      marginTop: '4px'
    }}
  >
    {errors.skills}
  </div>
)}
        <FormRow>
          <Input label="Experience" value={form.experience||''} onChange={f('experience')} placeholder="3 years" />
      <>
  <Input
    label="Email *"
    value={form.email || ''}
    onChange={f('email')}
    placeholder="email@gmail.com"
  />

  {errors.email && (
    <div
      style={{
        color: 'red',
        fontSize: '12px',
        marginTop: '4px'
      }}
    >
      {errors.email}
    </div>
  )}
</>
        </FormRow>
        <Textarea label="Bio" value={form.bio||''} onChange={f('bio')} placeholder="Brief profile…" rows={2} />
        <div style={{ display:'flex', gap:8 }}>
          <Button
  variant="primary"
  style={{ flex:1 }}
  onClick={isEdit ? updateSP : addSP}
  loading={saving}
>
  {isEdit ? 'Update' : 'Register'}
</Button>
          <Button
  style={{ flex:1 }}
  onClick={() => {
    setShowAdd(false);
    setIsEdit(false);
    setSelSP(null);
    setErrors({});
    setForm({});
  }}
>
  Cancel
</Button>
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
      <Modal
  open={showPayout}
  onClose={() => {
    setShowPayout(false);
    setSelSP(null);
    setForm({});
  }}
  title="Process Payout"
  width={420}
>
  <Input
    label="Amount (₹)"
    type="number"
    value={form.amount || ''}
    onChange={f('amount')}
    placeholder="Enter amount"
  />

  <div style={{ display:'flex', gap:8, marginTop:12 }}>
    <Button
      variant="primary"
      style={{ flex:1 }}
      onClick={processPayout}
    >
      Process Payout
    </Button>

    <Button
      style={{ flex:1 }}
      onClick={() => {
        setShowPayout(false);
        setSelSP(null);
        setForm({});
      }}
    >
      Cancel
    </Button>
  </div>
</Modal>
<Modal
  open={showView}
  onClose={() => {
    setShowView(false);
    setSelSP(null);
  }}
  title="Service Person Details"
  width={500}
>
{selSP && (
  <div>

    <div
      style={{
        display:'flex',
        alignItems:'center',
        gap:12,
        marginBottom:20,
        paddingBottom:12,
        borderBottom:'1px solid #eee'
      }}
    >
      <div
        style={{
          width:60,
          height:60,
          borderRadius:'50%',
          background:'#f5f6fa',
          display:'flex',
          alignItems:'center',
          justifyContent:'center'
        }}
      >
        <i
          className="ti ti-user"
          style={{ fontSize:28 }}
        />
      </div>

      <div>
        <h5 style={{ margin:0 }}>
          {selSP.name || selSP.Name}
        </h5>

        <small style={{ color:'#777' }}>
          {selSP.phone || selSP.Phone}
        </small>
      </div>
    </div>

    <div
      style={{
        display:'grid',
        gridTemplateColumns:'1fr 1fr',
        gap:12
      }}
    >

      <div>
        <div style={{ fontSize:12, color:'#777' }}>
          Email
        </div>
        <div style={{ fontWeight:500 }}>
          {selSP.email || selSP.Email || '-'}
        </div>
      </div>

      <div>
        <div style={{ fontSize:12, color:'#777' }}>
          Status
        </div>
        <div>
          <StatusBadge
            status={selSP.status || selSP.Status}
          />
        </div>
      </div>

      <div>
        <div style={{ fontSize:12, color:'#777' }}>
          Experience
        </div>
        <div style={{ fontWeight:500 }}>
          {selSP.experience ||
           selSP.Experience ||
           '-'}
        </div>
      </div>

      <div>
        <div style={{ fontSize:12, color:'#777' }}>
          Skills
        </div>
        <div style={{ fontWeight:500 }}>
          {selSP.skillTags ||
           selSP.SkillTags ||
           selSP.skills ||
           selSP.Skills ||
           '-'}
        </div>
      </div>

    </div>

    <div style={{ marginTop:16 }}>
      <div
        style={{
          fontSize:12,
          color:'#777',
          marginBottom:6
        }}
      >
        Bio
      </div>

      <div
        style={{
          background:'#f8f9fd',
          padding:12,
          borderRadius:8
        }}
      >
        {selSP.bio ||
         selSP.Bio ||
         '-'}
      </div>
    </div>

  </div>
)}
</Modal>
    </div>
  );
}

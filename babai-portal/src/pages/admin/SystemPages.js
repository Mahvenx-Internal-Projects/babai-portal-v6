import React, { useState, useEffect, useCallback } from 'react';
import { offersAPI, promosAPI, plansAPI, pincodeAPI, transAPI, adminAPI, unwrap } from '../../api';
import {
  Card, CardHeader, Table, Badge, Button, Modal, Input, Select,
  FormRow, Toggle, EmojiPicker, ColorPicker, TeluguInput,
  useToast, Alert, Spinner, ErrorState, ConfirmDialog, CLR, SectionTitle
} from '../../components/ui';
import { PageHeader } from '../../components/layout';

// ── OFFERS ────────────────────────────────────────────────────
export function OffersPage() {
  const [offers,  setOffers]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [showModal,setShowModal]=useState(false);
  const [editItem, setEditItem]=useState(null);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const [confirm, setConfirm] = useState(null);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setOffers(unwrap(await offersAPI.list())); }
    catch (e) { setError(e?.response?.data?.message||'GET /api/offers failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = k => v => setForm(p => ({ ...p, [k]: typeof v==='object'&&v?.target?v.target.value:v }));

  const openAdd  = () => { setEditItem(null); setForm({ type:'PERCENT', emoji:'🎉', color:'#E8420A', isActive:true }); setShowModal(true); };
  const openEdit = o => {
    setEditItem(o);
    setForm({ titleEn:o.titleEn||o.title||'', titleTe:o.titleTe||'', type:o.type||'PERCENT', value:o.value||o.discount||'', minOrder:o.minOrder||'', maxDiscount:o.maxDiscount||'', validTill:o.validTill||'', emoji:o.emoji||'🎉', color:o.color||'#E8420A', isActive:o.isActive!==false });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.titleEn?.trim()) { toast('English title required','error'); return; }
    setSaving(true);
    try {
      const p = { titleEn:form.titleEn.trim(), titleTe:form.titleTe||'', type:form.type||'PERCENT', value:parseFloat(form.value||0), minOrder:parseFloat(form.minOrder||0), maxDiscount:parseFloat(form.maxDiscount||0), validTill:form.validTill||'', emoji:form.emoji||'🎉', color:form.color||'#E8420A', isActive:form.isActive!==false };
      if (editItem) { await offersAPI.update(editItem.id||editItem.Id, p); toast('Offer updated ✓'); }
      else { await offersAPI.create(p); toast('Offer created ✓'); }
      setShowModal(false); setForm({}); setEditItem(null); load();
    } catch (e) { toast(e?.response?.data?.message||'Save failed','error'); }
    finally { setSaving(false); }
  };

  const doDelete = async o => { try { await offersAPI.delete(o.id||o.Id); toast('Deleted'); load(); } catch(e) { toast(e?.response?.data?.message||'Failed','error'); } setConfirm(null); };
  const toggle   = async o => { try { await offersAPI.toggleActive(o.id||o.Id); load(); } catch(e) { toast('Toggle failed','error'); } };

  const badgeText = o => o.type==='PERCENT'?`${o.value||o.discount}% OFF`:o.type==='FLAT'?`₹${o.value||o.discount} OFF`:o.type==='FREE_DELIVERY'?'FREE DELIVERY':`${o.type}`;

  return (
    <div>
      <ToastContainer />
      <ConfirmDialog open={!!confirm} title="Delete Offer" message={`Delete "${confirm?.titleEn||confirm?.title}"?`} danger onConfirm={() => doDelete(confirm)} onCancel={() => setConfirm(null)} />
      <PageHeader title="Offers" subtitle={`${offers.filter(o=>o.isActive!==false).length} active — GET /api/offers`}
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" onClick={openAdd}><i className="ti ti-plus" aria-hidden="true" /> Create Offer</Button></div>} />
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&(
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(270px,1fr))', gap:12 }}>
          {offers.map(o => (
            <Card key={o.id||o.Id} style={{ opacity:o.isActive!==false?1:0.55 }}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
                <div style={{ width:46, height:46, borderRadius:12, background:(o.color||'#E8420A')+'22', display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, flexShrink:0 }}>{o.emoji||'🎉'}</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:500, fontSize:13 }}>{o.titleEn||o.title||'—'}</div>
                  <div style={{ fontSize:11, color:CLR.text3, fontFamily:"'Noto Sans Telugu',system-ui" }}>{o.titleTe||''}</div>
                </div>
              </div>
              <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:10 }}>
                <Badge color="gray">{o.type}</Badge>
                <span style={{ fontWeight:500, fontSize:14, color:o.color||'#E8420A' }}>{badgeText(o)}</span>
                {o.minOrder?<Badge color="gray">Min ₹{o.minOrder}</Badge>:null}
              </div>
              {o.validTill&&<div style={{ fontSize:11, color:CLR.text3, marginBottom:10 }}>Valid till {o.validTill}</div>}
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <div style={{ display:'flex', gap:6 }}>
                  <Button size="sm" variant="ghost" onClick={() => openEdit(o)}><i className="ti ti-edit" aria-hidden="true" /> Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => setConfirm(o)}><i className="ti ti-trash" aria-hidden="true" /></Button>
                </div>
                <Toggle checked={o.isActive!==false} onChange={() => toggle(o)} />
              </div>
            </Card>
          ))}
          {offers.length===0&&<div style={{ gridColumn:'1/-1', textAlign:'center', padding:60, color:CLR.text3 }}>No offers yet</div>}
        </div>
      )}

      <Modal open={showModal} onClose={() => { setShowModal(false); setForm({}); setEditItem(null); }} title={editItem?'Edit Offer':'Create Offer'} width={540}>
        <Alert type="info">{editItem?`PUT /api/offers/${editItem?.id}`:'POST /api/offers'}</Alert>
        <EmojiPicker label="Emoji" value={form.emoji} onChange={v => setForm(p => ({ ...p, emoji:v }))} />
        <FormRow>
          <Input label="Title (EN) *" value={form.titleEn||''} onChange={f('titleEn')} placeholder="Monsoon Sale" />
          <TeluguInput label="Title (TE)" value={form.titleTe||''} onChange={v => setForm(p => ({ ...p, titleTe:v }))} placeholder="వర్షాకాల సేల్" />
        </FormRow>
        <FormRow>
          <Select label="Offer Type" value={form.type||'PERCENT'} onChange={f('type')}>
            <option value="PERCENT">Percent Off</option>
            <option value="FLAT">Flat Off</option>
            <option value="FREE_DELIVERY">Free Delivery</option>
            <option value="BOGO">Buy 1 Get 1</option>
          </Select>
          <Input label="Discount Value" type="number" value={form.value||''} onChange={f('value')} placeholder="30" />
        </FormRow>
        <FormRow>
          <Input label="Min Order (₹)" type="number" value={form.minOrder||''} onChange={f('minOrder')} placeholder="199" />
          <Input label="Max Discount (₹)" type="number" value={form.maxDiscount||''} onChange={f('maxDiscount')} placeholder="100" />
        </FormRow>
        <FormRow>
          <Input label="Valid Till" value={form.validTill||''} onChange={f('validTill')} placeholder="2025-12-31" type="date" />
          <ColorPicker label="Accent Colour" value={form.color} onChange={v => setForm(p => ({ ...p, color:v }))} />
        </FormRow>
        {/* Preview */}
        {form.titleEn && (
          <div style={{ marginBottom:14, padding:12, borderRadius:10, background:(form.color||'#E8420A')+'15', border:`1px solid ${(form.color||'#E8420A')}33`, display:'flex', alignItems:'center', gap:12 }}>
            <span style={{ fontSize:28 }}>{form.emoji||'🎉'}</span>
            <div>
              <div style={{ fontWeight:500, color:form.color||'#E8420A' }}>{form.titleEn}</div>
              <div style={{ fontSize:13, fontWeight:500 }}>{form.type==='PERCENT'?`${form.value||'?'}% OFF`:form.type==='FLAT'?`₹${form.value||'?'} OFF`:'FREE DELIVERY'}</div>
            </div>
          </div>
        )}
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={save} loading={saving}>{editItem?'Update':'Create'}</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowModal(false); setForm({}); setEditItem(null); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ── PROMO CODES ───────────────────────────────────────────────
export function PromoCodesPage() {
  const [promos,  setPromos]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [showModal,setShowModal]=useState(false);
  const [editItem, setEditItem]=useState(null);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const [confirm, setConfirm] = useState(null);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setPromos(unwrap(await promosAPI.list())); }
    catch (e) { setError(e?.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = k => v => setForm(p => ({ ...p, [k]: typeof v==='object'&&v?.target?v.target.value:v }));

  const openAdd  = () => { setEditItem(null); setForm({ type:'PERCENT', applicable:'ALL', perUserLimit:1, usageLimit:9999, isActive:true }); setShowModal(true); };
  const openEdit = p => {
    setEditItem(p);
    setForm({ code:p.code||p.Code||'', titleEn:p.titleEn||p.title||'', titleTe:p.titleTe||'', type:p.type||p.discountType||'PERCENT', value:p.value||p.discountValue||p.discount||'', minOrder:p.minOrder||p.minOrderValue||'', maxDiscount:p.maxDiscount||'', usageLimit:p.usageLimit||9999, perUserLimit:p.perUserLimit||1, applicable:p.applicable||p.applicableOn||'ALL', isActive:p.isActive!==false, validFrom:p.validFrom?p.validFrom.slice(0,10):'', validTill:p.validTill?p.validTill.slice(0,10):'' });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.code?.trim()||!form.titleEn?.trim()) { toast('Code and title required','error'); return; }
    setSaving(true);
    try {
      const p = { code:form.code.trim().toUpperCase(), titleEn:form.titleEn.trim(), titleTe:form.titleTe||'', type:form.type||'PERCENT', discountType:form.type||'PERCENT', value:parseFloat(form.value||0), discountValue:parseFloat(form.value||0), minOrder:parseFloat(form.minOrder||0), minOrderValue:parseFloat(form.minOrder||0), maxDiscount:parseFloat(form.maxDiscount||0), usageLimit:parseInt(form.usageLimit||9999), perUserLimit:parseInt(form.perUserLimit||1), applicable:form.applicable||'ALL', applicableOn:form.applicable||'ALL', isActive:form.isActive!==false, validFrom:form.validFrom||new Date().toISOString().slice(0,10), validTill:form.validTill||'' };
      if (editItem) { await promosAPI.update(editItem.id||editItem.Id, p); toast('Promo updated ✓'); }
      else { await promosAPI.create(p); toast('Promo created ✓'); }
      setShowModal(false); setForm({}); setEditItem(null); load();
    } catch (e) { toast(e?.response?.data?.message||'Save failed','error'); }
    finally { setSaving(false); }
  };

  const doDelete = async p => { try { await promosAPI.delete(p.id||p.Id); toast('Deleted'); load(); } catch(e) { toast(e?.response?.data?.message||'Failed','error'); } setConfirm(null); };
  const toggle   = async p => { try { await promosAPI.toggle(p.id||p.Id); load(); } catch(e) { toast('Toggle failed','error'); } };
  const copy     = code => { navigator.clipboard?.writeText(code); toast(`Copied: ${code}`); };

  const discountLabel = p => {
    const t = p.type||p.discountType||'PERCENT';
    const v = p.value||p.discountValue||p.discount||0;
    return t==='PERCENT'?`${v}% OFF`:t==='FLAT'?`₹${v} OFF`:t==='FREE_DELIVERY'?'FREE DEL':'—';
  };

  return (
    <div>
      <ToastContainer />
      <ConfirmDialog open={!!confirm} title="Delete Promo Code" message={`Delete code "${confirm?.code}"?`} danger onConfirm={() => doDelete(confirm)} onCancel={() => setConfirm(null)} />
      <PageHeader title="Promo Codes" subtitle={`${promos.filter(p=>p.isActive!==false).length} active`}
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" onClick={openAdd}><i className="ti ti-plus" aria-hidden="true" /> Create</Button></div>} />
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&(
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(270px,1fr))', gap:12 }}>
          {promos.map(p => (
            <Card key={p.id||p.Id} style={{ opacity:p.isActive!==false?1:0.55, borderTop:`3px solid ${p.color||'#E8420A'}` }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
                <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                  <span style={{ fontFamily:'monospace', fontSize:15, fontWeight:500, letterSpacing:2, color:p.color||'#E8420A' }}>{p.code||p.Code}</span>
                  <button onClick={() => copy(p.code||p.Code)} style={{ background:'none', border:'none', cursor:'pointer', color:CLR.text3, padding:2 }}><i className="ti ti-copy" style={{ fontSize:13 }} aria-hidden="true" /></button>
                </div>
                <div style={{ display:'flex', gap:4 }}>
                  <Button size="sm" variant="ghost" onClick={() => openEdit(p)}><i className="ti ti-edit" aria-hidden="true" /></Button>
                  <Button size="sm" variant="danger" onClick={() => setConfirm(p)}><i className="ti ti-trash" aria-hidden="true" /></Button>
                </div>
              </div>
              <div style={{ fontWeight:500, fontSize:13, marginBottom:6 }}>{p.titleEn||p.title}</div>
              {p.titleTe && <div style={{ fontSize:11, color:CLR.text3, fontFamily:"'Noto Sans Telugu',system-ui", marginBottom:6 }}>{p.titleTe}</div>}
              <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:8 }}>
                <Badge color="gray">{p.type||p.discountType}</Badge>
                <span style={{ fontWeight:500, color:p.color||'#E8420A' }}>{discountLabel(p)}</span>
                <Badge color="purple">{p.applicable||p.applicableOn||'ALL'}</Badge>
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:CLR.text3, alignItems:'center' }}>
                <span>{(p.usedCount||p.usageCount||p.uses||0).toLocaleString()} / {(p.usageLimit||'∞').toLocaleString()} used</span>
                <Toggle checked={p.isActive!==false} onChange={() => toggle(p)} />
              </div>
            </Card>
          ))}
          {promos.length===0&&<div style={{ gridColumn:'1/-1', textAlign:'center', padding:60, color:CLR.text3 }}>No promo codes yet</div>}
        </div>
      )}

      <Modal open={showModal} onClose={() => { setShowModal(false); setForm({}); setEditItem(null); }} title={editItem?`Edit — ${editItem.code}`:'Create Promo Code'} width={560}>
        <Alert type="info">{editItem?`PUT /api/promo-codes/${editItem?.id}`:'POST /api/promo-codes'}</Alert>
        <FormRow>
          <Input label="Code *" value={form.code||''} onChange={f('code')} placeholder="SAVE50" style={{ textTransform:'uppercase', fontFamily:'monospace', letterSpacing:2 }} />
          <Input label="Title (EN) *" value={form.titleEn||''} onChange={f('titleEn')} placeholder="Welcome Sale" />
        </FormRow>
        <TeluguInput label="Title (Telugu)" value={form.titleTe||''} onChange={v => setForm(p => ({ ...p, titleTe:v }))} placeholder="స్వాగత సేల్" />
        <FormRow>
          <Select label="Discount Type" value={form.type||'PERCENT'} onChange={f('type')}>
            <option value="PERCENT">Percent Off</option>
            <option value="FLAT">Flat Off (₹)</option>
            <option value="FREE_DELIVERY">Free Delivery</option>
          </Select>
          <Input label="Value" type="number" value={form.value||''} onChange={f('value')} placeholder="20" />
        </FormRow>
        <FormRow>
          <Input label="Min Order (₹)" type="number" value={form.minOrder||''} onChange={f('minOrder')} placeholder="199" />
          <Input label="Max Discount (₹)" type="number" value={form.maxDiscount||''} onChange={f('maxDiscount')} placeholder="100" />
        </FormRow>
        <FormRow>
          <Select label="Applicable On" value={form.applicable||'ALL'} onChange={f('applicable')}>
            <option value="ALL">ALL</option>
            <option value="GROCERY">GROCERY only</option>
            <option value="SERVICE">SERVICE only</option>
            <option value="FIRST_ORDER">First Order only</option>
          </Select>
          <Input label="Per-User Limit" type="number" value={form.perUserLimit||1} onChange={f('perUserLimit')} placeholder="1" />
        </FormRow>
        <FormRow>
          <Input label="Global Usage Limit" type="number" value={form.usageLimit||''} onChange={f('usageLimit')} placeholder="9999" />
        </FormRow>
        <FormRow>
          <Input label="Valid From" type="date" value={form.validFrom||''} onChange={f('validFrom')} />
          <Input label="Valid Till" type="date" value={form.validTill||''} onChange={f('validTill')} />
        </FormRow>
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={save} loading={saving}>{editItem?'Update':'Create'}</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowModal(false); setForm({}); setEditItem(null); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ── VENDOR PLANS ──────────────────────────────────────────────
export function VendorPlansPage() {
  const [plans,   setPlans]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [showModal,setShowModal]=useState(false);
  const [editItem, setEditItem]=useState(null);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setPlans(unwrap(await plansAPI.list())); }
    catch (e) { setError(e?.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = k => v => setForm(p => ({ ...p, [k]: typeof v==='object'&&v?.target?v.target.value:v }));
  const openAdd  = () => { setEditItem(null); setForm({ color:'#1A56DB', emoji:'📦', commissionPct:15, maxProducts:100, maxDeliveryBoys:3 }); setShowModal(true); };
  const openEdit = p => {
    setEditItem(p);
    setForm({ name:p.name||'', code:p.code||'', price:p.price||0, commissionPct:p.commissionPct||p.commission||15, maxProducts:p.maxProducts||100, maxOrders:p.maxOrders||500, maxDeliveryBoys:p.maxDeliveryBoys||3, description:p.description||'', color:p.color||'#1A56DB', emoji:p.emoji||'📦', canCreateOffers:p.canCreateOffers||false, canCreatePromoCodes:p.canCreatePromoCodes||false, featuredListing:p.featuredListing||false, analyticsDashboard:p.analyticsDashboard||false });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.name?.trim()) { toast('Plan name required','error'); return; }
    setSaving(true);
    try {
      const p = { name:form.name.trim(), code:(form.code||form.name).toUpperCase(), price:parseFloat(form.price||0), commissionPct:parseFloat(form.commissionPct||15), maxProducts:parseInt(form.maxProducts||100), maxOrders:parseInt(form.maxOrders||500), maxDeliveryBoys:parseInt(form.maxDeliveryBoys||3), description:form.description||'', color:form.color||'#1A56DB', emoji:form.emoji||'📦', canCreateOffers:!!form.canCreateOffers, canCreatePromoCodes:!!form.canCreatePromoCodes, featuredListing:!!form.featuredListing, analyticsDashboard:!!form.analyticsDashboard };
      if (editItem) { await plansAPI.update(editItem.id||editItem.Id, p); toast('Plan updated ✓'); }
      else { await plansAPI.create(p); toast('Plan created ✓'); }
      setShowModal(false); setForm({}); setEditItem(null); load();
    } catch (e) { toast(e?.response?.data?.message||'Save failed','error'); }
    finally { setSaving(false); }
  };

  const features = p => [
    [`${p.commissionPct||p.commission}% commission`, 'ti-percent'],
    [`${p.maxProducts===9999||p.maxProducts===99999?'Unlimited':p.maxProducts} products`, 'ti-shopping-cart'],
    [`${p.maxDeliveryBoys} delivery boys`, 'ti-bike'],
    [p.canCreateOffers?'Create offers':'No offers', 'ti-gift'],
    [p.canCreatePromoCodes?'Promo codes':'No promo codes', 'ti-ticket'],
    [p.analyticsDashboard?'Full analytics':'Basic stats', 'ti-chart-bar'],
    [p.featuredListing?'Featured listing':'Standard listing', 'ti-star'],
  ];

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Vendor Plans" subtitle="Subscription plans for vendors — GET /api/vendor-plans"
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" onClick={openAdd}><i className="ti ti-plus" aria-hidden="true" /> Add Plan</Button></div>} />
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&(
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(230px,1fr))', gap:12 }}>
          {plans.map(p => (
            <Card key={p.id||p.Id} style={{ border:p.isFeatured?`2px solid ${p.color||'#E8420A'}`:`0.5px solid ${CLR.border}` }}>
              {p.isFeatured&&<div style={{ background:CLR.orangeL, color:CLR.orangeD, fontSize:10, fontWeight:500, padding:'3px 10px', borderRadius:8, marginBottom:10, display:'inline-block' }}>Most Popular</div>}
              <div style={{ fontSize:26, marginBottom:6 }}>{p.emoji||'📦'}</div>
              <div style={{ fontSize:15, fontWeight:500, color:p.color||'#1A56DB', marginBottom:4 }}>{p.name}</div>
              <div style={{ fontSize:12, color:CLR.text3, marginBottom:8 }}>{p.description}</div>
              <div style={{ fontSize:22, fontWeight:500, marginBottom:12 }}>{p.price===0?'Free':`₹${Number(p.price).toLocaleString()}`}{p.price>0&&<span style={{ fontSize:12, color:CLR.text3, fontWeight:400 }}>/mo</span>}</div>
              <div style={{ borderTop:`0.5px solid ${CLR.border}`, paddingTop:10, marginBottom:12 }}>
                {features(p).map(([t,ic]) => (
                  <div key={t} style={{ display:'flex', alignItems:'center', gap:7, padding:'4px 0', fontSize:12, color:CLR.text2 }}>
                    <i className={`ti ${ic}`} style={{ fontSize:13, color:p.color||'#1A56DB' }} aria-hidden="true" />{t}
                  </div>
                ))}
              </div>
              <Button size="sm" style={{ width:'100%' }} onClick={() => openEdit(p)}><i className="ti ti-edit" aria-hidden="true" /> Edit Plan</Button>
            </Card>
          ))}
          {plans.length===0&&<div style={{ gridColumn:'1/-1', textAlign:'center', padding:60, color:CLR.text3 }}>No plans configured</div>}
        </div>
      )}

      <Modal open={showModal} onClose={() => { setShowModal(false); setForm({}); setEditItem(null); }} title={editItem?`Edit — ${editItem.name}`:'Add Plan'} width={540}>
        <Alert type="info">{editItem?`PUT /api/vendor-plans/${editItem?.id}`:'POST /api/vendor-plans'}</Alert>
        <EmojiPicker label="Emoji" value={form.emoji} onChange={v => setForm(p => ({ ...p, emoji:v }))} />
        <FormRow>
          <Input label="Plan Name *" value={form.name||''} onChange={f('name')} placeholder="Pro" />
          <Input label="Code" value={form.code||''} onChange={f('code')} placeholder="PRO" style={{ fontFamily:'monospace', textTransform:'uppercase' }} />
        </FormRow>
        <Input label="Description" value={form.description||''} onChange={f('description')} placeholder="Best for growing stores" />
        <FormRow>
          <Input label="Price / month (₹)" type="number" value={form.price||''} onChange={f('price')} placeholder="1499" />
          <Input label="Commission %" type="number" value={form.commissionPct||''} onChange={f('commissionPct')} placeholder="10" />
        </FormRow>
        <FormRow>
          <Input label="Max Products" type="number" value={form.maxProducts||''} onChange={f('maxProducts')} placeholder="500" />
          <Input label="Max Delivery Boys" type="number" value={form.maxDeliveryBoys||''} onChange={f('maxDeliveryBoys')} placeholder="10" />
        </FormRow>
        <ColorPicker label="Accent Colour" value={form.color} onChange={v => setForm(p => ({ ...p, color:v }))} />
        <SectionTitle>Feature flags</SectionTitle>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:14 }}>
          {[['canCreateOffers','Create offers'],['canCreatePromoCodes','Create promo codes'],['featuredListing','Featured listing'],['analyticsDashboard','Analytics dashboard']].map(([k,l]) => (
            <div key={k} style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 10px', background:'#F8F9FD', borderRadius:8, cursor:'pointer' }} onClick={() => setForm(p => ({ ...p, [k]:!p[k] }))}>
              <Toggle checked={!!form[k]} onChange={v => setForm(p => ({ ...p, [k]:v }))} />
              <span style={{ fontSize:12 }}>{l}</span>
            </div>
          ))}
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={save} loading={saving}>{editItem?'Update':'Create Plan'}</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowModal(false); setForm({}); setEditItem(null); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ── PINCODES ──────────────────────────────────────────────────
export function PincodesPage() {
  const [pins,    setPins]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [checkPin,setCheckPin]= useState('');
  const [checkRes,setCheckRes]= useState(null);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [editing, setEditing] = useState(null);
  const { toast, ToastContainer } = useToast();


 const load = useCallback(async () => {
  setLoading(true); 
  setError('');

  try {
    const data = unwrap(await pincodeAPI.list());

    const normalized = data.map(p => ({
      id: p.Id,
      pincode: p.Pincode_,
      area: p.Area,
      city: p.City,
      state: p.State,
      deliveryEta: p.DeliveryEta,
      isActive: p.IsActive
    }));

    setPins(normalized);
  }
  catch (e) {
    setError(e?.response?.data?.message || 'Failed');
  }
  finally {
    setLoading(false);
  }
}, []);

useEffect(() => {
  load();
}, [load]);

  const f = k => e => setForm(p => ({ ...p, [k]:e.target.value }));

  const doCheck = async () => {
    if (!checkPin) return;
    try { const res = await pincodeAPI.check(checkPin); setCheckRes({ ok:true, data:res.data }); }
    catch(e) { setCheckRes({ ok:false, msg:e?.response?.data?.message||'Not serviceable' }); }
  };

  const addPin = async () => {
    if (!form.pincode?.trim()||!form.city?.trim()) { toast('Pincode and city required','error'); return; }
    setSaving(true);
    try {
      await pincodeAPI.create({ pincode:form.pincode.trim(), city:form.city.trim(), state:form.state||'', area:form.area||'', deliveryEta:parseInt(form.eta||20), isActive:true });
      toast('Pincode added ✓'); setShowAdd(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
    finally { setSaving(false); }
  };
  const updatePin = async () => {
  if (!form.pincode?.trim() || !form.city?.trim()) {
    toast('Pincode and city required', 'error');
    return;
  }

  setSaving(true);

  try {
    await pincodeAPI.update(editing.id, {
      pincode: form.pincode.trim(),
      city: form.city.trim(),
      state: form.state || '',
      area: form.area || '',
      deliveryEta: parseInt(form.eta || 20),
      isActive: true
    });

    toast('Pincode updated ✓');

    setShowAdd(false);
    setEditing(null);
    setForm({});

    load();
  }
  catch (e) {
    toast(e?.response?.data?.message || 'Failed', 'error');
  }
  finally {
    setSaving(false);
  }
};

  const deletePin = async p => {
    try { await pincodeAPI.delete(p.id||p.Id); toast('Deleted'); load(); }
    catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
    setConfirm(null);
  };

  const cols = [
    { header:'Pincode', render:r=><span style={{ fontFamily:'monospace', fontWeight:500 }}>{r.pincode}</span> },
    { header:'Area',    key:'area' },
    { header:'City',    key:'city' },
    { header:'State',   key:'state' },
    { header:'ETA',     render:r=><Badge color="blue">{r.deliveryEta||r.eta||'—'} min</Badge> },
    { header:'Active',  render:r=><Badge color={r.isActive!==false?'green':'red'}>{r.isActive!==false?'Active':'Inactive'}</Badge> },
   {  header:'', render:r=>(
    <div style={{ display:'flex', gap:8 }}>
      <Button
        size="sm"
        onClick={() => {
          setEditing(r);

          setForm({
            pincode: r.pincode,
            area: r.area,
            city: r.city,
            state: r.state,
            eta: r.deliveryEta
          });

          setShowAdd(true);
        }}
      >
        <i className="ti ti-edit" aria-hidden="true" />
      </Button>

      <Button
        size="sm"
        variant="danger"
        onClick={() => setConfirm(r)}
      >
        <i className="ti ti-trash" aria-hidden="true" />
      </Button>
    </div>
  )
},
  ];

  return (
    <div>
      <ToastContainer />
      <ConfirmDialog open={!!confirm} title="Remove Pincode" message={`Remove pincode ${confirm?.pincode}?`} danger onConfirm={() => deletePin(confirm)} onCancel={() => setConfirm(null)} />
      <PageHeader title="Pincodes" subtitle={`${pins.length} serviceable pincodes`}
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" onClick={() => { setForm({}); setShowAdd(true); }}><i className="ti ti-plus" aria-hidden="true" /> Add Pincode</Button></div>} />

      <Card style={{ marginBottom:14 }}>
        <CardHeader title="Serviceability checker" subtitle="GET /api/pincode/check?pincode=…" />
        <div style={{ display:'flex', gap:8, alignItems:'flex-end', marginBottom:10 }}>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:11, fontWeight:500, color:CLR.text2, marginBottom:4 }}>Enter pincode</div>
            <input value={checkPin} onChange={e => setCheckPin(e.target.value)} onKeyDown={e => e.key==='Enter'&&doCheck()} placeholder="500081"
              style={{ width:'100%', padding:'8px 10px', fontSize:13, border:`0.5px solid ${CLR.border2}`, borderRadius:8, outline:'none', fontFamily:'monospace' }} />
          </div>
          <Button onClick={doCheck}>Check</Button>
        </div>
        {checkRes && (
          <div style={{ padding:'10px 14px', borderRadius:8, background:checkRes.ok?CLR.greenL:CLR.redL, border:`0.5px solid ${checkRes.ok?CLR.green:CLR.red}`, fontSize:13 }}>
            {checkRes.ok
              ? <><strong style={{ color:'#085041' }}>✓ Serviceable!</strong> {checkRes.data?.area&&`${checkRes.data.area}, `}{checkRes.data?.city} — ETA: <strong>{checkRes.data?.deliveryEta||checkRes.data?.eta} min</strong></>
              : <><strong style={{ color:'#991B1B' }}>✗ Not serviceable.</strong> {checkRes.msg}</>}
          </div>
        )}
      </Card>

      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&<Card><Table columns={cols} data={pins} emptyText="No pincodes configured" /></Card>}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setForm({}); }} title={editing ? "Edit Pincode" : "Add Pincode"}width={460}>
        <Alert type="info">POST /api/pincodes</Alert>
        <FormRow>
          <Input label="Pincode *" value={form.pincode||''} onChange={f('pincode')} placeholder="500081" style={{ fontFamily:'monospace' }} />
          <Input label="Area" value={form.area||''} onChange={f('area')} placeholder="Banjara Hills" />
        </FormRow>
        <FormRow>
          <Input label="City *" value={form.city||''} onChange={f('city')} placeholder="Hyderabad" />
          <Input label="State" value={form.state||''} onChange={f('state')} placeholder="Telangana" />
        </FormRow>
        <Input label="Delivery ETA (minutes)" type="number" value={form.eta||''} onChange={f('eta')} placeholder="15" />
        <div style={{ display:'flex', gap:8 }}>
          <Button
  variant="primary"
  style={{ flex:1 }}
  onClick={editing ? updatePin : addPin}
  loading={saving}
>
  {editing ? 'Update Pincode' : 'Add Pincode'}
</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowAdd(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ── TRANSLATIONS ──────────────────────────────────────────────
export function TranslationsPage() {
  const [trans,   setTrans]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [lang,    setLang]    = useState('en');
  const [group,   setGroup]   = useState('All');
  const [editing, setEditing] = useState(null);
  const [editVal, setEditVal] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form,    setForm]    = useState({});
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setTrans(unwrap(await transAPI.list())); }
    catch (e) { setError(e?.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const groups = ['All', ...new Set(trans.map(t => t.group||t.Group||'other'))];
  const filtered = trans.filter(t => group==='All'||(t.group||t.Group||'other')===group);

  const saveEdit = async t => {
    try {
      await transAPI.update(t.key||t.Key, { [lang]:editVal });
      toast('Saved ✓'); setEditing(null); load();
    } catch (e) { toast(e?.response?.data?.message||'Save failed','error'); }
  };

  const addKey = async () => {
    if (!form.key?.trim()||!form.en?.trim()) { toast('Key and English value required','error'); return; }
    try {
      await transAPI.create({ key:form.key.trim(), group:form.group||'common', en:form.en, te:form.te||'' });
      toast('Key added ✓'); setShowAdd(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
  };

  const cols = [
    { header:'Group', render:r=><Badge color="purple">{r.group||r.Group||'—'}</Badge> },
    { header:'Key', render:r=><span style={{ fontFamily:'monospace', fontSize:11, color:CLR.blue }}>{r.key||r.Key}</span> },
    { header:lang==='en'?'English':'Telugu', render:r => (
      editing===(r.key||r.Key) ? (
        <div style={{ display:'flex', gap:6 }}>
          <input value={editVal} onChange={e => setEditVal(e.target.value)} autoFocus
            style={{ flex:1, padding:'5px 8px', fontSize:12, border:`0.5px solid ${CLR.border2}`, borderRadius:6, outline:'none', fontFamily:lang==='te'?"'Noto Sans Telugu',system-ui":'inherit' }} />
          <Button size="sm" variant="success" onClick={() => saveEdit(r)}><i className="ti ti-check" aria-hidden="true" /></Button>
          <Button size="sm" onClick={() => setEditing(null)}><i className="ti ti-x" aria-hidden="true" /></Button>
        </div>
      ) : (
        <span style={{ cursor:'text', fontFamily:lang==='te'?"'Noto Sans Telugu',system-ui":'inherit' }}
          onDoubleClick={() => { setEditing(r.key||r.Key); setEditVal(r[lang]||''); }}>
          {r[lang]||<span style={{ color:CLR.text3, fontStyle:'italic' }}>— not set —</span>}
        </span>
      )
    )},
    { header:'', render:r=><Button size="sm" variant="ghost" onClick={() => { setEditing(r.key||r.Key); setEditVal(r[lang]||''); }}><i className="ti ti-edit" aria-hidden="true" /></Button> },
  ];

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Translations" subtitle="EN/TE keys — used by Flutter mobile app"
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" size="sm" onClick={() => { setForm({ group:'common' }); setShowAdd(true); }}><i className="ti ti-plus" aria-hidden="true" /> Add Key</Button></div>} />

      <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap', alignItems:'center' }}>
        {['en','te'].map(l => (
          <button key={l} onClick={() => setLang(l)} style={{ padding:'5px 14px', borderRadius:8, fontFamily:'inherit', fontSize:12, cursor:'pointer', border:`0.5px solid ${lang===l?CLR.orange:CLR.border}`, background:lang===l?CLR.orangeL:'#F8F9FD', color:lang===l?CLR.orangeD:CLR.text2 }}>
            {l==='en'?'🌐 English':'🔤 Telugu (తెలుగు)'}
          </button>
        ))}
        <select value={group} onChange={e => setGroup(e.target.value)}
          style={{ padding:'5px 10px', fontSize:12, border:`0.5px solid ${CLR.border2}`, borderRadius:8, background:'#F8F9FD', fontFamily:'inherit', outline:'none' }}>
          {groups.map(g => <option key={g}>{g}</option>)}
        </select>
        <Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>
      </div>
      <Alert type="info">Double-click any value to edit it inline. Changes call PUT /api/translations/{'{key}'}.</Alert>
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&<Card><Table columns={cols} data={filtered} emptyText="No translation keys" /></Card>}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setEditing(null); setForm({}); }} title={editing ? "Edit Translation Key" : "Add Translation Key"} width={480}>
        <Alert type="info">POST /api/translations</Alert>
        <FormRow>
          <Select label="Group" value={form.group||'common'} onChange={e => setForm(p => ({ ...p, group:e.target.value }))}>
            <option>common</option><option>auth</option><option>home</option><option>cart</option>
            <option>booking</option><option>payment</option><option>status</option><option>errors</option>
          </Select>
          <Input label="Key *" value={form.key||''} onChange={e => setForm(p => ({ ...p, key:e.target.value }))} placeholder="common.save" style={{ fontFamily:'monospace' }} />
        </FormRow>
        <Input label="English Value *" value={form.en||''} onChange={e => setForm(p => ({ ...p, en:e.target.value }))} placeholder="Save" />
        <TeluguInput label="Telugu Value" value={form.te||''} onChange={v => setForm(p => ({ ...p, te:v }))} placeholder="సేవ్ చేయి" />
        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={addKey}>Add Key</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowAdd(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ── SETTINGS ──────────────────────────────────────────────────
export function SettingsPage() {
  const [settings, setSettings] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setSettings(unwrap(await adminAPI.settings())); }
    catch (e) { setError(e?.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const updateSetting = async (key, value) => {
    try { await adminAPI.updateSetting(key, value); toast('Setting saved ✓'); }
    catch (e) { toast(e?.response?.data?.message||'Failed','error'); }
  };

  const toggles = settings.filter(s => s.type==='toggle'||s.value==='true'||s.value==='false');
  const numbers = settings.filter(s => s.type==='number'||(!isNaN(parseFloat(s.value))&&s.value!=='true'&&s.value!=='false'&&s.type!=='toggle'));

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Settings" subtitle="PUT /api/admin/platform-settings/{key}" action={<Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>} />
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&(
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
          <Card>
            <CardHeader title="Feature toggles" />
            {toggles.length===0&&<div style={{ color:CLR.text3, fontSize:12 }}>No toggle settings returned by API</div>}
            {toggles.map(s => (
              <div key={s.key||s.Key} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 0', borderBottom:`0.5px solid #F0F1F8` }}>
                <div>
                  <div style={{ fontSize:13, fontWeight:500 }}>{s.label||s.description||s.key||s.Key}</div>
                  <div style={{ fontSize:10, color:CLR.text3, fontFamily:'monospace', marginTop:2 }}>{s.key||s.Key}</div>
                </div>
                <Toggle checked={s.value==='true'||s.value===true}
                  onChange={v => { setSettings(settings.map(x=>(x.key||x.Key)===(s.key||s.Key)?{...x,value:String(v)}:x)); updateSetting(s.key||s.Key, String(v)); }} />
              </div>
            ))}
          </Card>
          <Card>
            <CardHeader title="Business rules" />
            {numbers.length===0&&<div style={{ color:CLR.text3, fontSize:12 }}>No numeric settings returned by API</div>}
            {numbers.map(s => (
              <div key={s.key||s.Key} style={{ marginBottom:14 }}>
                <label style={{ display:'block', fontSize:11, fontWeight:500, color:CLR.text2, marginBottom:4 }}>{s.label||s.description||s.key||s.Key}</label>
                <div style={{ display:'flex', gap:8 }}>
                  <input type="number" defaultValue={s.value}
                    onBlur={e => updateSetting(s.key||s.Key, e.target.value)}
                    style={{ flex:1, padding:'8px 10px', fontSize:12, background:'#F8F9FD', border:`0.5px solid ${CLR.border2}`, borderRadius:8, outline:'none', fontFamily:'inherit' }} />
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}
      {!loading&&settings.length===0&&!error&&(
        <Alert type="info">Platform settings will appear here once configured in the API — GET /api/admin/platform-settings</Alert>
      )}
    </div>
  );
}

// ── AUDIT LOGS ────────────────────────────────────────────────
export function AuditLogsPage() {
  const [logs,    setLogs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [tab,     setTab]     = useState('booking');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = tab==='booking' ? await adminAPI.auditLogs({ pageSize:100 }) : null;
      setLogs(res ? unwrap(res) : []);
    } catch (e) { setError(e?.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  }, [tab]);
  useEffect(() => { load(); }, [load]);

  const cols = [
    { header:'ID',     render:r=><span style={{ fontFamily:'monospace', fontSize:11 }}>{r.id||r.Id||'—'}</span> },
    { header:'Entity', render:r=><span style={{ fontWeight:500 }}>{r.entityId||r.bookingId||r.orderId||r.promoCode||'—'}</span> },
    { header:'Event',  render:r=><span style={{ fontSize:12 }}>{r.event||r.statusFrom&&`${r.statusFrom} → ${r.statusTo}`||r.action||'—'}</span> },
    { header:'By',     render:r=><span style={{ fontSize:12, color:CLR.text2 }}>{r.changedBy||r.performedBy||r.userId||'System'}</span> },
    { header:'Time',   render:r=><span style={{ fontSize:11, color:CLR.text3 }}>{r.createdAt?new Date(r.createdAt).toLocaleString('en-IN'):'—'}</span> },
  ];

  return (
    <div>
      <PageHeader title="Audit Logs" subtitle="System event history" action={<Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>} />
      <div style={{ display:'flex', gap:8, marginBottom:14 }}>
        {[['booking','Booking Status Logs'],['delivery','Delivery Logs'],['promo','Promo Usage']].map(([k,l]) => (
          <button key={k} onClick={() => setTab(k)} style={{ padding:'5px 13px', borderRadius:8, fontSize:12, cursor:'pointer', fontFamily:'inherit', border:`0.5px solid ${tab===k?CLR.orange:CLR.border}`, background:tab===k?CLR.orangeL:'#F8F9FD', color:tab===k?CLR.orangeD:CLR.text2 }}>{l}</button>
        ))}
      </div>
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&<Card><Table columns={cols} data={logs} emptyText="No logs found" /></Card>}
    </div>
  );
}

// ── ADMIN USERS ───────────────────────────────────────────────
export function AdminUsersPage() {
  const [admins,  setAdmins]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [showAdd, setShowAdd] = useState(false);
const [editItem, setEditItem] = useState(null);
const [confirm, setConfirm] = useState(null);
const [form, setForm] = useState({});
const [saving, setSaving] = useState(false);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
  const res = await adminAPI.adminList();

  const data =
    res?.data ||
    [];

  setAdmins(data);
}
    catch (e) { setError(e?.response?.data?.message||'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = k => e => setForm(p => ({ ...p, [k]:e.target.value }));
  const openEdit = (r) => {
  setEditItem(r);

  setForm({
    name: r.User?.Name || '',
    phone: r.User?.Phone || '',
    email: r.User?.Email || '',
    role: r.Role || 'Support'
  });

  setShowAdd(true);
};

const saveAdmin = async () => {
  if (!form.name?.trim() || !form.phone?.trim()) {
    toast('Name and phone required', 'error');
    return;
  }

  setSaving(true);

  try {
    const payload = {
      name: form.name.trim(),
      phone: form.phone.replace(/\D/g, ''),
      email: form.email || '',
      role: form.role || 'Support'
    };

    if (editItem) {
      await adminAPI.updateAdmin(editItem.Id, payload);
      toast('Admin updated ✓');
    } else {
      await adminAPI.createAdmin(payload);
      toast('Admin created ✓');
    }

    setShowAdd(false);
    setForm({});
    setEditItem(null);

    load();
  } catch (e) {
    toast(e?.response?.data?.message || 'Failed', 'error');
  } finally {
    setSaving(false);
  }
};
const deleteAdmin = async (r) => {
  try {
    await adminAPI.deleteAdmin(r.Id);

    toast('Admin deleted ✓');

    load();
  } catch (e) {
    toast(
      e?.response?.data?.message || 'Delete failed',
      'error'
    );
  }

  setConfirm(null);
};

 const cols = [
  {
    header: 'Name',
    render: r => (
      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
        <div
          style={{
            width:28,
            height:28,
            borderRadius:'50%',
            background:CLR.orangeL,
            color:CLR.orange,
            display:'flex',
            alignItems:'center',
            justifyContent:'center',
            fontSize:11,
            fontWeight:500
          }}
        >
          {(r.User?.Name || '?')[0]}
        </div>

        <span style={{ fontWeight:500 }}>
          {r.User?.Name || '—'}
        </span>
      </div>
    )
  },

  {
    header:'Email',
    render:r => (
      <span style={{ fontSize:12 }}>
        {r.User?.Email || '—'}
      </span>
    )
  },

  {
    header:'Phone',
    render:r => (
      <span style={{ fontSize:12 }}>
        {r.User?.Phone || '—'}
      </span>
    )
  },

  {
    header:'Role',
    render:r => (
      <Badge
        color={
          r.Role === 'SuperAdmin'
            ? 'red'
            : r.Role === 'Admin'
            ? 'orange'
            : 'gray'
        }
      >
        {r.Role || '—'}
      </Badge>
    )
  },

  {
    header:'Status',
    render:r => (
      <Badge color={r.IsActive ? 'green' : 'red'}>
        {r.IsActive ? 'Active' : 'Inactive'}
      </Badge>
    )
  },
  {
  header:'Actions',
  render:r => (
    <div style={{ display:'flex', gap:4 }}>      
      <Button
        size="sm"                                             
        variant="ghost"
        onClick={() => openEdit(r)}
      >
        <i className="ti ti-edit" />
      </Button>

      <Button
        size="sm"
        variant="danger"
        onClick={() => setConfirm(r)}
      >
        <i className="ti ti-trash" />
      </Button>
    </div>
  )
}
];

  return (
    <div>
      <ToastContainer />
      <ConfirmDialog
  open={!!confirm}
  title="Delete Admin"
  message={`Delete "${confirm?.User?.Name}" ?`}
  danger
  onConfirm={() => deleteAdmin(confirm)}
  onCancel={() => setConfirm(null)}
/>
      <PageHeader title="Admin Users" subtitle="Portal access management — POST /api/admin/users"
        action={<div style={{ display:'flex', gap:8 }}><Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button><Button variant="primary" size="sm" onClick={() => { setEditItem(null);setForm({ role:'Support' }); setShowAdd(true); }}><i className="ti ti-plus" aria-hidden="true" /> Add Admin</Button></div>} />
      {error&&<ErrorState error={error} onRetry={load} />}
      {loading&&<Spinner />}
      {!loading&&!error&&<Card><Table columns={cols} data={admins} emptyText="No admin users" /></Card>}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setForm({}); }} title={editItem ? 'Edit Admin User' : 'Create Admin User'}width={460}>
        <Alert type="info">POST /api/admin/users — roles: SuperAdmin | Admin | Manager | Support | Analyst</Alert>
        <FormRow>
          <Input label="Name *" value={form.name||''} onChange={f('name')} placeholder="Support Agent" />
          <Input label="Phone *" value={form.phone||''} onChange={f('phone')} placeholder="9876543210" prefix="+91" />
        </FormRow>
        <FormRow>
          <Input label="Email" value={form.email||''} onChange={f('email')} placeholder="agent@babai.com" />
          <Select label="Role" value={form.role||'Support'} onChange={f('role')}>
            <option>SuperAdmin</option><option>Admin</option><option>Manager</option><option>Support</option><option>Analyst</option>
          </Select>
        </FormRow>
        <div style={{ display:'flex', gap:8 }}>
          <Button
  variant="primary"
  style={{ flex:1 }}
  onClick={saveAdmin}
  loading={saving}
>
  {editItem ? 'Update Admin' : 'Create Admin'}
</Button>
          <Button style={{ flex:1 }} onClick={() => { setShowAdd(false); setForm({});setEditItem(null); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

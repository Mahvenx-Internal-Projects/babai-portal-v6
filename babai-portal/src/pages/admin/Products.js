import React, { useState, useEffect, useCallback } from 'react';
import { productsAPI, catsAPI, unwrap } from '../../api';
import {
  Card, Table, Badge, Button, Modal, Input, Select, FormRow, Textarea,
  ImageUpload, EmojiPicker, TeluguInput, Toggle,
  useToast, Alert, Spinner, ErrorState, ConfirmDialog, SearchBox, FilterTabs, CLR
} from '../../components/ui';
import { PageHeader } from '../../components/layout';
import { translateToTelugu } from "../../utils/translate";

export default function ProductsPage({ vendorMode=false }) {
  const [products, setProducts] = useState([]);
  const [subCats,  setSubCats]  = useState([]);
  const [cats,     setCats]     = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [search,   setSearch]   = useState('');
  const [catFilter,setCatFilter]= useState('All');
  const [showModal,setShowModal]= useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form,     setForm]     = useState({});
  const [saving,   setSaving]   = useState(false);
  const [confirm,  setConfirm]  = useState(null);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
  setLoading(true);
  setError('');

  try {
    const [pRes, cRes] = await Promise.all([
      vendorMode
        ? productsAPI.list()
        : productsAPI.list({ pageSize: 200 }),
      catsAPI.list(),
    ]);

    const pList = unwrap(pRes);
    const cList = unwrap(cRes);
    const normalizedCats = cList.map(c => ({
  ...c,
  id: c.id ?? c.Id,
  nameEn: c.nameEn ?? c.NameEn,
  nameTe: c.nameTe ?? c.NameTe,
  emoji: c.emoji ?? c.Emoji,
}));

setCats(normalizedCats);

    const normalizedProducts = pList.map(p => ({
      ...p,

      id: p.id ?? p.Id,

      nameEn: p.nameEn ?? p.NameEn,
      nameTe: p.nameTe ?? p.NameTe,

      price: p.price ?? p.Price,
      mrp: p.mrp ?? p.Mrp,
      stock: p.stock ?? p.Stock,

      tagEn: p.tagEn ?? p.TagEn,
      tagTe: p.tagTe ?? p.TagTe,

      unit: p.unit ?? p.Unit,
      emoji: p.emoji ?? p.Emoji,

      isActive: p.isActive ?? p.IsActive,

      createdAt: p.createdAt ?? p.CreatedAt,

      subCategoryId: p.subCategoryId ?? p.SubCategoryId,
      subCategory: p.subCategory ?? p.SubCategory,
    }));

    setProducts(normalizedProducts);
    setCats(normalizedCats);

    const allSubs = await Promise.all(
      cList.map(c =>
        catsAPI
          .subList(c.id || c.Id)
          .then(r =>
            unwrap(r).map(s => ({
              ...s,

              id: s.id ?? s.Id,

              nameEn: s.nameEn ?? s.NameEn,
              nameTe: s.nameTe ?? s.NameTe,

              emoji: s.emoji ?? s.Emoji,

              catName:
                c.nameEn ??
                c.NameEn ??
                c.name ??
                c.Name,

              catId: c.id ?? c.Id,
            }))
          )
          .catch(() => [])
      )
    );

    console.log("Sub Categories:", allSubs.flat());

    setSubCats(allSubs.flat());

  } catch (e) {
    setError(
      e?.response?.data?.message ||
      'Failed to load products'
    );
  } finally {
    setLoading(false);
  }
}, [vendorMode]);

  useEffect(() => { load(); }, [load]);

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
  const catNames = ['All', ...cats.map(c => c.nameEn||c.name)];

  const filtered = products.filter(p => {
    const name = (p.nameEn||p.name||'').toLowerCase();
    const matchS = !search || name.includes(search.toLowerCase());
    const matchC = catFilter==='All' || (p.categoryName||p.category?.name||p.subCategory?.category?.name||'')===catFilter ||
      subCats.find(s => (s.id||s.Id)===(p.subCategoryId||p.subCatId))?.catName===catFilter;
    return matchS && matchC;
  });

  const openAdd  = () => { setEditItem(null); setForm({ isActive:true, emoji:'📦', price:'', mrp:'', stock:'' }); setShowModal(true); };
  const openEdit = p => {
    setEditItem(p);
    setForm({
      nameEn: p.nameEn||p.name||'', nameTe: p.nameTe||'',
      emoji:  p.emoji||'📦', price: p.price||p.sellingPrice||'',
      mrp:    p.mrp||p.originalPrice||'', stock: p.stock||p.stockQuantity||'',
      unit:   p.unit||'', tag: p.tag||p.tagEn||'', tagTe: p.tagTe||'',
      subCategoryId: p.subCategoryId||p.subCatId||'',
      imageUrl: p.imageUrl||p.image||'', isActive: p.isActive!==false,
      description: p.description||'',
    });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.nameEn?.trim()) { toast('English name required','error'); return; }
    if (!form.price) { toast('Price required','error'); return; }
    setSaving(true);
    try {
      const payload = {
        nameEn: form.nameEn.trim(), nameTe: form.nameTe||'',
        emoji:  form.emoji||'📦', price: parseFloat(form.price),
        mrp:    parseFloat(form.mrp||form.price), stock: parseInt(form.stock||0),
        unit:   form.unit||'', tagEn: form.tag||'', tagTe: form.tagTe||'',
        subCategoryId: form.subCategoryId ? parseInt(form.subCategoryId) : null,
        imageUrl: form.imageUrl||'', isActive: form.isActive!==false,
        description: form.description||'',
      };
      if (editItem) { await productsAPI.update(editItem.id||editItem.Id, payload); toast('Product updated ✓'); }
      else { await productsAPI.create(payload); toast('Product created ✓'); }
      setShowModal(false); setForm({}); setEditItem(null); load();
    } catch (e) { toast(e?.response?.data?.message||'Save failed','error'); }
    finally { setSaving(false); }
  };

  const doDelete = async p => {
    try { await productsAPI.delete(p.id||p.Id); toast('Product deleted'); load(); }
    catch (e) { toast(e?.response?.data?.message||'Delete failed','error'); }
    setConfirm(null);
  };

  const toggle = async p => {
    try { await productsAPI.toggleActive(p.id||p.Id); toast(`${p.isActive!==false?'Deactivated':'Activated'}`); load(); }
    catch (e) { toast('Toggle failed','error'); }
  };

  const cols = [
    { header:'', render:r => (r.imageUrl||r.image)
        ? <img src={r.imageUrl||r.image} alt="" style={{ width:42, height:42, borderRadius:8, objectFit:'cover' }} />
        : <span style={{ fontSize:28, lineHeight:1 }}>{r.emoji||'📦'}</span> },
    { header:'Product', render:r=><div>
        <div style={{ fontWeight:500 }}>{r.nameEn||r.name||'—'}</div>
        <div style={{ fontSize:11, color:CLR.text3, fontFamily:"'Noto Sans Telugu',system-ui" }}>{r.nameTe||''}</div>
      </div> },
   { header:'Sub-cat', render:r=>{
    const sub = subCats.find(s => (s.id||s.Id) === (r.subCategoryId||r.subCatId));
    

    return (
      <Badge color="blue">
        {sub?.nameEn ||
         r.subCategory?.nameEn ||
         r.subCategory?.NameEn ||
         r.subCategoryName ||
         '—'}
      </Badge>
    );
}},
    { header:'Price', render:r=><span style={{ fontWeight:500 }}>₹{r.price||r.sellingPrice}</span> },
    { header:'MRP', render:r=><span style={{ color:CLR.text3, textDecoration:'line-through', fontSize:11 }}>₹{r.mrp||r.originalPrice}</span> },
    { header:'Stock', render:r=>{
        const qty = r.stock??r.stockQuantity??'—';
        return <span style={{ color:typeof qty==='number'&&qty<10?CLR.red:CLR.text, fontWeight:typeof qty==='number'&&qty<10?500:400 }}>{qty}</span>;
      }},
    { header:'Tag', render:r=>r.tagEn||r.tag ? <Badge color="green">{r.tagEn||r.tag}</Badge> : <span style={{ color:CLR.text3, fontSize:11 }}>—</span> },
    { header:'Active', render:r=><Toggle checked={r.isActive!==false} onChange={() => toggle(r)} /> },
    { header:'Actions', render:r=>(
      <div style={{ display:'flex', gap:4 }}>
        <Button size="sm" variant="ghost" onClick={() => openEdit(r)}><i className="ti ti-edit" aria-hidden="true" /></Button>
        <Button size="sm" variant="danger" onClick={() => setConfirm(r)}><i className="ti ti-trash" aria-hidden="true" /></Button>
      </div>
    )},
  ];

  return (
    <div>
      <ToastContainer />
      <ConfirmDialog open={!!confirm} title="Delete Product"
        message={`Delete "${confirm?.nameEn||confirm?.name}"?`}
        danger onConfirm={() => doDelete(confirm)} onCancel={() => setConfirm(null)} />

      <PageHeader title={vendorMode?'My Products':'Products'} subtitle={`${products.length} products — GET /api/products`}
        action={
          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            <SearchBox value={search} onChange={setSearch} placeholder="Search products…" />
            <Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>
            <Button variant="primary" onClick={openAdd}><i className="ti ti-plus" aria-hidden="true" /> Add Product</Button>
          </div>
        } />

      {cats.length > 1 && (
        <div style={{ marginBottom:14 }}>
          <FilterTabs tabs={catNames.slice(0,10)} active={catFilter} onChange={setCatFilter} />
        </div>
      )}

      {error && <ErrorState error={error} onRetry={load} />}
      {loading && <Spinner />}
      {!loading && !error && <Card><Table columns={cols} data={filtered} emptyText="No products found" /></Card>}

      <Modal open={showModal} onClose={() => { setShowModal(false); setForm({}); setEditItem(null); }}
        title={editItem ? `Edit — ${editItem.nameEn||editItem.name}` : 'Add Product'} width={580}>
        <Alert type="info">{vendorMode?(editItem?'PUT /api/vendors/my/products/{id}':'POST /api/vendors/my/products'):(editItem?`PUT /api/products/${editItem?.id}`:'POST /api/products')}</Alert>

        <ImageUpload label="Product Image" folder="products" value={form.imageUrl}
          onUpload={url => setForm(p => ({ ...p, imageUrl:url }))} />

        <EmojiPicker label="Emoji *" value={form.emoji} onChange={v => setForm(p => ({ ...p, emoji:v }))} />

        <FormRow>
          <Input label="Name (English) *" value={form.nameEn||''} onChange={f('nameEn')}  onChange={handleNameEnChange} placeholder="Farm Fresh Spinach" />
          <TeluguInput label="Name (Telugu)" value={form.nameTe||''} onChange={v => setForm(p => ({ ...p, nameTe:v }))} placeholder="తాజా పాలకూర" />
        </FormRow>

        <Select label="Sub-category" value={form.subCategoryId||''} onChange={f('subCategoryId')}>
          <option value="">Select sub-category</option>
          {subCats.map(s => <option key={s.id||s.Id} value={s.id||s.Id}>{s.catName} → {s.emoji} {s.nameEn||s.name}</option>)}
        </Select>

        <FormRow>
          <Input label="Selling Price (₹) *" type="number" value={form.price||''} onChange={f('price')} placeholder="28" />
          <Input label="MRP (₹)" type="number" value={form.mrp||''} onChange={f('mrp')} placeholder="40" />
        </FormRow>

        <FormRow>
          <Input label="Stock Qty" type="number" value={form.stock||''} onChange={f('stock')} placeholder="100" />
          <Input label="Unit" value={form.unit||''} onChange={f('unit')} placeholder="kg / pcs / litre" />
        </FormRow>

        <FormRow>
          <Input label="Tag (EN)" value={form.tag||''} onChange={f('tag')} placeholder="Organic / Fresh / Premium" />
          <TeluguInput label="Tag (TE)" value={form.tagTe||''} onChange={v => setForm(p => ({ ...p, tagTe:v }))} placeholder="సేంద్రీయ" />
        </FormRow>

        <Textarea label="Description" value={form.description||''} onChange={f('description')} placeholder="Product description…" rows={2} />

        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
          <Toggle checked={form.isActive!==false} onChange={v => setForm(p => ({ ...p, isActive:v }))} />
          <span style={{ fontSize:13 }}>Active (visible on app)</span>
        </div>

        {/* Price preview */}
        {form.price && (
          <div style={{ marginBottom:14, padding:10, background:'#F8F9FD', borderRadius:8, display:'flex', gap:12, alignItems:'center', fontSize:13 }}>
            <span style={{ fontSize:28 }}>{form.emoji||'📦'}</span>
            <div>
              <div style={{ fontWeight:500 }}>{form.nameEn||'Product Name'}</div>
              <div style={{ display:'flex', gap:8, alignItems:'center', marginTop:2 }}>
                <span style={{ fontWeight:500, fontSize:16 }}>₹{form.price}</span>
                {form.mrp && form.mrp > form.price && <>
                  <span style={{ textDecoration:'line-through', color:CLR.text3, fontSize:12 }}>₹{form.mrp}</span>
                  <Badge color="green">{Math.round((1-form.price/form.mrp)*100)}% off</Badge>
                </>}
              </div>
            </div>
          </div>
        )}

        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={save} loading={saving}>
            {editItem ? 'Update Product' : 'Add Product'}
          </Button>
          <Button style={{ flex:1 }} onClick={() => { setShowModal(false); setForm({}); setEditItem(null); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import { catsAPI, unwrap } from '../../api';
import {
  Card, CardHeader, Table, Badge, Button, Modal, Input, Select, FormRow,
  ImageUpload, EmojiPicker, ColorPicker, TeluguInput,
  useToast, Alert, Spinner, ErrorState, ConfirmDialog, SearchBox, CLR
} from '../../components/ui';
import { PageHeader } from '../../components/layout';
import { translateToTelugu } from "../../utils/translate";

// ═══════════════ CATEGORIES ═══════════════════════════════════
export function CategoriesPage() {
  const [cats,    setCats]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem,  setEditItem]  = useState(null);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const [confirm, setConfirm] = useState(null);
  const { toast, ToastContainer } = useToast();

 const load = useCallback(async () => {
  setLoading(true);
  setError('');

  try {
    const list = unwrap(await catsAPI.list());

    console.log("Categories API:", list);

    const normalized = list.map(c => ({
      ...c,

      id: c.id ?? c.Id,

      nameEn: c.nameEn ?? c.NameEn,
      nameTe: c.nameTe ?? c.NameTe,

      emoji: c.emoji ?? c.Emoji,

      type: c.type ?? c.Type,

      colorBg: c.colorBg ?? c.ColorBg,
      colorText: c.colorText ?? c.ColorText,

      imageUrl: c.imageUrl ?? c.ImageUrl,

      isActive: c.isActive ?? c.IsActive,

      sortOrder: c.sortOrder ?? c.SortOrder,
    }));

    setCats(normalized);

  } catch (e) {
    setError(
      e?.response?.data?.message ||
      'GET /api/categories failed'
    );
  } finally {
    setLoading(false);
  }
}, []);
  useEffect(() => { load(); }, [load]);

  const f = k => v => setForm(p => ({ ...p, [k]: typeof v === 'object' && v?.target ? v.target.value : v }));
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

  const openAdd  = () => { setEditItem(null); setForm({ colorBg:'#E6F9EE', colorText:'#1E9E4F', type:'grocery', emoji:'🛒' }); setShowModal(true); };
  const openEdit = c => {
    setEditItem(c);
   setForm({
  nameEn: c.nameEn || c.NameEn || c.name || '',
  nameTe: c.nameTe || c.NameTe || '',
  emoji: c.emoji || c.Emoji || '📦',
  type: c.type || c.Type || 'grocery',
  colorBg: c.colorBg || c.ColorBg || '#E6F9EE',
  colorText: c.colorText || c.ColorText || '#1E9E4F',
    });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.nameEn?.trim()) { toast('English name is required','error'); return; }
    setSaving(true);
    try {
      const payload = {
        nameEn: form.nameEn.trim(), nameTe: form.nameTe||'',
        emoji:  form.emoji||'📦',  type:    form.type||'grocery',
        colorBg: form.colorBg||'#E6F9EE', colorText: form.colorText||'#1E9E4F',
        imageUrl: form.imageUrl||'',
        slug: form.nameEn.trim().toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,''),
        sortOrder: parseInt(form.sortOrder)||0, isActive:true,
      };
      if (editItem) { await catsAPI.update(editItem.id||editItem.Id, payload); toast('Category updated ✓'); }
      else { await catsAPI.create(payload); toast('Category created ✓'); }
      setShowModal(false); setForm({}); setEditItem(null); load();
    } catch (e) { toast(e?.response?.data?.message||'Save failed','error'); }
    finally { setSaving(false); }
  };

  const deleteCat = async c => {
    try { await catsAPI.delete(c.id||c.Id); toast('Category deleted'); load(); }
    catch (e) { toast(e?.response?.data?.message||'Delete failed','error'); }
    setConfirm(null);
  };

  return (
    <div>
      <ToastContainer />
      <ConfirmDialog open={!!confirm} title="Delete Category"
        message={`Delete "${confirm?.nameEn||confirm?.name}"? All sub-categories will also be deleted.`}
        danger onConfirm={() => deleteCat(confirm)} onCancel={() => setConfirm(null)} />

      <PageHeader title="Categories" subtitle={`${cats.length} categories — GET /api/categories`}
        action={
          <div style={{ display:'flex', gap:8 }}>
            <Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>
            <Button variant="primary" onClick={openAdd}><i className="ti ti-plus" aria-hidden="true" /> Add Category</Button>
          </div>
        } />

      {error && <ErrorState error={error} onRetry={load} />}
      {loading && !error && <Spinner />}

      {!loading && !error && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:12 }}>
          {cats.map(cat => {
            const name   = cat.nameEn||cat.name||'—';
            const nameTe = cat.nameTe||'';
            const emoji  = cat.emoji||'📦';
            const bg     = cat.colorBg||cat.colorBackground||'#E6F9EE';
            const clr    = cat.colorText||CLR.green;
            const imgUrl = cat.imageUrl||cat.image||'';
            return (
              <Card key={cat.id||cat.Id}>
                {/* Preview header */}
                <div style={{ height:70, borderRadius:8, background:bg, display:'flex', alignItems:'center', justifyContent:'center', marginBottom:10, overflow:'hidden', position:'relative' }}>
                  {imgUrl
                    ? <img src={imgUrl} alt={name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                    : <span style={{ fontSize:34 }}>{emoji}</span>}
                  <div style={{ position:'absolute', top:6, right:6, background:'rgba(255,255,255,.85)', borderRadius:20, padding:'2px 8px', fontSize:10, fontWeight:500, color:clr }}>{cat.type||'grocery'}</div>
                </div>
                <div style={{ fontWeight:500, fontSize:14 }}>{name}</div>
                {nameTe && <div style={{ fontSize:12, color:CLR.text3, marginBottom:6, fontFamily:"'Noto Sans Telugu',system-ui" }}>{nameTe}</div>}
                <div style={{ display:'flex', gap:6, marginBottom:10, alignItems:'center' }}>
                  <div style={{ width:14, height:14, borderRadius:4, background:clr, flexShrink:0 }} />
                  <span style={{ fontSize:10, fontFamily:'monospace', color:CLR.text3 }}>{clr}</span>
                  {cat.productCount !== undefined && <Badge color="blue" style={{ marginLeft:'auto' }}>{cat.productCount} items</Badge>}
                </div>
                <div style={{ display:'flex', gap:6 }}>
                  <Button size="sm" style={{ flex:1 }} onClick={() => openEdit(cat)}><i className="ti ti-edit" aria-hidden="true" /> Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => setConfirm(cat)}><i className="ti ti-trash" aria-hidden="true" /></Button>
                </div>
              </Card>
            );
          })}
          {cats.length===0 && (
            <div style={{ gridColumn:'1/-1', textAlign:'center', padding:60, color:CLR.text3 }}>
              <i className="ti ti-category" style={{ fontSize:40, display:'block', marginBottom:12 }} aria-hidden="true" />
              No categories yet. Click "Add Category" to create one.
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      <Modal open={showModal} onClose={() => { setShowModal(false); setForm({}); setEditItem(null); }}
        title={editItem ? `Edit — ${editItem.nameEn||editItem.name}` : 'Add Category'} width={540}>
        <Alert type="info">{editItem ? `PUT /api/categories/${editItem?.id}` : 'POST /api/categories'}</Alert>

        <ImageUpload label="Category Image (optional)" folder="categories"
          value={form.imageUrl} onUpload={url => setForm(p => ({ ...p, imageUrl:url }))} />

        <EmojiPicker label="Emoji *" value={form.emoji} onChange={v => setForm(p => ({ ...p, emoji:v }))} />

        <FormRow>
          <Input label="Name (English) *" value={form.nameEn||''} onChange={f('nameEn')}   onChange={handleNameEnChange} placeholder="Grocery" />
          <TeluguInput label="Name (Telugu)" value={form.nameTe||''} onChange={v => setForm(p => ({ ...p, nameTe:v }))} placeholder="కిరాణా సామాగ్రి" />
        </FormRow>

        <Select label="Type *" value={form.type||'grocery'} onChange={f('type')}>
          <option value="grocery">Grocery</option>
          <option value="food">Food</option>
          <option value="service">Service</option>
          <option value="pharma">Pharma</option>
          <option value="beauty">Beauty</option>
        </Select>

        <FormRow>
          <ColorPicker label="Background Colour" value={form.colorBg} onChange={v => setForm(p => ({ ...p, colorBg:v }))} />
          <ColorPicker label="Text / Icon Colour" value={form.colorText} onChange={v => setForm(p => ({ ...p, colorText:v }))} />
        </FormRow>

        {/* Live preview */}
        <div style={{ marginBottom:14, padding:12, borderRadius:10, background:'#F8F9FD', border:`0.5px solid ${CLR.border}` }}>
          <div style={{ fontSize:11, color:CLR.text3, marginBottom:8 }}>Preview</div>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:60, height:60, borderRadius:12, background:form.colorBg||'#E6F9EE', display:'flex', alignItems:'center', justifyContent:'center', fontSize:30 }}>
              {form.emoji||'📦'}
            </div>
            <div>
              <div style={{ fontWeight:500, color:form.colorText||CLR.green, fontSize:14 }}>{form.nameEn||'Category Name'}</div>
              <div style={{ fontSize:12, color:CLR.text3, fontFamily:"'Noto Sans Telugu',system-ui" }}>{form.nameTe||'పేరు'}</div>
              <div style={{ fontSize:11, marginTop:3, background:form.colorBg, color:form.colorText, padding:'2px 8px', borderRadius:20, display:'inline-block' }}>{form.type||'grocery'}</div>
            </div>
          </div>
        </div>

        <Input label="Sort Order" type="number" value={form.sortOrder||''} onChange={f('sortOrder')} placeholder="1" />

        <div style={{ display:'flex', gap:8, paddingTop:4 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={save} loading={saving}>
            {editItem ? 'Update Category' : 'Create Category'}
          </Button>
          <Button style={{ flex:1 }} onClick={() => { setShowModal(false); setForm({}); setEditItem(null); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════ SUB-CATEGORIES ════════════════════════════════
export function SubCategoriesPage() {
  const [cats,    setCats]    = useState([]);
  const [subs,    setSubs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [search,  setSearch]  = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem,  setEditItem]  = useState(null);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const [confirm, setConfirm] = useState(null);
  const { toast, ToastContainer } = useToast();

const load = useCallback(async () => {
  setLoading(true);
  setError('');

  try {
    const catList = unwrap(await catsAPI.list());

    const normalizedCats = catList.map(c => ({
      ...c,
      id: c.id ?? c.Id,
      nameEn: c.nameEn ?? c.NameEn,
      nameTe: c.nameTe ?? c.NameTe,
      emoji: c.emoji ?? c.Emoji,
    }));

    setCats(normalizedCats);

    const allSubs = await Promise.all(
      normalizedCats.map(c =>
        catsAPI
          .subList(c.id)
          .then(r =>
            unwrap(r).map(s => ({
              ...s,

              id: s.id ?? s.Id,

              nameEn: s.nameEn ?? s.NameEn,
              nameTe: s.nameTe ?? s.NameTe,

              emoji: s.emoji ?? s.Emoji,

              sortOrder: s.sortOrder ?? s.SortOrder,

              categoryId:
                s.categoryId ??
                s.CategoryId ??
                c.id,

              parentName:
                c.nameEn,

              productCount:
                s.productCount ??
                s.ProductCount ??
                0,
            }))
          )
          .catch(() => [])
      )
    );

    console.log("Sub Categories:", allSubs.flat());

    setSubs(allSubs.flat());

  } catch (e) {
    setError(
      e?.response?.data?.message ||
      'Failed to load'
    );
  } finally {
    setLoading(false);
  }
}, []);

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
  const openAdd  = () => { setEditItem(null); setForm({}); setShowModal(true); };
  const openEdit = s => {
    setEditItem(s);
    setForm({ nameEn:s.nameEn||s.name||'', nameTe:s.nameTe||'', emoji:s.emoji||'📁', imageUrl:s.imageUrl||'', parentId:s.categoryId||s.parentId||'', sortOrder:s.sortOrder||0 });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.nameEn?.trim() || !form.parentId) { toast('Name and parent category are required','error'); return; }
    setSaving(true);
    try {
      const payload = { nameEn:form.nameEn.trim(), nameTe:form.nameTe||'', emoji:form.emoji||'📁', imageUrl:form.imageUrl||'', sortOrder:parseInt(form.sortOrder)||0, isActive:true };
      if (editItem) {
        await catsAPI.subUpdate(editItem.categoryId||editItem.parentId, editItem.id||editItem.Id, payload);
        toast('Sub-category updated ✓');
      } else {
        await catsAPI.subCreate(form.parentId, payload);
        toast('Sub-category created ✓');
      }
      setShowModal(false); setForm({}); setEditItem(null); load();
    } catch (e) { toast(e?.response?.data?.message||'Save failed','error'); }
    finally { setSaving(false); }
  };

  const deleteSub = async s => {
    try { await catsAPI.subDelete(s.categoryId||s.parentId, s.id||s.Id); toast('Deleted'); load(); }
    catch (e) { toast(e?.response?.data?.message||'Delete failed','error'); }
    setConfirm(null);
  };

  const filtered = subs.filter(s => {
    const matchCat = !catFilter || String(s.categoryId||s.parentId)===catFilter;
    const matchQ   = !search || (s.nameEn||s.name||'').toLowerCase().includes(search.toLowerCase());
    return matchCat && matchQ;
  });

  const cols = [
    { header:'', render:r => r.imageUrl ? <img src={r.imageUrl} alt="" style={{ width:36, height:36, borderRadius:8, objectFit:'cover' }} /> : <span style={{ fontSize:24 }}>{r.emoji||'📁'}</span> },
    { header:'Name (EN)', render:r=><span style={{ fontWeight:500 }}>{r.nameEn||r.name||'—'}</span> },
    { header:'Telugu',    render:r=><span style={{ fontFamily:"'Noto Sans Telugu',system-ui", fontSize:12 }}>{r.nameTe||'—'}</span> },
    { header:'Category',  render:r=><Badge color="blue">{r.parentName||'—'}</Badge> },
    { header:'Products',  render:r=><Badge color="gray">{r.productCount??'—'}</Badge> },
    { header:'Sort',      key:'sortOrder', style:{ color:CLR.text3, fontSize:12 } },
    { header:'Actions',   render:r=>(
      <div style={{ display:'flex', gap:4 }}>
        <Button size="sm" variant="ghost" onClick={() => openEdit(r)}><i className="ti ti-edit" aria-hidden="true" /></Button>
        <Button size="sm" variant="danger" onClick={() => setConfirm(r)}><i className="ti ti-trash" aria-hidden="true" /></Button>
      </div>
    )},
  ];

  return (
    <div>
      <ToastContainer />
      <ConfirmDialog open={!!confirm} title="Delete Sub-category"
        message={`Delete "${confirm?.nameEn||confirm?.name}"?`}
        danger onConfirm={() => deleteSub(confirm)} onCancel={() => setConfirm(null)} />

      <PageHeader title="Sub-categories" subtitle={`${subs.length} total`}
        action={
          <div style={{ display:'flex', gap:8 }}>
            <SearchBox value={search} onChange={setSearch} placeholder="Search…" width={180} />
            <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
              style={{ padding:'6px 10px', fontSize:12, border:`0.5px solid ${CLR.border2}`, borderRadius:8, background:CLR.bg, fontFamily:'inherit', outline:'none', cursor:'pointer' }}>
              <option value="">All Categories</option>
              {cats.map(c => <option key={c.id||c.Id} value={String(c.id||c.Id)}>{c.nameEn||c.name}</option>)}
            </select>
            <Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>
            <Button variant="primary" onClick={openAdd}><i className="ti ti-plus" aria-hidden="true" /> Add Sub-category</Button>
          </div>
        } />

      {error && <ErrorState error={error} onRetry={load} />}
      {loading && <Spinner />}
      {!loading && !error && <Card><Table columns={cols} data={filtered} emptyText="No sub-categories yet" /></Card>}

      <Modal open={showModal} onClose={() => { setShowModal(false); setForm({}); setEditItem(null); }}
        title={editItem ? `Edit — ${editItem.nameEn||editItem.name}` : 'Add Sub-category'} width={500}>
        <Alert type="info">{editItem ? `PUT /api/categories/{catId}/sub-categories/${editItem?.id}` : 'POST /api/categories/{catId}/sub-categories'}</Alert>

        <ImageUpload label="Image (optional)" folder="subcategories" value={form.imageUrl}
          onUpload={url => setForm(p => ({ ...p, imageUrl:url }))} />

        <EmojiPicker label="Emoji" value={form.emoji} onChange={v => setForm(p => ({ ...p, emoji:v }))} />

        <Select label="Parent Category *" value={form.parentId||''} onChange={f('parentId')}>
          <option value="">Select parent category</option>
          {cats.map(c => <option key={c.id||c.Id} value={c.id||c.Id}>{c.emoji} {c.nameEn||c.name}</option>)}
        </Select>

        <FormRow>
          <Input label="Name (English) *" value={form.nameEn||''}   onChange={handleNameEnChange} placeholder="Vegetables" />
          <TeluguInput label="Name (Telugu)" value={form.nameTe||''} onChange={v => setForm(p => ({ ...p, nameTe:v }))} placeholder="కూరగాయలు" />
        </FormRow>

        <Input label="Sort Order" type="number" value={form.sortOrder||''} onChange={f('sortOrder')} placeholder="1" />

        <div style={{ display:'flex', gap:8 }}>
          <Button variant="primary" style={{ flex:1 }} onClick={save} loading={saving}>
            {editItem ? 'Update' : 'Add Sub-category'}
          </Button>
          <Button style={{ flex:1 }} onClick={() => { setShowModal(false); setForm({}); setEditItem(null); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

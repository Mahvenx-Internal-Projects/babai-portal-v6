import React, { useState, useRef, useEffect } from 'react';

export const CLR = {
  orange:'#E8420A', orangeD:'#C2340A', orangeL:'#FFF0EB',
  green:'#1E9E4F', greenL:'#E6F9EE', blue:'#1A56DB', blueL:'#EEF4FF',
  purple:'#7C3AED', purpleL:'#F5F3FF', amber:'#F59E0B', amberL:'#FFF8E1',
  red:'#EF4444', redL:'#FFF0F0', text:'#1A1A2E', text2:'#4A4A68',
  text3:'#9090A8', border:'#E5E7F0', border2:'#D0D3E8', bg:'#F4F5FA', surface:'#fff',
};

const EMOJI_GROUPS = {
  'Food & Grocery':['🛒','🍱','💊','🍅','🥬','🥭','🍎','🍌','🧀','🥛','🧈','🍶','🌾','🍿','🥔','🥦','🧅','🫑','🥕','🌽','🥑','🍇','🍓','🍒','🍑','🫐','🍋','🍊','🥝','🍍','🥥','🍆','🧄','🫒','🫛','🧃','🫖','☕','🧁','🍰','🎂'],
  'Home & Clean':['🏠','🏡','🛋️','🛏️','🚿','🛁','🚽','🧹','🧺','🧻','🧼','🪣','🫧','🧽','🪥','🪞','🚪','🪟','🏗️','🔑','🗝️','🛗','🏘️'],
  'Tools & Work':['🔧','🔨','🪛','🪚','⚡','🔌','💡','🔦','🪝','🧲','⚙️','🛠️','🪜','🗑️','📦','📫','📋','📝','✏️','🖊️','🖥️','📱','💻'],
  'Beauty & Care':['💅','💆','🧖','💄','👗','👠','👜','🪒','🧴','🧹','💊','🩺','🌡️','💉','🧪','⚗️','🩹','🩻','🫀','🦷','👀','👂','🫁'],
  'Nature & Pet':['🌿','🌱','🌾','🍃','🌳','🌻','🌹','🌺','🐾','🐕','🐈','🐠','🦜','🐇','🌊','🌙','⭐','🌈','🌤️','❄️','🌍','🏔️'],
  'People':['👶','🧒','👦','👧','🧑','👩','👨','🧓','👴','👵','💪','🏋️','🚴','🤸','🧘','🏃','👩‍⚕️','👨‍⚕️','👩‍🍳','👨‍🍳','👷','🧑‍💼'],
  'Symbols':['❤️','⭐','✅','❌','🔴','🟢','🔵','🟡','🟠','🟣','💯','🎯','🚀','💡','💰','💳','🎁','🎉','🏆','🥇','🔔','📢','💬','🔖'],
};

const PRESET_COLORS = [
  '#E8420A','#C2340A','#F97316','#EAB308','#22C55E','#1E9E4F','#14B8A6',
  '#1A56DB','#3B82F6','#7C3AED','#A855F7','#EC4899','#D63FAF','#EF4444',
  '#1A1A2E','#4A4A68','#9090A8','#E5E7F0','#FFF0EB','#EEF4FF','#E6F9EE',
  '#FFF8E1','#FFF0F0','#F5F3FF','#FCE8F3','#FEF9C3','#F0F9FF','#FAEEDA',
];

export function EmojiPicker({ value, onChange, label }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab]   = useState('Food & Grocery');
  const [search, setSearch] = useState('');
  const ref = useRef();
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const allEmojis = Object.values(EMOJI_GROUPS).flat();
  const filtered  = search ? allEmojis.filter(e => e.includes(search)) : (EMOJI_GROUPS[tab]||[]);
  return (
    <div style={{ marginBottom:12, position:'relative' }} ref={ref}>
      {label && <div style={{ fontSize:11, fontWeight:500, color:CLR.text2, marginBottom:4 }}>{label}</div>}
      <div style={{ display:'flex', gap:8, alignItems:'center' }}>
        <button type="button" onClick={() => setOpen(o => !o)}
          style={{ width:44, height:40, fontSize:22, border:`1px solid ${CLR.border2}`, borderRadius:8, background:CLR.bg, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
          {value || '📦'}
        </button>
        <input value={value||''} onChange={e => onChange(e.target.value)} placeholder="Type or pick emoji"
          style={{ flex:1, padding:'8px 10px', fontSize:15, border:`0.5px solid ${CLR.border2}`, borderRadius:8, background:CLR.bg, outline:'none', fontFamily:'inherit' }} />
      </div>
      {open && (
        <div style={{ position:'absolute', zIndex:600, background:'#fff', border:`0.5px solid ${CLR.border2}`, borderRadius:14, boxShadow:'0 8px 32px rgba(0,0,0,.16)', width:300, padding:12, top:48, left:0 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search emoji…"
            style={{ width:'100%', padding:'6px 10px', fontSize:12, border:`0.5px solid ${CLR.border2}`, borderRadius:8, outline:'none', marginBottom:8, background:CLR.bg }} />
          {!search && (
            <div style={{ display:'flex', gap:3, flexWrap:'wrap', marginBottom:8 }}>
              {Object.keys(EMOJI_GROUPS).map(g => (
                <button key={g} type="button" onClick={() => setTab(g)}
                  style={{ padding:'3px 7px', borderRadius:20, fontSize:10, border:`0.5px solid ${tab===g?CLR.orange:CLR.border}`, background:tab===g?CLR.orangeL:CLR.bg, color:tab===g?CLR.orangeD:CLR.text2, cursor:'pointer', whiteSpace:'nowrap', fontFamily:'inherit' }}>
                  {g}
                </button>
              ))}
            </div>
          )}
          <div style={{ display:'flex', flexWrap:'wrap', gap:3, maxHeight:180, overflowY:'auto' }}>
            {filtered.map((em,i) => (
              <button key={i} type="button" onClick={() => { onChange(em); setOpen(false); setSearch(''); }}
                style={{ width:32, height:32, fontSize:18, border:`0.5px solid ${CLR.border}`, borderRadius:6, background:CLR.bg, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
                {em}
              </button>
            ))}
            {filtered.length===0 && <div style={{ fontSize:12, color:CLR.text3, padding:8 }}>No emoji found</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export function ColorPicker({ label, value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div style={{ marginBottom:12, position:'relative' }} ref={ref}>
      {label && <div style={{ fontSize:11, fontWeight:500, color:CLR.text2, marginBottom:4 }}>{label}</div>}
      <div style={{ display:'flex', gap:8, alignItems:'center' }}>
        <button type="button" onClick={() => setOpen(o => !o)}
          style={{ width:40, height:40, background:value||'#E8420A', borderRadius:8, border:`2px solid ${CLR.border2}`, cursor:'pointer', flexShrink:0 }} />
        <input value={value||''} onChange={e => onChange(e.target.value)} placeholder="#E8420A"
          style={{ flex:1, padding:'8px 10px', fontSize:13, fontFamily:'monospace', border:`0.5px solid ${CLR.border2}`, borderRadius:8, background:CLR.bg, outline:'none' }} />
      </div>
      {open && (
        <div style={{ position:'absolute', zIndex:600, background:'#fff', border:`0.5px solid ${CLR.border2}`, borderRadius:14, boxShadow:'0 8px 32px rgba(0,0,0,.16)', padding:14, width:238, top:48, left:0 }}>
          <div style={{ fontSize:11, fontWeight:500, color:CLR.text3, marginBottom:8 }}>Preset colours</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:6, marginBottom:10 }}>
            {PRESET_COLORS.map(c => (
              <button key={c} type="button" onClick={() => { onChange(c); setOpen(false); }}
                style={{ width:26, height:26, background:c, borderRadius:6, border:value===c?'2px solid #1A1A2E':'1px solid rgba(0,0,0,.12)', cursor:'pointer' }} />
            ))}
          </div>
          <div style={{ fontSize:11, fontWeight:500, color:CLR.text3, marginBottom:6 }}>Custom colour</div>
          <input type="color" value={value||'#E8420A'} onChange={e => onChange(e.target.value)}
            style={{ width:'100%', height:36, border:'none', cursor:'pointer', borderRadius:6 }} />
        </div>
      )}
    </div>
  );
}

export function TeluguInput({ label, value, onChange, placeholder, rows }) {
  const p = { value:value||'', onChange:e=>onChange(e.target.value), placeholder:placeholder||'తెలుగులో నమోదు చేయండి', lang:'te',
    style:{ width:'100%', padding:'8px 10px', fontSize:13, border:`0.5px solid ${CLR.border2}`, borderRadius:8, background:CLR.bg, outline:'none', fontFamily:"'Noto Sans Telugu',system-ui,sans-serif", resize:'vertical', color:CLR.text } };
  return (
    <div style={{ marginBottom:12 }}>
      {label && (
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4 }}>
          <span style={{ fontSize:11, fontWeight:500, color:CLR.text2 }}>{label}</span>
          <span style={{ fontSize:10, background:'#FFF8E1', color:'#633806', padding:'1px 7px', borderRadius:10, border:`0.5px solid ${CLR.amber}` }}>తె Telugu</span>
        </div>
      )}
      {rows ? <textarea rows={rows} {...p} /> : <input {...p} />}
    </div>
  );
}

export function Badge({ children, color='gray' }) {
  const M = { green:[CLR.greenL,'#085041'], orange:[CLR.orangeL,CLR.orangeD], blue:[CLR.blueL,'#0C447C'], purple:[CLR.purpleL,'#3C3489'], amber:[CLR.amberL,'#633806'], red:[CLR.redL,'#991B1B'], gray:['#F1F1F5','#5F5E5A'], pink:['#FDF2F8','#9D174D'] };
  const [bg,text] = M[color]||M.gray;
  return <span style={{ background:bg, color:text, padding:'2px 9px', borderRadius:20, fontSize:11, fontWeight:500, display:'inline-block', whiteSpace:'nowrap' }}>{children}</span>;
}

export function StatusBadge({ status }) {
  const M = { Delivered:'green',COMPLETED:'green',ACTIVE:'green',APPROVED:'green','Out for Delivery':'amber',Processing:'amber',IN_PROGRESS:'amber',ASSIGNED:'blue',CONFIRMED:'blue',Cancelled:'red',CANCELLED:'red',SUSPENDED:'red',Blocked:'red',INACTIVE:'red',PENDING:'gray',RESCHEDULED:'purple' };
  return <Badge color={M[status]||'gray'}>{String(status||'').replace(/_/g,' ')}</Badge>;
}

export function Card({ children, style }) {
  return <div style={{ background:CLR.surface, border:`0.5px solid ${CLR.border}`, borderRadius:12, padding:16, ...style }}>{children}</div>;
}

export function CardHeader({ title, subtitle, action }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:14 }}>
      <div><div style={{ fontWeight:500, fontSize:14, color:CLR.text }}>{title}</div>{subtitle&&<div style={{ fontSize:12, color:CLR.text3, marginTop:2 }}>{subtitle}</div>}</div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, sub, subColor, icon, iconBg, iconColor }) {
  return (
    <div style={{ background:'#F8F9FD', borderRadius:10, padding:'12px 14px' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
        <div style={{ fontSize:12, color:CLR.text3 }}>{label}</div>
        {icon && <div style={{ width:32, height:32, borderRadius:8, background:iconBg||CLR.orangeL, display:'flex', alignItems:'center', justifyContent:'center' }}><i className={`ti ${icon}`} style={{ fontSize:16, color:iconColor||CLR.orange }} aria-hidden="true" /></div>}
      </div>
      <div style={{ fontSize:22, fontWeight:500, color:CLR.text, letterSpacing:'-0.5px', marginBottom:4 }}>{value??'—'}</div>
      {sub&&<div style={{ fontSize:11, color:subColor||CLR.text3 }}>{sub}</div>}
    </div>
  );
}

export function Button({ children, onClick, variant='default', size='md', style, disabled, type='button', loading }) {
  const B = { display:'inline-flex', alignItems:'center', gap:5, fontFamily:'inherit', fontWeight:500, cursor:disabled||loading?'not-allowed':'pointer', border:'0.5px solid', borderRadius:8, opacity:disabled||loading?0.65:1, transition:'all .12s', lineHeight:1, whiteSpace:'nowrap' };
  const S = { sm:{padding:'4px 10px',fontSize:12}, md:{padding:'7px 14px',fontSize:13}, lg:{padding:'11px 20px',fontSize:14} };
  const V = { default:{background:'#F8F9FD',borderColor:CLR.border2,color:CLR.text}, primary:{background:CLR.orange,borderColor:CLR.orangeD,color:'#fff'}, success:{background:CLR.greenL,borderColor:CLR.green,color:'#085041'}, danger:{background:CLR.redL,borderColor:CLR.red,color:'#991B1B'}, ghost:{background:'transparent',borderColor:'transparent',color:CLR.text2}, info:{background:CLR.blueL,borderColor:CLR.blue,color:'#0C447C'} };
  return <button type={type} onClick={onClick} disabled={disabled||loading} style={{ ...B, ...S[size], ...V[variant], ...style }}>{loading&&<i className="ti ti-loader-2 ti-spin" style={{ fontSize:13 }} aria-hidden="true" />}{children}</button>;
}

export function Input({ label, id, error, style, prefix, ...props }) {
  return (
    <div style={{ marginBottom:12 }}>
      {label&&<label htmlFor={id} style={{ display:'block', fontSize:11, fontWeight:500, color:CLR.text2, marginBottom:4 }}>{label}</label>}
      <div style={{ display:'flex', alignItems:'stretch' }}>
        {prefix&&<div style={{ padding:'8px 10px', background:'#F0F1F8', border:`0.5px solid ${CLR.border2}`, borderRight:'none', borderRadius:'8px 0 0 8px', fontSize:12, color:CLR.text2, display:'flex', alignItems:'center' }}>{prefix}</div>}
        <input id={id} {...props} style={{ width:'100%', padding:'8px 10px', fontSize:13, color:CLR.text, background:CLR.bg, border:`0.5px solid ${error?CLR.red:CLR.border2}`, borderRadius:prefix?'0 8px 8px 0':8, outline:'none', fontFamily:'inherit', ...style }} />
      </div>
      {error&&<div style={{ fontSize:11, color:CLR.red, marginTop:3 }}>{error}</div>}
    </div>
  );
}

export function Textarea({ label, id, rows=3, ...props }) {
  return (
    <div style={{ marginBottom:12 }}>
      {label&&<label htmlFor={id} style={{ display:'block', fontSize:11, fontWeight:500, color:CLR.text2, marginBottom:4 }}>{label}</label>}
      <textarea id={id} rows={rows} {...props} style={{ width:'100%', padding:'8px 10px', fontSize:13, color:CLR.text, background:CLR.bg, border:`0.5px solid ${CLR.border2}`, borderRadius:8, outline:'none', fontFamily:'inherit', resize:'vertical' }} />
    </div>
  );
}

export function Select({ label, id, children, ...props }) {
  return (
    <div style={{ marginBottom:12 }}>
      {label&&<label htmlFor={id} style={{ display:'block', fontSize:11, fontWeight:500, color:CLR.text2, marginBottom:4 }}>{label}</label>}
      <select id={id} {...props} style={{ width:'100%', padding:'8px 10px', fontSize:13, color:CLR.text, background:CLR.bg, border:`0.5px solid ${CLR.border2}`, borderRadius:8, outline:'none', fontFamily:'inherit', cursor:'pointer' }}>{children}</select>
    </div>
  );
}

export function Toggle({ checked, onChange }) {
  return (
    <div onClick={() => onChange(!checked)} style={{ width:36, height:20, borderRadius:10, cursor:'pointer', position:'relative', background:checked?CLR.green:CLR.border2, transition:'background .2s', flexShrink:0 }}>
      <div style={{ position:'absolute', top:3, left:checked?19:3, width:14, height:14, borderRadius:'50%', background:'#fff', transition:'left .2s', boxShadow:'0 1px 3px rgba(0,0,0,.2)' }} />
    </div>
  );
}

export function ImageUpload({ label, onUpload, value, folder='general' }) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview]     = useState(value||'');
  const ref = useRef();
  useEffect(() => { if (value) setPreview(value); }, [value]);
  const handleFile = async e => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setPreview(ev.target.result);
    reader.readAsDataURL(file);
    setUploading(true);
    try {
      const { uploadAPI } = await import('../../api');
      const res = await uploadAPI.image(file, folder);
      const url = res.data?.url||res.data?.imageUrl||res.data?.filePath||preview;
      setPreview(url); if (onUpload) onUpload(url);
    } catch { if (onUpload) onUpload(preview); }
    finally { setUploading(false); }
  };
  return (
    <div style={{ marginBottom:12 }}>
      {label&&<div style={{ fontSize:11, fontWeight:500, color:CLR.text2, marginBottom:4 }}>{label}</div>}
      <div onClick={() => ref.current?.click()} style={{ border:`1.5px dashed ${CLR.border2}`, borderRadius:10, cursor:'pointer', padding:12, display:'flex', alignItems:'center', gap:12, background:'#F8F9FD' }}>
        {preview
          ? <img src={preview} alt="" style={{ width:56, height:56, borderRadius:8, objectFit:'cover' }} />
          : <div style={{ width:56, height:56, borderRadius:8, background:CLR.border, display:'flex', alignItems:'center', justifyContent:'center' }}><i className="ti ti-photo" style={{ fontSize:22, color:CLR.text3 }} aria-hidden="true" /></div>}
        <div>
          <div style={{ fontSize:13, fontWeight:500, color:CLR.text }}>{uploading?'Uploading…':'Click to upload image'}</div>
          <div style={{ fontSize:11, color:CLR.text3 }}>PNG, JPG, WebP · max 5 MB</div>
          <div style={{ fontSize:10, color:CLR.text3, fontFamily:'monospace' }}>POST /api/upload/image?folder={folder}</div>
        </div>
        {preview&&<button type="button" onClick={e => { e.stopPropagation(); setPreview(''); onUpload&&onUpload(''); }} style={{ marginLeft:'auto', background:CLR.redL, border:`0.5px solid ${CLR.red}`, borderRadius:6, padding:'3px 7px', cursor:'pointer', fontSize:11, color:'#991B1B' }}>Remove</button>}
      </div>
      <input ref={ref} type="file" accept="image/*" style={{ display:'none' }} onChange={handleFile} />
    </div>
  );
}

export function Modal({ open, onClose, title, children, width=520 }) {
  if (!open) return null;
  return (
    <div onClick={e => { if (e.target===e.currentTarget) onClose(); }} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.5)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ background:'#fff', borderRadius:14, border:`0.5px solid ${CLR.border2}`, width, maxWidth:'98vw', maxHeight:'92vh', overflowY:'auto', display:'flex', flexDirection:'column' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'14px 18px', borderBottom:`0.5px solid ${CLR.border}`, flexShrink:0 }}>
          <div style={{ fontWeight:500, fontSize:15 }}>{title}</div>
          <button onClick={onClose} style={{ background:'#F8F9FD', border:`0.5px solid ${CLR.border}`, borderRadius:6, width:26, height:26, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <i className="ti ti-x" style={{ fontSize:14 }} aria-hidden="true" />
          </button>
        </div>
        <div style={{ padding:18, overflowY:'auto' }}>{children}</div>
      </div>
    </div>
  );
}

export function Table({ columns, data=[], emptyText='No data', loading }) {
  return (
    <div style={{ border:`0.5px solid ${CLR.border}`, borderRadius:12, overflow:'auto' }}>
      <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12, background:'#fff', minWidth:500 }}>
        <thead>
          <tr style={{ background:'#F8F9FD' }}>
            {columns.map((c,i) => <th key={i} style={{ padding:'9px 12px', textAlign:'left', fontSize:11, fontWeight:500, color:CLR.text3, whiteSpace:'nowrap', borderBottom:`0.5px solid ${CLR.border}` }}>{c.header}</th>)}
          </tr>
        </thead>
        <tbody>
          {loading ? <tr><td colSpan={columns.length} style={{ padding:32, textAlign:'center', color:CLR.text3 }}><i className="ti ti-loader-2 ti-spin" style={{ fontSize:20 }} aria-hidden="true" /> Loading…</td></tr>
          : data.length===0 ? <tr><td colSpan={columns.length} style={{ padding:32, textAlign:'center', color:CLR.text3 }}>{emptyText}</td></tr>
          : data.map((row,ri) => (
            <tr key={ri} style={{ borderTop:`0.5px solid #F0F1F8` }}
              onMouseEnter={e => e.currentTarget.style.background='#FAFBFF'}
              onMouseLeave={e => e.currentTarget.style.background=''}>
              {columns.map((col,ci) => <td key={ci} style={{ padding:'9px 12px', color:CLR.text, verticalAlign:'middle', ...col.style }}>{col.render?col.render(row):row[col.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FilterTabs({ tabs, active, onChange }) {
  return (
    <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
      {tabs.map(tab => <button key={tab} onClick={() => onChange(tab)} style={{ padding:'5px 13px', borderRadius:8, fontSize:12, cursor:'pointer', fontFamily:'inherit', border:`0.5px solid ${active===tab?CLR.orange:CLR.border}`, background:active===tab?CLR.orangeL:'#F8F9FD', color:active===tab?CLR.orangeD:CLR.text2, fontWeight:active===tab?500:400 }}>{tab}</button>)}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder='Search…', width=220 }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:6, background:'#F8F9FD', border:`0.5px solid ${CLR.border2}`, borderRadius:8, padding:'6px 10px', width }}>
      <i className="ti ti-search" style={{ fontSize:14, color:CLR.text3 }} aria-hidden="true" />
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={{ background:'transparent', border:'none', outline:'none', fontSize:12, color:CLR.text, fontFamily:'inherit', width:'100%' }} />
      {value&&<button onClick={() => onChange('')} style={{ background:'none', border:'none', cursor:'pointer', color:CLR.text3, padding:0, lineHeight:1 }}>×</button>}
    </div>
  );
}

export function Alert({ type='info', children }) {
  const S = { info:[CLR.blueL,'#1A56DB','#0C447C'], success:[CLR.greenL,CLR.green,'#085041'], warning:[CLR.amberL,CLR.amber,'#633806'], danger:[CLR.redL,CLR.red,'#991B1B'] }[type]||[CLR.blueL,'#1A56DB','#0C447C'];
  return <div style={{ background:S[0], borderLeft:`3px solid ${S[1]}`, color:S[2], padding:'9px 12px', borderRadius:'0 8px 8px 0', fontSize:12, marginBottom:12, lineHeight:1.5 }}>{children}</div>;
}

export function useToast() {
  const [toasts, setToasts] = useState([]);
  const toast = (msg, type='success') => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id!==id)), 3500);
  };
  const ToastContainer = () => (
    <div style={{ position:'fixed', bottom:20, right:20, zIndex:9999, display:'flex', flexDirection:'column', gap:8 }}>
      {toasts.map(t => {
        const S = { success:[CLR.greenL,CLR.green,'#085041'], error:[CLR.redL,CLR.red,'#991B1B'], info:[CLR.blueL,CLR.blue,'#0C447C'] }[t.type]||[CLR.greenL,CLR.green,'#085041'];
        return <div key={t.id} style={{ padding:'10px 16px', borderRadius:10, fontSize:13, fontWeight:500, background:S[0], color:S[2], border:`0.5px solid ${S[1]}`, boxShadow:'0 2px 12px rgba(0,0,0,.1)', maxWidth:320 }}>{t.msg}</div>;
      })}
    </div>
  );
  return { toast, ToastContainer };
}

export function ConfirmDialog({ open, title, message, onConfirm, onCancel, danger }) {
  if (!open) return null;
  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.5)', zIndex:1100, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ background:'#fff', borderRadius:12, padding:24, width:380, border:`0.5px solid ${CLR.border2}` }}>
        <div style={{ fontWeight:500, fontSize:15, marginBottom:8 }}>{title}</div>
        <div style={{ fontSize:13, color:CLR.text2, marginBottom:20, lineHeight:1.5 }}>{message}</div>
        <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
          <Button onClick={onCancel}>Cancel</Button>
          <Button onClick={onConfirm} variant={danger?'danger':'primary'}>Confirm</Button>
        </div>
      </div>
    </div>
  );
}

export function FormRow({ children, cols=2 }) {
  return <div style={{ display:'grid', gridTemplateColumns:`repeat(${cols},1fr)`, gap:10 }}>{children}</div>;
}

export function ErrorState({ error, onRetry }) {
  return (
    <div style={{ textAlign:'center', padding:40, color:CLR.text3 }}>
      <i className="ti ti-wifi-off" style={{ fontSize:32, marginBottom:12, display:'block' }} aria-hidden="true" />
      <div style={{ fontSize:14, fontWeight:500, color:CLR.text2, marginBottom:6 }}>Failed to load</div>
      <div style={{ fontSize:12, marginBottom:16 }}>{error||'Check API server at http://204.168.159.160:8085'}</div>
      {onRetry&&<Button onClick={onRetry}><i className="ti ti-refresh" aria-hidden="true" /> Retry</Button>}
    </div>
  );
}

export function Spinner({ text='Loading…' }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:10, padding:40, color:CLR.text3 }}>
      <i className="ti ti-loader-2 ti-spin" style={{ fontSize:20 }} aria-hidden="true" />
      <span style={{ fontSize:13 }}>{text}</span>
    </div>
  );
}

export function SectionTitle({ children }) {
  return <div style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'.7px', color:CLR.text3, marginBottom:8, marginTop:4 }}>{children}</div>;
}

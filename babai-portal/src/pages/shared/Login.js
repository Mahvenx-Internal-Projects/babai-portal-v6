import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// ── DESIGN TOKENS ─────────────────────────────────────────────
const T = {
  orange:'#E8420A', orangeD:'#B83208', orangeL:'#FFF0EB',
  dark:'#1A1A2E', darkL:'#2D2D4E',
  purple:'#7C3AED', purpleL:'#F5F3FF',
  green:'#059669', greenL:'#D1FAE5',
  border:'#E5E7F0', border2:'#D0D3E8',
  text:'#1A1A2E', text2:'#4A4A68', text3:'#9090A8',
  bg:'#F4F5FA', surface:'#fff',
  red:'#EF4444', redL:'#FEE2E2',
};


// ── SHARED INPUT ───────────────────────────────────────────────
function Field({ label, icon, type='text', value, onChange, onKeyDown, placeholder, autoFocus, suffix }) {
  const [show, setShow] = useState(false);
  const isPass = type === 'password';
  return (
    <div style={{ marginBottom:14 }}>
      <label style={{ display:'block', fontSize:11, fontWeight:600, color:T.text2, marginBottom:5, letterSpacing:'.3px', textTransform:'uppercase' }}>{label}</label>
      <div style={{ display:'flex', alignItems:'center', background:T.surface, border:`1.5px solid ${T.border2}`, borderRadius:10, overflow:'hidden', transition:'border-color .15s' }}
        onFocus={()=>{}} >
        <div style={{ padding:'0 12px', color:T.text3, display:'flex', alignItems:'center', height:46, flexShrink:0 }}>
          <i className={`ti ${icon}`} style={{ fontSize:18 }} aria-hidden="true" />
        </div>
        <input
          value={value} onChange={onChange} onKeyDown={onKeyDown}
          type={isPass && !show ? 'password' : 'text'}
          placeholder={placeholder} autoFocus={autoFocus}
          style={{ flex:1, height:46, border:'none', outline:'none', fontSize:14, color:T.text, background:'transparent', fontFamily:'inherit' }}
        />

        {isPass && (
          <button type="button" onClick={() => setShow(s=>!s)}
            style={{ padding:'0 14px', height:46, background:'none', border:'none', cursor:'pointer', color:T.text3, display:'flex', alignItems:'center' }}>
            <i className={`ti ${show ? 'ti-eye-off' : 'ti-eye'}`} style={{ fontSize:16 }} aria-hidden="true" />
          </button>
        )}
        {suffix && <div style={{ padding:'0 12px', color:T.text3, fontSize:12 }}>{suffix}</div>}
      </div>
    </div>
  );
}

// ── ADMIN LOGIN ────────────────────────────────────────────────
export function AdminLogin() {
  const { loginWithPassword } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  async function handleLogin() {
    if (!username.trim() || !password) { setError('Please enter username and password'); return; }
    setError(''); setLoading(true);
    try {
      const { role } = await loginWithPassword(username.trim(), password);
      if (role === 'vendor') navigate('/vendor/dashboard');
      else navigate('/admin/dashboard');
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || 'Login failed. Check credentials.');
    } finally { setLoading(false); }
  }

  const keyDown = e => e.key === 'Enter' && handleLogin();

  return (
    <div style={{ minHeight:'100vh', display:'flex', fontFamily:'system-ui,-apple-system,sans-serif' }}>
      {/* Left panel */}
      <div style={{ width:'42%', background:`linear-gradient(160deg,${T.dark} 0%,${T.darkL} 50%,#3D2E6B 100%)`, display:'flex', flexDirection:'column', justifyContent:'space-between', padding:'40px 48px', position:'relative', overflow:'hidden' }}>
        {/* decorative circles */}
        <div style={{ position:'absolute', top:-80, right:-80, width:260, height:260, borderRadius:'50%', background:'rgba(255,255,255,.04)' }} />
        <div style={{ position:'absolute', bottom:40, left:-60, width:200, height:200, borderRadius:'50%', background:'rgba(232,66,10,.12)' }} />
        <div style={{ position:'absolute', top:'40%', right:-40, width:150, height:150, borderRadius:'50%', background:'rgba(124,58,237,.12)' }} />

        {/* Logo */}
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:48 }}>
            <div style={{ width:42, height:42, background:T.orange, borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <i className="ti ti-building-store" style={{ color:'#fff', fontSize:22 }} aria-hidden="true" />
            </div>
            <div>
              <div style={{ color:'#fff', fontSize:18, fontWeight:600 }}>Babai Bazaar</div>
              <div style={{ color:'rgba(255,255,255,.5)', fontSize:11 }}>Admin Portal</div>
            </div>
          </div>
          <div style={{ color:'#fff', fontSize:28, fontWeight:600, lineHeight:1.3, marginBottom:16 }}>
            Manage your<br />platform from<br />one place
          </div>
          <div style={{ color:'rgba(255,255,255,.55)', fontSize:14, lineHeight:1.7 }}>
            Orders · Bookings · Vendors<br />Products · Services · Analytics
          </div>
        </div>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          {[['ti-package','Orders','Real-time'],['ti-building-store','Vendors','Multi-city'],['ti-tool','Services','Urban-style'],['ti-currency-rupee','Payouts','Automated']].map(([ic,t,s])=>(
            <div key={t} style={{ background:'rgba(255,255,255,.07)', borderRadius:12, padding:'14px 16px', backdropFilter:'blur(4px)' }}>
              <i className={`ti ${ic}`} style={{ fontSize:20, color:T.orange, marginBottom:6, display:'block' }} aria-hidden="true" />
              <div style={{ color:'#fff', fontSize:13, fontWeight:500 }}>{t}</div>
              <div style={{ color:'rgba(255,255,255,.45)', fontSize:11 }}>{s}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — login form */}
      <div style={{ flex:1, background:T.bg, display:'flex', alignItems:'center', justifyContent:'center', padding:32 }}>
        <div style={{ width:'100%', maxWidth:400 }}>
          <div style={{ marginBottom:32 }}>
            <h1 style={{ fontSize:26, fontWeight:600, color:T.text, margin:'0 0 6px' }}>Welcome back</h1>
            <p style={{ fontSize:14, color:T.text3, margin:0 }}>Sign in to your admin account</p>
          </div>

          <div style={{ background:T.surface, borderRadius:16, border:`1px solid ${T.border}`, padding:28, boxShadow:'0 4px 24px rgba(0,0,0,.06)' }}>
            {error && (
              <div style={{ background:T.redL, border:`1px solid ${T.red}`, color:'#991B1B', borderRadius:10, padding:'10px 14px', marginBottom:18, fontSize:13, display:'flex', gap:8, alignItems:'flex-start', lineHeight:1.5 }}>
                <i className="ti ti-alert-circle" style={{ fontSize:16, flexShrink:0, marginTop:1 }} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <Field label="Username or Email" icon="ti-user" value={username} onChange={e=>setUsername(e.target.value)} onKeyDown={keyDown} placeholder="superadmin" autoFocus />
            <Field label="Password" icon="ti-lock" type="password" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={keyDown} placeholder="••••••••" />

            <button onClick={handleLogin} disabled={loading}
              style={{ width:'100%', padding:'13px', background:loading?T.text3:T.orange, color:'#fff', border:'none', borderRadius:10, fontSize:15, fontWeight:600, cursor:loading?'not-allowed':'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:8, marginTop:4, transition:'background .15s' }}>
              {loading ? <><i className="ti ti-loader-2" style={{ animation:'spin 1s linear infinite' }} aria-hidden="true" /> Signing in…</> : <><i className="ti ti-login" aria-hidden="true" /> Sign In</>}
            </button>

            {/* Divider */}
            <div style={{ display:'flex', alignItems:'center', gap:10, margin:'20px 0' }}>
              <div style={{ flex:1, height:1, background:T.border }} />
              <span style={{ fontSize:12, color:T.text3 }}>or</span>
              <div style={{ flex:1, height:1, background:T.border }} />
            </div>

            {/* OTP fallback */}
            <OtpSection accent={T.orange} onSuccess={(u,role) => { if(role==='vendor') navigate('/vendor/dashboard'); else navigate('/admin/dashboard'); }} />
          </div>

          {/* Portal switcher */}
          <div style={{ marginTop:20, display:'flex', gap:8 }}>
            <a href="/vendor/login" style={{ flex:1, padding:'10px', background:T.surface, border:`1px solid ${T.border}`, borderRadius:10, fontSize:12, color:T.text2, textAlign:'center', textDecoration:'none', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
              <i className="ti ti-building-store" style={{ fontSize:14, color:T.orange }} aria-hidden="true" /> Vendor Portal
            </a>
            <a href="/superadmin/login" style={{ flex:1, padding:'10px', background:T.surface, border:`1px solid ${T.border}`, borderRadius:10, fontSize:12, color:T.text2, textAlign:'center', textDecoration:'none', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
              <i className="ti ti-shield" style={{ fontSize:14, color:T.dark }} aria-hidden="true" /> Super Admin
            </a>
          </div>

          <div style={{ marginTop:14, textAlign:'center', fontSize:11, color:T.text3 }}>
            <i className="ti ti-server" style={{ fontSize:11 }} aria-hidden="true" />
            {' '}{process.env.REACT_APP_API_URL||'https://localhost:7232/api'}
          </div>
        </div>
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

// ── VENDOR LOGIN ───────────────────────────────────────────────
export function VendorLogin() {
  const { loginWithPassword } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  async function handleLogin() {
    if (!username.trim() || !password) { setError('Please enter username and password'); return; }
    setError(''); setLoading(true);
    try {
      const { role } = await loginWithPassword(username.trim(), password);
      if (role === 'vendor') navigate('/vendor/dashboard');
      else setError('This account is not a Vendor account.');
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || 'Login failed. Check credentials.');
    } finally { setLoading(false); }
  }

  const keyDown = e => e.key === 'Enter' && handleLogin();

  return (
    <div style={{ minHeight:'100vh', display:'flex', fontFamily:'system-ui,-apple-system,sans-serif' }}>
      {/* Left panel */}
      <div style={{ width:'42%', background:`linear-gradient(160deg,${T.orange} 0%,${T.orangeD} 60%,#A02800 100%)`, display:'flex', flexDirection:'column', justifyContent:'space-between', padding:'40px 48px', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', top:-60, right:-60, width:220, height:220, borderRadius:'50%', background:'rgba(255,255,255,.08)' }} />
        <div style={{ position:'absolute', bottom:60, left:-40, width:160, height:160, borderRadius:'50%', background:'rgba(255,255,255,.06)' }} />

        {/* Logo */}
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:48 }}>
            <div style={{ width:42, height:42, background:'rgba(255,255,255,.25)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <i className="ti ti-building-store" style={{ color:'#fff', fontSize:22 }} aria-hidden="true" />
            </div>
            <div>
              <div style={{ color:'#fff', fontSize:18, fontWeight:600 }}>Babai Bazaar</div>
              <div style={{ color:'rgba(255,255,255,.65)', fontSize:11 }}>Vendor Partner Portal</div>
            </div>
          </div>
          <div style={{ color:'#fff', fontSize:28, fontWeight:600, lineHeight:1.3, marginBottom:16 }}>
            Grow your<br />business with<br />Babai Bazaar
          </div>
          <div style={{ color:'rgba(255,255,255,.7)', fontSize:14, lineHeight:1.7 }}>
            Manage orders · Track earnings<br />List products · Manage your team
          </div>
        </div>

        {/* Features */}
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          {[['ti-package','Real-time order management'],['ti-currency-rupee','Weekly automated payouts'],['ti-chart-bar','Sales analytics & reports'],['ti-users','Multi-member team access']].map(([ic,t])=>(
            <div key={t} style={{ display:'flex', alignItems:'center', gap:12 }}>
              <div style={{ width:36, height:36, background:'rgba(255,255,255,.18)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <i className={`ti ${ic}`} style={{ fontSize:17, color:'#fff' }} aria-hidden="true" />
              </div>
              <div style={{ color:'rgba(255,255,255,.9)', fontSize:13 }}>{t}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div style={{ flex:1, background:T.bg, display:'flex', alignItems:'center', justifyContent:'center', padding:32 }}>
        <div style={{ width:'100%', maxWidth:400 }}>
          <div style={{ marginBottom:32 }}>
            <h1 style={{ fontSize:26, fontWeight:600, color:T.text, margin:'0 0 6px' }}>Vendor Sign In</h1>
            <p style={{ fontSize:14, color:T.text3, margin:0 }}>Access your store dashboard</p>
          </div>

          <div style={{ background:T.surface, borderRadius:16, border:`1px solid ${T.border}`, padding:28, boxShadow:'0 4px 24px rgba(0,0,0,.06)' }}>
            {error && (
              <div style={{ background:T.redL, border:`1px solid ${T.red}`, color:'#991B1B', borderRadius:10, padding:'10px 14px', marginBottom:18, fontSize:13, display:'flex', gap:8, alignItems:'flex-start', lineHeight:1.5 }}>
                <i className="ti ti-alert-circle" style={{ fontSize:16, flexShrink:0, marginTop:1 }} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <Field label="Username" icon="ti-user" value={username} onChange={e=>setUsername(e.target.value)} onKeyDown={keyDown} placeholder="yourstore" autoFocus />
            <Field label="Password" icon="ti-lock" type="password" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={keyDown} placeholder="••••••••" />

            <button onClick={handleLogin} disabled={loading}
              style={{ width:'100%', padding:'13px', background:loading?T.text3:T.orange, color:'#fff', border:'none', borderRadius:10, fontSize:15, fontWeight:600, cursor:loading?'not-allowed':'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:8, transition:'background .15s' }}>
              {loading ? <><i className="ti ti-loader-2" style={{ animation:'spin 1s linear infinite' }} aria-hidden="true" /> Signing in…</> : <><i className="ti ti-login" aria-hidden="true" /> Sign In to Store</>}
            </button>

            <div style={{ display:'flex', alignItems:'center', gap:10, margin:'20px 0' }}>
              <div style={{ flex:1, height:1, background:T.border }} />
              <span style={{ fontSize:12, color:T.text3 }}>or use OTP</span>
              <div style={{ flex:1, height:1, background:T.border }} />
            </div>

            <OtpSection accent={T.orange} onSuccess={(_,role) => { if(role==='vendor') navigate('/vendor/dashboard'); else setError('Not a vendor account'); }} />
          </div>

          <div style={{ marginTop:16, textAlign:'center' }}>
            <a href="/login" style={{ fontSize:13, color:T.text3, textDecoration:'none' }}>
              <i className="ti ti-arrow-left" style={{ marginRight:5 }} aria-hidden="true" />Admin login
            </a>
          </div>

          <div style={{ marginTop:10, textAlign:'center', fontSize:11, color:T.text3 }}>
            <i className="ti ti-server" style={{ fontSize:11 }} aria-hidden="true" />
            {' '}{process.env.REACT_APP_API_URL||'https://localhost:7232/api'}
          </div>
        </div>
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

// ── SUPER ADMIN LOGIN ──────────────────────────────────────────
export function SuperAdminLogin() {
  const { loginWithPassword } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  async function handleLogin() {
    if (!username.trim() || !password) { setError('Please enter username and password'); return; }
    setError(''); setLoading(true);
    try {
      const { role } = await loginWithPassword(username.trim(), password);
      if (role==='superadmin'||role==='admin') navigate('/admin/dashboard');
      else setError('This account does not have super admin access.');
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || 'Login failed.');
    } finally { setLoading(false); }
  }

  const keyDown = e => e.key === 'Enter' && handleLogin();

  return (
    <div style={{ minHeight:'100vh', background:`linear-gradient(135deg,${T.dark} 0%,#2D2D4E 50%,#3D2E6B 100%)`, display:'flex', alignItems:'center', justifyContent:'center', padding:16, fontFamily:'system-ui,-apple-system,sans-serif' }}>
      {/* Decorative blobs */}
      <div style={{ position:'fixed', top:-100, left:-100, width:400, height:400, borderRadius:'50%', background:'rgba(232,66,10,.08)', pointerEvents:'none' }} />
      <div style={{ position:'fixed', bottom:-80, right:-80, width:350, height:350, borderRadius:'50%', background:'rgba(124,58,237,.1)', pointerEvents:'none' }} />

      <div style={{ width:'100%', maxWidth:420, position:'relative', zIndex:1 }}>
        {/* Logo badge */}
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <div style={{ width:64, height:64, background:`linear-gradient(135deg,${T.orange},${T.orangeD})`, borderRadius:18, display:'inline-flex', alignItems:'center', justifyContent:'center', marginBottom:12, boxShadow:'0 8px 24px rgba(232,66,10,.35)' }}>
            <i className="ti ti-shield-check" style={{ fontSize:30, color:'#fff' }} aria-hidden="true" />
          </div>
          <div style={{ color:'#fff', fontSize:22, fontWeight:600 }}>Super Admin</div>
          <div style={{ color:'rgba(255,255,255,.5)', fontSize:13, marginTop:3 }}>Full platform control</div>
        </div>

        {/* Card */}
        <div style={{ background:'rgba(255,255,255,.07)', backdropFilter:'blur(20px)', border:'1px solid rgba(255,255,255,.12)', borderRadius:18, padding:28 }}>
          {error && (
            <div style={{ background:'rgba(239,68,68,.15)', border:'1px solid rgba(239,68,68,.4)', color:'#FCA5A5', borderRadius:10, padding:'10px 14px', marginBottom:18, fontSize:13, display:'flex', gap:8, lineHeight:1.5 }}>
              <i className="ti ti-alert-circle" style={{ fontSize:16, flexShrink:0, marginTop:1 }} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Custom dark-theme fields */}
          <DarkField label="Username" icon="ti-user" value={username} onChange={e=>setUsername(e.target.value)} onKeyDown={keyDown} placeholder="superadmin" autoFocus />
          <DarkField label="Password" icon="ti-lock" type="password" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={keyDown} placeholder="••••••••" />

          <button onClick={handleLogin} disabled={loading}
            style={{ width:'100%', padding:'13px', background:loading?'rgba(255,255,255,.15)':`linear-gradient(135deg,${T.orange},${T.orangeD})`, color:'#fff', border:'none', borderRadius:10, fontSize:15, fontWeight:600, cursor:loading?'not-allowed':'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:8, marginTop:4, boxShadow:loading?'none':'0 4px 16px rgba(232,66,10,.4)' }}>
            {loading ? <><i className="ti ti-loader-2" style={{ animation:'spin 1s linear infinite' }} aria-hidden="true" /> Authenticating…</> : <><i className="ti ti-shield-check" aria-hidden="true" /> Authenticate</>}
          </button>

          <OtpSection accent={T.orange} dark onSuccess={(_,role) => { if(role==='superadmin'||role==='admin') navigate('/admin/dashboard'); }} />
        </div>

        <div style={{ marginTop:16, display:'flex', gap:8 }}>
          <a href="/login"         style={{ flex:1, padding:'9px', background:'rgba(255,255,255,.07)', border:'1px solid rgba(255,255,255,.12)', borderRadius:9, fontSize:12, color:'rgba(255,255,255,.6)', textAlign:'center', textDecoration:'none' }}>Admin Login</a>
          <a href="/vendor/login"  style={{ flex:1, padding:'9px', background:'rgba(255,255,255,.07)', border:'1px solid rgba(255,255,255,.12)', borderRadius:9, fontSize:12, color:'rgba(255,255,255,.6)', textAlign:'center', textDecoration:'none' }}>Vendor Login</a>
        </div>
        <div style={{ marginTop:12, textAlign:'center', fontSize:11, color:'rgba(255,255,255,.3)' }}>
          {process.env.REACT_APP_API_URL||'https://localhost:7232/api'}
        </div>
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

// ── DARK FIELD (for SuperAdmin glass card) ─────────────────────
function DarkField({ label, icon, type='text', value, onChange, onKeyDown, placeholder, autoFocus }) {
  const [show, setShow] = useState(false);
  const isPass = type === 'password';
  return (
    <div style={{ marginBottom:14 }}>
      <label style={{ display:'block', fontSize:11, fontWeight:600, color:'rgba(255,255,255,.5)', marginBottom:5, letterSpacing:'.3px', textTransform:'uppercase' }}>{label}</label>
      <div style={{ display:'flex', alignItems:'center', background:'rgba(255,255,255,.08)', border:'1.5px solid rgba(255,255,255,.15)', borderRadius:10, overflow:'hidden' }}>
        <div style={{ padding:'0 12px', color:'rgba(255,255,255,.4)', display:'flex', alignItems:'center', height:46 }}>
          <i className={`ti ${icon}`} style={{ fontSize:17 }} aria-hidden="true" />
        </div>
        <input value={value} onChange={onChange} onKeyDown={onKeyDown} autoFocus={autoFocus}
          type={isPass && !show ? 'password' : 'text'} placeholder={placeholder}
          style={{ flex:1, height:46, border:'none', outline:'none', fontSize:14, color:'#fff', background:'transparent', fontFamily:'inherit' }} />
        {isPass && (
          <button type="button" onClick={() => setShow(s=>!s)}
            style={{ padding:'0 14px', height:46, background:'none', border:'none', cursor:'pointer', color:'rgba(255,255,255,.4)', display:'flex', alignItems:'center' }}>
            <i className={`ti ${show?'ti-eye-off':'ti-eye'}`} style={{ fontSize:16 }} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

// ── OTP FALLBACK SECTION ──────────────────────────────────────
function OtpSection({ accent, dark, onSuccess }) {
  const { sendOtp, loginWithOtp } = useAuth();
  const [open,    setOpen]    = useState(false);
  const [phone,   setPhone]   = useState('');
  const [otp,     setOtp]     = useState('');
  const [step,    setStep]    = useState(1);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const inputStyle = {
    flex:1, height:40, border:'none', outline:'none', fontSize:13,
    color: dark ? '#fff' : T.text, background:'transparent', fontFamily:'inherit'
  };
  const boxStyle = {
    display:'flex', alignItems:'center',
    background: dark ? 'rgba(255,255,255,.08)' : '#F8F9FD',
    border: dark ? '1px solid rgba(255,255,255,.15)' : `1px solid ${T.border2}`,
    borderRadius:9, overflow:'hidden', marginBottom:10
  };
  const iconStyle = { padding:'0 10px', color: dark ? 'rgba(255,255,255,.4)' : T.text3, display:'flex', alignItems:'center', height:40 };
  const labelStyle = { fontSize:11, fontWeight:500, color: dark ? 'rgba(255,255,255,.5)' : T.text3, marginBottom:6 };

  async function doSend() {
    if (!phone || phone.replace(/\D/g,'').length<10) { setError('Enter valid 10-digit number'); return; }
    setError(''); setLoading(true);
    try { await sendOtp(phone.replace(/\D/g,'')); setStep(2); }
    catch(e) { setError(e?.response?.data?.message||'Send failed'); }
    finally { setLoading(false); }
  }

  async function doVerify() {
    if (!otp || otp.length<4) { setError('Enter OTP'); return; }
    setError(''); setLoading(true);
    try {
      const { userData, role } = await loginWithOtp(phone.replace(/\D/g,''), otp);
      onSuccess(userData, role);
    } catch(e) { setError(e?.response?.data?.message||e?.message||'Invalid OTP'); }
    finally { setLoading(false); }
  }

  if (!open) return (
    <button type="button" onClick={() => setOpen(true)}
      style={{ width:'100%', padding:'10px', background:'transparent', border:`1px solid ${dark?'rgba(255,255,255,.15)':T.border}`, borderRadius:9, fontSize:13, color:dark?'rgba(255,255,255,.6)':T.text2, cursor:'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:7 }}>
      <i className="ti ti-device-mobile" style={{ fontSize:15, color:accent }} aria-hidden="true" />
      Sign in with OTP instead
    </button>
  );

  return (
    <div style={{ background: dark?'rgba(255,255,255,.05)':'#F8F9FD', border:`1px solid ${dark?'rgba(255,255,255,.1)':T.border}`, borderRadius:12, padding:14, marginTop:4 }}>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10 }}>
        <span style={{ fontSize:12, fontWeight:600, color:dark?'rgba(255,255,255,.7)':T.text2 }}>OTP Login</span>
        <button type="button" onClick={() => { setOpen(false); setStep(1); setPhone(''); setOtp(''); setError(''); }} style={{ background:'none', border:'none', cursor:'pointer', color:dark?'rgba(255,255,255,.4)':T.text3, fontSize:18, lineHeight:1 }}>×</button>
      </div>

      {error && <div style={{ fontSize:12, color:'#EF4444', marginBottom:8, padding:'6px 10px', background:'rgba(239,68,68,.1)', borderRadius:7 }}>{error}</div>}

      {step===1 ? (
        <>
          <div style={labelStyle}>Mobile Number</div>
          <div style={boxStyle}>
            <div style={iconStyle}><i className="ti ti-phone" style={{ fontSize:15 }} aria-hidden="true" /></div>
            <span style={{ padding:'0 8px', color:dark?'rgba(255,255,255,.4)':T.text3, fontSize:13 }}>+91</span>
            <input value={phone} onChange={e=>setPhone(e.target.value.replace(/\D/g,'').slice(0,10))}
              onKeyDown={e=>e.key==='Enter'&&doSend()} placeholder="9999999999" maxLength={10}
              style={{ ...inputStyle, letterSpacing:1 }} />
          </div>
          <button onClick={doSend} disabled={loading}
            style={{ width:'100%', padding:'9px', background:accent, color:'#fff', border:'none', borderRadius:8, fontSize:13, fontWeight:500, cursor:loading?'not-allowed':'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
            {loading ? <><i className="ti ti-loader-2" style={{ animation:'spin 1s linear infinite' }} aria-hidden="true" />Sending…</> : <><i className="ti ti-send" aria-hidden="true" />Send OTP</>}
          </button>
        </>
      ) : (
        <>
          <div style={labelStyle}>OTP sent to +91 {phone} · <button type="button" onClick={()=>{setStep(1);setOtp('');}} style={{ background:'none',border:'none',cursor:'pointer',color:accent,fontSize:11,padding:0 }}>Change</button></div>
          <div style={boxStyle}>
            <div style={iconStyle}><i className="ti ti-lock" style={{ fontSize:15 }} aria-hidden="true" /></div>
            <input value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))}
              onKeyDown={e=>e.key==='Enter'&&doVerify()} placeholder="- - - -" maxLength={6}
              style={{ ...inputStyle, fontSize:20, letterSpacing:8, textAlign:'center', fontFamily:'monospace' }} />
          </div>
          <button onClick={doVerify} disabled={loading}
            style={{ width:'100%', padding:'9px', background:accent, color:'#fff', border:'none', borderRadius:8, fontSize:13, fontWeight:500, cursor:loading?'not-allowed':'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
            {loading ? <><i className="ti ti-loader-2" style={{ animation:'spin 1s linear infinite' }} aria-hidden="true" />Verifying…</> : <><i className="ti ti-shield-check" aria-hidden="true" />Verify & Login</>}
          </button>
        </>
      )}
    </div>
  );
}

export default AdminLogin;

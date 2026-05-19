import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../api';

const AuthContext = createContext(null);

function decodeJwtRole(token) {
  try {
    const p = JSON.parse(atob(token.split('.')[1]));
    return p['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
        || p['role'] || p['Role'] || '';
  } catch { return ''; }
}

function decodeJwtExpiry(token) {
  try { const p = JSON.parse(atob(token.split('.')[1])); return p.exp ? new Date(p.exp*1000) : null; }
  catch { return null; }
}

function deriveRole(u, jwtRole) {
  const r = (jwtRole || u?.role || u?.Role || '').toLowerCase();
  if (r === 'superadmin') return 'superadmin';
  if (r === 'vendor')     return 'vendor';
  if (['admin','manager','support','analyst'].includes(r)) return 'admin';
  return null;
}

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [role,    setRole]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('bb_token');
    const saved = localStorage.getItem('bb_user');
    if (token && saved) {
      const expiry = decodeJwtExpiry(token);
      if (expiry && expiry < new Date()) { localStorage.removeItem('bb_token'); localStorage.removeItem('bb_user'); setLoading(false); return; }
      try {
        const u       = JSON.parse(saved);
        const jwtRole = decodeJwtRole(token);
        if (jwtRole) u.role = jwtRole;
        setUser(u); setRole(deriveRole(u, jwtRole));
      } catch (_) {}
    }
    setLoading(false);
  }, []);

  async function sendOtp(phone) { await authAPI.sendOtp(phone); }

  // Username + Password login (portal)
  async function loginWithPassword(username, password) {
    const res      = await authAPI.portalLogin(username, password);
    const data     = res.data;
    const token    = data.token || data.Token;
    const userData = data.user  || data.User || data;
    const jwtRole  = decodeJwtRole(token);
    if (jwtRole) userData.role = jwtRole;
    const r = deriveRole(userData, jwtRole);
    if (!r) throw new Error(`Access denied. Role "${jwtRole || userData.role}" cannot access this portal.`);
    localStorage.setItem('bb_token', token);
    localStorage.setItem('bb_user',  JSON.stringify(userData));
    setUser(userData); setRole(r);
    return { userData, role: r };
  }

  // OTP login (fallback / mobile)
  async function loginWithOtp(phone, otp) {
    const res      = await authAPI.verifyOtp(phone, otp);
    const data     = res.data;
    const token    = data.token || data.Token;
    const userData = data.user  || data.User || data;
    const jwtRole  = decodeJwtRole(token);
    if (jwtRole) userData.role = jwtRole;
    const r = deriveRole(userData, jwtRole);
    if (!r) throw new Error(`Access denied. Your account role is "${jwtRole || userData.role}". Only Admin/Vendor accounts can access this portal.`);
    localStorage.setItem('bb_token', token);
    localStorage.setItem('bb_user',  JSON.stringify(userData));
    setUser(userData); setRole(r);
    return { userData, role: r };
  }

  function logout() {
    localStorage.removeItem('bb_token');
    localStorage.removeItem('bb_user');
    setUser(null); setRole(null);
  }

  return (
    <AuthContext.Provider value={{
      user, role, loading,
      isAuth: !!localStorage.getItem('bb_token') && !!role,
      sendOtp, loginWithPassword, loginWithOtp, logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

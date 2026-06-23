import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || 'https://localhost:7232/api';

export const api = axios.create({ baseURL: BASE, timeout: 20000 });

api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('bb_token');
  const l = localStorage.getItem('bb_lang') || 'en';
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  cfg.headers['X-Language'] = l;
  return cfg;
});

api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) { localStorage.clear(); window.location.href = '/login'; }
  return Promise.reject(err);
});

export const unwrap = r => {
  const d = r?.data;
  if (!d) return [];
  if (Array.isArray(d)) return d;
  if (Array.isArray(d.items)) return d.items;
  if (Array.isArray(d.data))  return d.data;
  return d;
};

const g  = url      => api.get(url);
const l  = (url,p)  => api.get(url, { params: p });
const po = (url,d)  => api.post(url, d);
const pu = (url,d)  => api.put(url, d);
const de = url      => api.delete(url);

// ── AUTH ──────────────────────────────────────────────────────
export const authAPI = {
  sendOtp:     (phone)          => po('/auth/send-otp',    { phone }),
  verifyOtp:   (phone, otp)     => po('/auth/verify-otp',  { phone, otp }),
  portalLogin: (username, pass) => po('/auth/portal-login', { username, password: pass }),
  setPassword: (d)              => po('/auth/set-password', d),
  changePassword: (d)           => po('/auth/change-password', d),
  me:          ()               => g('/auth/me'),
  whoami:      ()               => g('/auth/whoami'),
};

// ── DASHBOARD ─────────────────────────────────────────────────
export const dashAPI  = { admin:()=>g('/dashboard/admin'), vendor:()=>g('/dashboard') };

// ── USERS ─────────────────────────────────────────────────────
export const usersAPI = {
  list:(p)=>l('/users',p), get:(id)=>g(`/users/${id}`), create:(d)=>po('/users',d),
  update:(id,d)=>pu(`/users/${id}`,d), block:(id)=>pu(`/users/${id}/block`), unblock:(id)=>pu(`/users/${id}/unblock`),
  delete:(id)=>de(`/users/${id}`)
};

// ── VENDORS ───────────────────────────────────────────────────
export const vendorsAPI = {
  list:(p)=>l('/vendors',p), get:(id)=>g(`/vendors/${id}`), register:(d)=>po('/vendors/register',d),
  update:(id,d)=>pu(`/vendors/${id}`,d), approve:(id)=>pu(`/vendors/${id}/approve`),
  reject:(id,r)=>pu(`/vendors/${id}/reject`,{reason:r}), suspend:(id,r)=>pu(`/vendors/${id}/suspend`,{reason:r}),
  myProfile:()=>g('/vendors/my'), mapUser:(d)=>po('/vendors/my/users',d),
  removeUser:(uid)=>de(`/vendors/my/users/${uid}`), payouts:(id)=>g(`/vendors/${id}/payouts`),
  bank:(d)=>pu('/vendors/my/bank',d), myOrders:(p)=>l('/vendors/my/orders',p),
  myProducts:(p)=>l('/vendors/my/products',p), createProduct:(d)=>po('/vendors/my/products',d),
  updateProduct:(id,d)=>pu(`/vendors/my/products/${id}`,d),  update:(id,d)=>pu(`/vendors/${id}`,d),

  delete:(id)=>de(`/vendors/${id}`),
};

// ── PLANS ─────────────────────────────────────────────────────
export const plansAPI = {
  list:()=>g('/vendor-plans'), get:(id)=>g(`/vendor-plans/${id}`), create:(d)=>po('/vendor-plans',d),
  update:(id,d)=>pu(`/vendor-plans/${id}`,d), delete:(id)=>de(`/vendor-plans/${id}`),
  subscribe:(d)=>po('/vendor-plans/subscribe',d), myPlan:()=>g('/vendor-plans/my')
};

// ── CATEGORIES ────────────────────────────────────────────────
export const catsAPI = {
  list:(p)=>l('/categories',p), get:(id)=>g(`/categories/${id}`),
  create:(d)=>po('/categories',d), update:(id,d)=>pu(`/categories/${id}`,d), delete:(id)=>de(`/categories/${id}`),
  subList:(cid)=>g(`/categories/${cid}/sub-categories`),
  subCreate:(cid,d)=>po(`/categories/${cid}/sub-categories`,d),
  subUpdate:(cid,sid,d)=>pu(`/categories/${cid}/sub-categories/${sid}`,d),
  subDelete:(cid,sid)=>de(`/categories/${cid}/sub-categories/${sid}`)
};

// ── PRODUCTS ──────────────────────────────────────────────────
export const productsAPI = {
  list:(p)=>l('/products',p), get:(id)=>g(`/products/${id}`), create:(d)=>po('/products',d),
  update:(id,d)=>pu(`/products/${id}`,d), delete:(id)=>de(`/products/${id}`),
  toggleActive:(id)=>pu(`/products/${id}/toggle-active`)
};

// ── SERVICES ──────────────────────────────────────────────────
export const servicesAPI = {
  list:(p)=>l('/services',p), get:(id)=>g(`/services/${id}`), create:(d)=>po('/services',d),
  update:(id,d)=>pu(`/services/${id}`,d), delete:(id)=>de(`/services/${id}`),
  toggleActive:(id)=>pu(`/services/${id}/toggle-active`),
  bookings:(p)=>l('/services/bookings',p), booking:(id)=>g(`/services/bookings/${id}`),
  updateStatus:(id,s)=>pu(`/services/bookings/${id}/status`,{status:s}),

};

// ── SERVICE PACKS ─────────────────────────────────────────────
export const packsAPI = {
  list:(p)=>l('/service-packs',p), create:(d)=>po('/service-packs',d),
  update:(id,d)=>pu(`/service-packs/${id}`,d), delete:(id)=>de(`/service-packs/${id}`)
};

// ── SERVICE PERSONS ───────────────────────────────────────────
export const spAPI = {
  list:(p)=>l('/service-persons',p), get:(id)=>g(`/service-persons/${id}`),
  register:(d)=>po('/service-persons/register',d), approve:(id)=>pu(`/service-persons/${id}/approve`),
  verify:(id)=>pu(`/service-persons/${id}/verify`),
  setPayment:(id,d)=>pu(`/service-persons/${id}/payment-config`,d),
  update: (id, d) =>
  pu(`/service-persons/${id}`, d),
reject:(id)=>pu(`/service-persons/${id}/reject`),
delete: (id) =>
  de(`/service-persons/${id}`),
  payout:(id,d)=>po(`/service-persons/${id}/payout`,d), allocate:(d)=>po('/service-persons/allocate',d)
};

// ── DELIVERY ──────────────────────────────────────────────────
export const deliveryAPI = {
  list:(p)=>l('/delivery-boys',p), get:(id)=>g(`/delivery-boys/${id}`),
  register:(d)=>po('/delivery-boys/register',d), approve:(id)=>pu(`/delivery-boys/${id}/approve`),
  suspend:(id)=>pu(`/delivery-boys/${id}/suspend`), payout:(id,d)=>po(`/delivery-boys/${id}/payout`,d)
};

// ── ORDERS ────────────────────────────────────────────────────
export const ordersAPI = {
  list:(p)=>l('/orders',p), get:(id)=>g(`/orders/${id}`),
  updateStatus:(id,s)=>pu(`/orders/${id}/status`,{status:s}), cancel:(id,r)=>pu(`/orders/${id}/cancel`,{reason:r})
};

// ── OFFERS & PROMOS ───────────────────────────────────────────
export const offersAPI = {
  list:(p)=>l('/offers',p), create:(d)=>po('/offers',d), update:(id,d)=>pu(`/offers/${id}`,d),
  delete:(id)=>de(`/offers/${id}`), toggleActive:(id)=>pu(`/offers/${id}/toggle-active`)
};
export const promosAPI = {
  list:(p)=>l('/promo-codes',p), create:(d)=>po('/promo-codes',d), update:(id,d)=>pu(`/promo-codes/${id}`,d),
  delete:(id)=>de(`/promo-codes/${id}`), validate:(d)=>po('/promo-codes/validate',d),
  toggle:(id)=>pu(`/promo-codes/${id}/toggle-active`)
};

// ── PINCODES ──────────────────────────────────────────────────
export const pincodeAPI = {
  list:()=>g('/pincodes'), check:(pin)=>g(`/pincode/check?pincode=${pin}`),
  create:(d)=>po('/pincodes',d), update:(id,d)=>pu(`/pincodes/${id}`,d), delete:(id)=>de(`/pincodes/${id}`)
};

// ── TRANSLATIONS ──────────────────────────────────────────────
export const transAPI = {
  list:(p)=>l('/translations',p), create:(d)=>po('/translations',d), update:(key,d)=>pu(`/translations/${key}`,d)
};

// ── ADMIN ─────────────────────────────────────────────────────
export const adminAPI = {
  createAdmin:(d)=>po('/admin/users',d), adminList:()=>g('/admin/users'),
  settings:()=>g('/admin/platform-settings'), updateSetting:(k,v)=>pu(`/admin/platform-settings/${k}`,{value:v}),
  sendNotification:(d)=>po('/admin/send-notification',d),
  revenueReport:(f,t)=>g(`/admin/revenue-report?from=${f}&to=${t}`),
  auditLogs:(p)=>l('/logs/booking-status',p)
};

// ── UPLOAD ────────────────────────────────────────────────────
export const uploadAPI = {
  image:(file,folder='general')=>{
    const fd=new FormData(); fd.append('file',file);
    return api.post(`/upload/image?folder=${folder}`,fd,{headers:{'Content-Type':'multipart/form-data'}});
  }
};
export const onboardAPI = {
  // Vendor
  vendorDocs: (vendorId) =>
    g(`/onboarding/vendor/${vendorId}/documents`),

  uploadVendorDoc: (vendorId, data) =>
    po(`/onboarding/vendor/${vendorId}/documents`, data),

  approveVendorDoc: (docId, data) =>
    pu(`/onboarding/vendor/documents/${docId}/status`, data),

  vendorChecklist: (vendorId) =>
    g(`/onboarding/vendor/${vendorId}/checklist`),

  // Service Person
  spDocs: (spId) =>
    g(`/onboarding/sp/${spId}/documents`),

  uploadSpDoc: (spId, data) =>
    po(`/onboarding/sp/${spId}/documents`, data),

  approveSpDoc: (docId, data) =>
    pu(`/onboarding/sp/documents/${docId}/status`, data),

  spChecklist: (spId) =>
    g(`/onboarding/sp/${spId}/checklist`),

  // Agreements
  templates: () =>
    g('/onboarding/agreements/templates'),

  recordVendorAgreement: (vendorId, data) =>
    po(`/onboarding/vendor/${vendorId}/agreement`, data),

  vendorAgreements: (vendorId) =>
    g(`/onboarding/vendor/${vendorId}/agreements`),

  recordSpAgreement: (spId, data) =>
    po(`/onboarding/sp/${spId}/agreement`, data),

  spAgreements: (spId) =>
    g(`/onboarding/sp/${spId}/agreements`)

};  
export default api;

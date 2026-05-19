import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashAPI, ordersAPI, servicesAPI, vendorsAPI, unwrap } from '../../api';
import { StatCard, Card, CardHeader, StatusBadge, Badge, Button, Table, Spinner, ErrorState } from '../../components/ui';
import { PageHeader } from '../../components/layout';
import { CLR } from '../../components/ui';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats,    setStats]    = useState(null);
  const [orders,   setOrders]   = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [dRes, oRes, bRes] = await Promise.allSettled([
        dashAPI.admin(),
        ordersAPI.list({ pageSize:6, page:1 }),
        servicesAPI.bookings({ pageSize:6, page:1 }),
      ]);
      if (dRes.status==='fulfilled') setStats(dRes.value.data);
      if (oRes.status==='fulfilled') setOrders(unwrap(oRes.value).slice(0,6));
      if (bRes.status==='fulfilled') setBookings(unwrap(bRes.value).slice(0,6));
      if (dRes.status==='rejected') setError('Dashboard API not available — other data loaded');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Spinner text="Loading dashboard…" />;

  const s = stats || {};

  const kpis = [
    { label:'Total Revenue',      value: s.totalRevenue ? `₹${Number(s.totalRevenue).toLocaleString('en-IN')}` : '—', icon:'ti-currency-rupee', iconBg:CLR.greenL, iconColor:CLR.green },
    { label:'Orders Today',       value: s.ordersToday ?? s.totalOrders ?? '—',    icon:'ti-package',         iconBg:CLR.blueL,   iconColor:CLR.blue },
    { label:'Active Bookings',    value: s.activeBookings ?? s.totalBookings ?? '—',icon:'ti-calendar-check',  iconBg:CLR.amberL,  iconColor:CLR.amber },
    { label:'Total Users',        value: s.totalUsers ?? '—',                       icon:'ti-users',           iconBg:CLR.purpleL, iconColor:CLR.purple },
    { label:'Vendors',            value: s.totalVendors ?? '—',                     icon:'ti-building-store',  iconBg:CLR.orangeL, iconColor:CLR.orange },
    { label:'Delivery Boys',      value: s.totalDeliveryBoys ?? '—',               icon:'ti-bike',            iconBg:CLR.greenL,  iconColor:CLR.green },
    { label:'Service Persons',    value: s.totalServicePersons ?? '—',             icon:'ti-hard-hat',        iconBg:CLR.blueL,   iconColor:CLR.blue },
    { label:'Pending Approvals',  value: (s.pendingVendors||0)+(s.pendingDeliveryBoys||0)+(s.pendingServicePersons||0) || '—', icon:'ti-clock', iconBg:CLR.amberL, iconColor:CLR.amber },
  ];

  const pendingLinks = [
    { label:'Vendors',       count:s.pendingVendors||0,       color:CLR.amber,  icon:'ti-building-store', path:'/admin/vendors' },
    { label:'Delivery Boys', count:s.pendingDeliveryBoys||0,  color:CLR.blue,   icon:'ti-bike',           path:'/admin/delivery-boys' },
    { label:'Professionals', count:s.pendingServicePersons||0,color:CLR.purple, icon:'ti-hard-hat',       path:'/admin/service-persons' },
    { label:'Bookings (unallocated)', count:s.unallocatedBookings||0, color:CLR.orange, icon:'ti-calendar', path:'/admin/bookings' },
  ];

  const orderCols = [
    { header:'#', render:r=><span style={{ color:CLR.blue, fontWeight:500 }}>{r.id||r.orderId}</span> },
    { header:'Customer', render:r=><span>{r.customerName||r.user?.name||'—'}</span> },
    { header:'Total', render:r=><span style={{ fontWeight:500 }}>₹{r.totalAmount||r.total||0}</span> },
    { header:'Pay', render:r=><Badge color="blue">{r.paymentMethod||r.payment||'—'}</Badge> },
    { header:'Status', render:r=><StatusBadge status={r.status} /> },
    { header:'Date', render:r=><span style={{ fontSize:11, color:CLR.text3 }}>{r.createdAt?new Date(r.createdAt).toLocaleDateString('en-IN'):'—'}</span> },
  ];

  const bookCols = [
    { header:'#', render:r=><span style={{ color:CLR.purple, fontWeight:500 }}>{r.id||r.bookingId}</span> },
    { header:'Service', render:r=><span style={{ fontSize:12 }}>{r.serviceName||r.service?.name||'—'}</span> },
    { header:'Customer', render:r=><span>{r.customerName||r.user?.name||'—'}</span> },
    { header:'Amt', render:r=><span style={{ fontWeight:500 }}>₹{r.amount||r.totalAmount||0}</span> },
    { header:'Status', render:r=><StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Live platform overview — GET /api/dashboard/admin"
        action={<Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /> Refresh</Button>} />

      {error && (
        <div style={{ background:CLR.amberL, border:`0.5px solid ${CLR.amber}`, borderRadius:9, padding:'9px 14px', marginBottom:14, fontSize:12, color:'#633806' }}>
          <i className="ti ti-alert-triangle" style={{ marginRight:6 }} aria-hidden="true" />{error}
          <button onClick={load} style={{ marginLeft:8, color:CLR.orange, background:'none', border:'none', cursor:'pointer', fontSize:12 }}>Retry</button>
        </div>
      )}

      {/* KPIs */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:16 }}>
        {kpis.map(k => <StatCard key={k.label} {...k} />)}
      </div>

      {/* Pending actions */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10, marginBottom:16 }}>
        {pendingLinks.map(q => (
          <div key={q.label} onClick={() => navigate(q.path)}
            style={{ background:'#fff', border:`0.5px solid ${CLR.border}`, borderRadius:10, padding:'12px 14px', cursor:'pointer', transition:'border-color .15s' }}
            onMouseEnter={e => e.currentTarget.style.borderColor=q.color}
            onMouseLeave={e => e.currentTarget.style.borderColor=CLR.border}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
              <i className={`ti ${q.icon}`} style={{ fontSize:18, color:q.color }} aria-hidden="true" />
              <span style={{ fontSize:22, fontWeight:500, color:q.color }}>{q.count}</span>
            </div>
            <div style={{ fontSize:12, color:CLR.text2 }}>{q.label} pending</div>
          </div>
        ))}
      </div>

      {/* Tables */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        <Card>
          <CardHeader title="Recent Orders" subtitle="GET /api/orders"
            action={<Button size="sm" onClick={() => navigate('/admin/orders')}>View all <i className="ti ti-arrow-right" aria-hidden="true" /></Button>} />
          <Table columns={orderCols} data={orders} emptyText="No orders yet" />
        </Card>
        <Card>
          <CardHeader title="Recent Bookings" subtitle="GET /api/services/bookings"
            action={<Button size="sm" onClick={() => navigate('/admin/bookings')}>View all <i className="ti ti-arrow-right" aria-hidden="true" /></Button>} />
          <Table columns={bookCols} data={bookings} emptyText="No bookings yet" />
        </Card>
      </div>
    </div>
  );
}

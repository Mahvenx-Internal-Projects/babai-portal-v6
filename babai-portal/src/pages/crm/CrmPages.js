import React, { useState, useEffect, useCallback } from 'react';
import { api, unwrap } from '../../api';
import {
  Card, CardHeader, StatCard, Table, StatusBadge, Badge, Button, FilterTabs,
  SearchBox, Modal, Input, Select, FormRow, Textarea, useToast,
  Alert, Spinner, ErrorState, CLR
} from '../../components/ui';
import { PageHeader } from '../../components/layout';

// ── CRM API ───────────────────────────────────────────────────
const crmAPI = {
  dashboard:    ()        => api.get('/crm/dashboard'),
  tickets:      (p)       => api.get('/crm/tickets', { params: p }),
  myTickets:    (p)       => api.get('/crm/tickets/my', { params: p }),
  ticket:       (id)      => api.get(`/crm/tickets/${id}`),
  createTicket: (d)       => api.post('/crm/tickets', d),
  updateTicket: (id, d)   => api.put(`/crm/tickets/${id}`, d),
  addNote:      (id, d)   => api.post(`/crm/tickets/${id}/notes`, d),
  scheduleCall: (id, d)   => api.post(`/crm/tickets/${id}/schedule-call`, d),
  staff:        (p)       => api.get('/crm/staff', { params: p }),
  addStaff:     (d)       => api.post('/crm/staff', d),
  updateStaff:  (id, d)   => api.put(`/crm/staff/${id}`, d),
  targets:      (id, d)   => api.get(`/crm/staff/${id}/targets`, { params: d }),
  targetSummary:(id, p)   => api.get(`/crm/staff/${id}/targets/summary`, { params: p }),
  setTarget:    (id, d)   => api.post(`/crm/staff/${id}/targets`, d),
  updateAchieved:(id,tid,d)=> api.put(`/crm/staff/${id}/targets/${tid}/achieved`, d),
};

const TICKET_TYPES  = ['ONBOARDING','FOLLOW_UP','COMPLAINT','DOCUMENT','CALL_BACK'];
const TICKET_STATUS = ['OPEN','IN_PROGRESS','RESOLVED','CLOSED'];
const PRIORITIES    = ['LOW','MEDIUM','HIGH','URGENT'];
const STAFF_ROLES   = ['MARKETING','TELECALLER','FIELD_AGENT'];
const TARGET_TYPES  = ['VENDOR_ONBOARD','SP_ONBOARD','CALLS','VISITS','FOLLOW_UPS'];

function priorityColor(p) { return { LOW:'gray', MEDIUM:'blue', HIGH:'amber', URGENT:'red' }[p] || 'gray'; }
function typeColor(t) { return { ONBOARDING:'green', FOLLOW_UP:'blue', COMPLAINT:'red', DOCUMENT:'purple', CALL_BACK:'amber' }[t] || 'gray'; }

// ═══════════════════════════════════════════════════════════════
// CRM DASHBOARD
// ═══════════════════════════════════════════════════════════════
export function CrmDashboard() {
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try { const r = await crmAPI.dashboard(); setStats(r.data); }
    catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (loading) return <Spinner text="Loading CRM dashboard…" />;

  const s = stats || {};
  return (
    <div>
      <ToastContainer />
      <PageHeader title="CRM Dashboard" subtitle="Tickets · Staff · Targets"
        action={<Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 }}>
        <StatCard label="Open Tickets"    value={s.openTickets || 0}    icon="ti-ticket"          iconBg={CLR.amberL}  iconColor={CLR.amber}  sub="Awaiting action" />
        <StatCard label="In Progress"     value={s.inProgress || 0}     icon="ti-loader"          iconBg={CLR.blueL}   iconColor={CLR.blue}   sub="Being handled" />
        <StatCard label="Resolved Today"  value={s.resolvedToday || 0}  icon="ti-circle-check"    iconBg={CLR.greenL}  iconColor={CLR.green}  sub="Closed today" />
        <StatCard label="Calls Scheduled" value={s.callsToday || 0}     icon="ti-phone"           iconBg={CLR.purpleL} iconColor={CLR.purple} sub="Today's calls" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
        <StatCard label="Active Staff"   value={s.staffCount || 0}     icon="ti-users"           iconBg={CLR.orangeL} iconColor={CLR.orange} />
        <StatCard label="My Open Tickets" value={s.myOpenTickets || 0} icon="ti-user"            iconBg={CLR.redL}    iconColor={CLR.red}    sub="Assigned to you" />
        <div style={{ background: '#F8F9FD', borderRadius: 10, padding: '14px', display: 'flex', gap: 10 }}>
          <div style={{ flex: 1 }}>
            {[['ti-ticket','Tickets','/admin/crm/tickets'],['ti-users','Staff','/admin/crm/staff'],['ti-target','Targets','/admin/crm/targets']].map(([ic,l,path]) => (
              <button key={l} onClick={() => window.location.href = path}
                style={{ width:'100%', display:'flex', alignItems:'center', gap:8, padding:'8px 10px', marginBottom:6, background:'#fff', border:`0.5px solid ${CLR.border}`, borderRadius:8, cursor:'pointer', fontFamily:'inherit', fontSize:13, color:CLR.text2 }}>
                <i className={`ti ${ic}`} style={{ color:CLR.orange, fontSize:16 }} aria-hidden="true" /> {l}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// TICKETS PAGE
// ═══════════════════════════════════════════════════════════════
export function CrmTicketsPage() {
  const [tickets,  setTickets]  = useState([]);
  const [staff,    setStaff]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [filter,   setFilter]   = useState('All');
  const [search,   setSearch]   = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showDetail, setShowDetail] = useState(null);
  const [showNote,   setShowNote]   = useState(false);
  const [showCall,   setShowCall]   = useState(false);
  const [form,     setForm]     = useState({});
  const [saving,   setSaving]   = useState(false);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [tRes, sRes] = await Promise.all([crmAPI.tickets({ pageSize: 100 }), crmAPI.staff({})]);
      setTickets(tRes.data?.items || tRes.data || []);
      setStaff(unwrap(sRes));
    } catch (e) { setError(e?.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const allStatuses = ['All', ...TICKET_STATUS];
  const filtered = tickets.filter(t => {
    const matchF = filter === 'All' || t.status === filter;
    const matchS = !search || (t.subject || '').toLowerCase().includes(search.toLowerCase()) || (t.leadName || '').toLowerCase().includes(search.toLowerCase()) || String(t.id).includes(search);
    return matchF && matchS;
  });

  const createTicket = async () => {
    if (!form.ticketType || !form.subject || !form.description) { toast('Type, subject and description required', 'error'); return; }
    setSaving(true);
    try {
      await crmAPI.createTicket({
        targetType: form.targetType || 'LEAD', vendorId: form.vendorId ? parseInt(form.vendorId) : null,
        servicePersonId: form.servicePersonId ? parseInt(form.servicePersonId) : null,
        leadName: form.leadName, leadPhone: form.leadPhone,
        ticketType: form.ticketType, subject: form.subject, description: form.description,
        priority: form.priority || 'MEDIUM', assignedToUserId: form.assignedToUserId ? parseInt(form.assignedToUserId) : null,
        assignedToName: form.assignedToName, dueDate: form.dueDate || null, callScheduled: form.callScheduled || null,
      });
      toast('Ticket created ✓'); setShowCreate(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  const updateStatus = async (id, status) => {
    try { await crmAPI.updateTicket(id, { status }); toast(`→ ${status}`); load(); setShowDetail(null); }
    catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
  };

  const addNote = async () => {
    if (!form.note) { toast('Note required', 'error'); return; }
    setSaving(true);
    try {
      await crmAPI.addNote(showDetail.id, { note: form.note, noteType: form.noteType || 'NOTE', callStatus: form.callStatus });
      toast('Note added ✓'); setShowNote(false); setForm({});
      const r = await crmAPI.ticket(showDetail.id); setShowDetail(r.data);
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  const scheduleCall = async () => {
    if (!form.callDateTime) { toast('Call date/time required', 'error'); return; }
    setSaving(true);
    try {
      await crmAPI.scheduleCall(showDetail.id, { callDateTime: form.callDateTime, reason: form.callReason });
      toast('Call scheduled ✓'); setShowCall(false); setForm({});
      const r = await crmAPI.ticket(showDetail.id); setShowDetail(r.data);
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  const cols = [
    { header: '#',       render: r => <span style={{ fontFamily: 'monospace', fontWeight: 500, color: CLR.blue, cursor: 'pointer' }} onClick={() => setShowDetail(r)}>#{r.id}</span> },
    { header: 'Subject', render: r => <div style={{ cursor: 'pointer' }} onClick={() => setShowDetail(r)}>
        <div style={{ fontWeight: 500, fontSize: 13 }}>{r.subject}</div>
        <div style={{ fontSize: 11, color: CLR.text3 }}>{r.leadName || r.vendorId ? `Vendor #${r.vendorId}` : `SP #${r.servicePersonId}` || '—'}</div>
      </div> },
    { header: 'Type',     render: r => <Badge color={typeColor(r.ticketType)}>{r.ticketType?.replace(/_/g, ' ')}</Badge> },
    { header: 'Priority', render: r => <Badge color={priorityColor(r.priority)}>{r.priority}</Badge> },
    { header: 'Assigned', render: r => <span style={{ fontSize: 12 }}>{r.assignedToName || <span style={{ color: CLR.text3 }}>Unassigned</span>}</span> },
    { header: 'Call',     render: r => r.callScheduled ? <span style={{ fontSize: 11, color: CLR.purple }}><i className="ti ti-phone" aria-hidden="true" /> {new Date(r.callScheduled).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</span> : <span style={{ color: CLR.text3, fontSize: 11 }}>—</span> },
    { header: 'Status',   render: r => <StatusBadge status={r.status} /> },
    { header: 'Created',  render: r => <span style={{ fontSize: 11, color: CLR.text3 }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}</span> },
    { header: '',         render: r => <Button size="sm" variant="ghost" onClick={() => setShowDetail(r)}>Open</Button> },
  ];

  return (
    <div>
      <ToastContainer />
      <PageHeader title="CRM Tickets" subtitle={`${tickets.length} total — POST /api/crm/tickets`}
        action={<div style={{ display: 'flex', gap: 8 }}>
          <SearchBox value={search} onChange={setSearch} placeholder="Search tickets…" />
          <Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>
          <Button variant="primary" onClick={() => { setForm({ priority: 'MEDIUM', targetType: 'LEAD' }); setShowCreate(true); }}>
            <i className="ti ti-plus" aria-hidden="true" /> New Ticket
          </Button>
        </div>} />

      <div style={{ marginBottom: 14 }}><FilterTabs tabs={allStatuses} active={filter} onChange={setFilter} /></div>
      {error   && <ErrorState error={error} onRetry={load} />}
      {loading && <Spinner />}
      {!loading && !error && <Card><Table columns={cols} data={filtered} emptyText="No tickets found" /></Card>}

      {/* Create ticket */}
      <Modal open={showCreate} onClose={() => { setShowCreate(false); setForm({}); }} title="Create Ticket" width={580}>
        <Alert type="info">POST /api/crm/tickets</Alert>
        <FormRow>
          <Select label="Target Type" value={form.targetType || 'LEAD'} onChange={f('targetType')}>
            <option value="LEAD">Lead (new prospect)</option>
            <option value="VENDOR">Existing Vendor</option>
            <option value="SERVICE_PERSON">Service Person</option>
          </Select>
          <Select label="Ticket Type *" value={form.ticketType || ''} onChange={f('ticketType')}>
            <option value="">Select type</option>
            {TICKET_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </Select>
        </FormRow>
        {form.targetType === 'LEAD' && (
          <FormRow>
            <Input label="Lead Name" value={form.leadName || ''} onChange={f('leadName')} placeholder="Business / Person name" />
            <Input label="Lead Phone" value={form.leadPhone || ''} onChange={f('leadPhone')} placeholder="9876543210" prefix="+91" />
          </FormRow>
        )}
        {form.targetType === 'VENDOR' && <Input label="Vendor ID" type="number" value={form.vendorId || ''} onChange={f('vendorId')} placeholder="Vendor ID from system" />}
        {form.targetType === 'SERVICE_PERSON' && <Input label="Service Person ID" type="number" value={form.servicePersonId || ''} onChange={f('servicePersonId')} />}
        <Input label="Subject *" value={form.subject || ''} onChange={f('subject')} placeholder="Vendor onboarding — Fresh Greens" />
        <Textarea label="Description *" value={form.description || ''} onChange={f('description')} placeholder="Detailed notes about this ticket…" rows={3} />
        <FormRow>
          <Select label="Priority" value={form.priority || 'MEDIUM'} onChange={f('priority')}>
            {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
          </Select>
          <Select label="Assign To" value={form.assignedToUserId || ''} onChange={e => { f('assignedToUserId')(e); const s = staff.find(x => String(x.userId || x.id) === e.target.value); setForm(p => ({ ...p, assignedToName: s?.name || '' })); }}>
            <option value="">Unassigned</option>
            {staff.map(s => <option key={s.id} value={s.userId || s.id}>{s.name} ({s.role})</option>)}
          </Select>
        </FormRow>
        <FormRow>
          <Input label="Due Date" type="date" value={form.dueDate || ''} onChange={f('dueDate')} />
          <Input label="Schedule Call" type="datetime-local" value={form.callScheduled || ''} onChange={f('callScheduled')} />
        </FormRow>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" style={{ flex: 1 }} onClick={createTicket} loading={saving}>Create Ticket</Button>
          <Button style={{ flex: 1 }} onClick={() => { setShowCreate(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>

      {/* Ticket detail */}
      <Modal open={!!showDetail} onClose={() => setShowDetail(null)} title={`Ticket #${showDetail?.id} — ${showDetail?.subject}`} width={620}>
        {showDetail && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
              {[['Type', showDetail.ticketType?.replace(/_/g, ' ')], ['Priority', showDetail.priority], ['Assigned to', showDetail.assignedToName || 'Unassigned'], ['Status', showDetail.status], ['Target', showDetail.targetType], ['Due', showDetail.dueDate ? new Date(showDetail.dueDate).toLocaleDateString('en-IN') : '—']].map(([k, v]) => (
                <div key={k} style={{ background: '#F8F9FD', borderRadius: 8, padding: '8px 10px' }}>
                  <div style={{ fontSize: 10, color: CLR.text3, marginBottom: 2 }}>{k}</div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{v}</div>
                </div>
              ))}
            </div>

            {/* Description */}
            <div style={{ background: '#F8F9FD', borderRadius: 10, padding: 12, marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 500, color: CLR.text3, marginBottom: 6 }}>DESCRIPTION</div>
              <div style={{ fontSize: 13, color: CLR.text2, lineHeight: 1.6 }}>{showDetail.description}</div>
            </div>

            {/* Call info */}
            {showDetail.callScheduled && (
              <div style={{ background: CLR.purpleL, border: `0.5px solid ${CLR.purple}`, borderRadius: 10, padding: '10px 12px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
                <i className="ti ti-phone" style={{ color: CLR.purple, fontSize: 18 }} aria-hidden="true" />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: '#3C3489' }}>Call scheduled: {new Date(showDetail.callScheduled).toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: 11, color: '#534AB7' }}>Status: {showDetail.callStatus || 'SCHEDULED'}</div>
                </div>
              </div>
            )}

            {/* Status update */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 8 }}>Update Status</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {TICKET_STATUS.map(s => (
                  <Button key={s} size="sm" variant={showDetail.status === s ? 'primary' : 'default'}
                    onClick={() => updateStatus(showDetail.id, s)}>{s.replace(/_/g, ' ')}</Button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 500 }}>Activity Log</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Button size="sm" onClick={() => { setForm({ noteType: 'NOTE' }); setShowNote(true); }}>
                    <i className="ti ti-plus" aria-hidden="true" /> Add Note
                  </Button>
                  <Button size="sm" variant="info" onClick={() => { setForm({}); setShowCall(true); }}>
                    <i className="ti ti-phone" aria-hidden="true" /> Schedule Call
                  </Button>
                </div>
              </div>
              <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(showDetail.notes || []).length === 0 && <div style={{ fontSize: 12, color: CLR.text3, padding: '12px 0' }}>No activity yet</div>}
                {(showDetail.notes || []).map(note => (
                  <div key={note.id} style={{ display: 'flex', gap: 10, padding: '8px 10px', background: '#F8F9FD', borderRadius: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: '50%', background: { NOTE: CLR.blueL, CALL: CLR.purpleL, STATUS_CHANGE: CLR.amberL, VISIT: CLR.greenL }[note.noteType] || CLR.blueL, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <i className={`ti ${{ NOTE:'ti-note', CALL:'ti-phone', STATUS_CHANGE:'ti-refresh', VISIT:'ti-map-pin', EMAIL:'ti-mail' }[note.noteType] || 'ti-note'}`} style={{ fontSize: 13 }} aria-hidden="true" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, lineHeight: 1.5 }}>{note.note}</div>
                      <div style={{ fontSize: 10, color: CLR.text3, marginTop: 3 }}>{note.createdByName} · {new Date(note.createdAt).toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {showNote && (
              <div style={{ background: '#F8F9FD', border: `0.5px solid ${CLR.border}`, borderRadius: 12, padding: 14 }}>
                <FormRow>
                  <Select label="Note Type" value={form.noteType || 'NOTE'} onChange={f('noteType')}>
                    <option value="NOTE">📝 Note</option>
                    <option value="CALL">📞 Call log</option>
                    <option value="EMAIL">📧 Email</option>
                    <option value="VISIT">📍 Visit</option>
                  </Select>
                  {form.noteType === 'CALL' && (
                    <Select label="Call Status" value={form.callStatus || ''} onChange={f('callStatus')}>
                      <option value="">Select</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="MISSED">Missed</option>
                      <option value="RESCHEDULED">Rescheduled</option>
                    </Select>
                  )}
                </FormRow>
                <Textarea label="Note *" value={form.note || ''} onChange={f('note')} placeholder="What happened, what was discussed…" rows={2} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button variant="primary" size="sm" style={{ flex: 1 }} onClick={addNote} loading={saving}>Save Note</Button>
                  <Button size="sm" style={{ flex: 1 }} onClick={() => { setShowNote(false); setForm(p => ({ ...p, note: '', noteType: '' })); }}>Cancel</Button>
                </div>
              </div>
            )}

            {showCall && (
              <div style={{ background: CLR.purpleL, border: `0.5px solid ${CLR.purple}`, borderRadius: 12, padding: 14, marginTop: 8 }}>
                <Input label="Call Date & Time *" type="datetime-local" value={form.callDateTime || ''} onChange={f('callDateTime')} />
                <Input label="Reason" value={form.callReason || ''} onChange={f('callReason')} placeholder="Follow-up on onboarding" />
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button size="sm" style={{ flex: 1, background: CLR.purple, borderColor: '#6D28D9', color: '#fff' }} onClick={scheduleCall} loading={saving}><i className="ti ti-phone" aria-hidden="true" /> Schedule</Button>
                  <Button size="sm" style={{ flex: 1 }} onClick={() => setShowCall(false)}>Cancel</Button>
                </div>
              </div>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// STAFF MANAGEMENT PAGE (Marketing + Telecallers)
// ═══════════════════════════════════════════════════════════════
export function StaffManagementPage() {
  const [staff,   setStaff]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [filter,  setFilter]  = useState('All');
  const [showAdd, setShowAdd] = useState(false);
  const [showDetail, setShowDetail] = useState(null);
  const [targets, setTargets] = useState([]);
  const [form,    setForm]    = useState({});
  const [saving,  setSaving]  = useState(false);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setStaff(unwrap(await crmAPI.staff({}))); }
    catch (e) { setError(e?.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const filtered = filter === 'All' ? staff : staff.filter(s => s.role === filter);

  const addStaff = async () => {
    if (!form.name?.trim() || !form.phone?.trim() || !form.role) { toast('Name, phone and role required', 'error'); return; }
    setSaving(true);
    try {
      await crmAPI.addStaff({ name: form.name, phone: form.phone, email: form.email, role: form.role, team: form.team, territory: form.territory });
      toast(`${form.role} added ✓`); setShowAdd(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  const openDetail = async (s) => {
    setShowDetail(s);
    try {
      const today = new Date().toISOString().slice(0,10);
      const r = await crmAPI.targets(s.id, { date: today });
      setTargets(r.data || []);
    } catch { setTargets([]); }
  };

  const roleColors = { MARKETING: 'green', TELECALLER: 'blue', FIELD_AGENT: 'amber' };
  const roleIcons  = { MARKETING: 'ti-speakerphone', TELECALLER: 'ti-phone', FIELD_AGENT: 'ti-map-pin' };

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Staff Management" subtitle="Marketing · Telecallers · Field Agents"
        action={<div style={{ display: 'flex', gap: 8 }}>
          <Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>
          <Button variant="primary" onClick={() => { setForm({ role: 'TELECALLER' }); setShowAdd(true); }}>
            <i className="ti ti-plus" aria-hidden="true" /> Add Staff
          </Button>
        </div>} />

      <div style={{ marginBottom: 14 }}>
        <FilterTabs tabs={['All', ...STAFF_ROLES]} active={filter} onChange={setFilter} />
      </div>

      {error   && <ErrorState error={error} onRetry={load} />}
      {loading && <Spinner />}

      {!loading && !error && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(270px,1fr))', gap: 12 }}>
          {filtered.map(s => (
            <Card key={s.id}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: `${CLR[roleColors[s.role]+'L'] || CLR.blueL}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <i className={`ti ${roleIcons[s.role] || 'ti-user'}`} style={{ fontSize: 20, color: CLR[roleColors[s.role]] || CLR.blue }} aria-hidden="true" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{s.name}</div>
                  <div style={{ fontSize: 12, color: CLR.text3 }}>{s.phone}</div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                    <Badge color={roleColors[s.role] || 'blue'}>{s.role?.replace(/_/g, ' ')}</Badge>
                    {s.territory && <Badge color="gray">{s.territory}</Badge>}
                  </div>
                </div>
                <StatusBadge status={s.status} />
              </div>
              {s.team && <div style={{ fontSize: 11, color: CLR.text3, marginBottom: 10 }}>Team: {s.team}</div>}
              <div style={{ display: 'flex', gap: 6 }}>
                <Button size="sm" style={{ flex: 1 }} onClick={() => openDetail(s)}>View Details</Button>
                <Button size="sm" style={{ flex: 1 }}>Assign Ticket</Button>
              </div>
            </Card>
          ))}
          {filtered.length === 0 && !loading && (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 60, color: CLR.text3 }}>
              No {filter === 'All' ? 'staff members' : filter.replace(/_/g, ' ').toLowerCase() + 's'} added yet
            </div>
          )}
        </div>
      )}

      {/* Add staff */}
      <Modal open={showAdd} onClose={() => { setShowAdd(false); setForm({}); }} title="Add Staff Member" width={500}>
        <Alert type="info">POST /api/crm/staff — creates user account with the selected role</Alert>
        <FormRow>
          <Input label="Full Name *" value={form.name || ''} onChange={f('name')} placeholder="Ravi Kumar" />
          <Select label="Role *" value={form.role || 'TELECALLER'} onChange={f('role')}>
            <option value="TELECALLER">📞 Telecaller</option>
            <option value="MARKETING">📢 Marketing Person</option>
            <option value="FIELD_AGENT">📍 Field Agent</option>
          </Select>
        </FormRow>
        <FormRow>
          <Input label="Phone *" value={form.phone || ''} onChange={f('phone')} placeholder="9876543210" prefix="+91" />
          <Input label="Email" type="email" value={form.email || ''} onChange={f('email')} placeholder="ravi@babai.com" />
        </FormRow>
        <FormRow>
          <Input label="Team" value={form.team || ''} onChange={f('team')} placeholder="Team A / North Zone" />
          <Input label="Territory" value={form.territory || ''} onChange={f('territory')} placeholder="Hyderabad / Jubilee Hills" />
        </FormRow>
        <Alert type="info">This will create a portal login for the staff member. Send them credentials after creation.</Alert>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" style={{ flex: 1 }} onClick={addStaff} loading={saving}>Add Staff Member</Button>
          <Button style={{ flex: 1 }} onClick={() => { setShowAdd(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>

      {/* Staff detail + today's targets */}
      <Modal open={!!showDetail} onClose={() => setShowDetail(null)} title={`${showDetail?.name} — ${showDetail?.role?.replace(/_/g, ' ')}`} width={520}>
        {showDetail && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
              {[['Phone', showDetail.phone], ['Email', showDetail.email || '—'], ['Role', showDetail.role?.replace(/_/g, ' ')], ['Team', showDetail.team || '—'], ['Territory', showDetail.territory || '—'], ['Status', showDetail.status]].map(([k, v]) => (
                <div key={k} style={{ background: '#F8F9FD', borderRadius: 8, padding: '8px 10px' }}>
                  <div style={{ fontSize: 10, color: CLR.text3, marginBottom: 2 }}>{k}</div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{v}</div>
                </div>
              ))}
            </div>

            <div style={{ fontWeight: 500, fontSize: 13, marginBottom: 10 }}>Today's Targets</div>
            {targets.length === 0
              ? <div style={{ color: CLR.text3, fontSize: 12, marginBottom: 14 }}>No targets set for today</div>
              : targets.map(t => (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: '#F8F9FD', borderRadius: 10, marginBottom: 8 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{t.targetType?.replace(/_/g, ' ')}</div>
                    {t.notes && <div style={{ fontSize: 11, color: CLR.text3 }}>{t.notes}</div>}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 15, fontWeight: 500, color: t.achievedCount >= t.targetCount ? CLR.green : CLR.orange }}>
                      {t.achievedCount}/{t.targetCount}
                    </div>
                    <div style={{ height: 5, width: 80, background: '#E5E7F0', borderRadius: 3, overflow: 'hidden', marginTop: 4 }}>
                      <div style={{ height: '100%', background: t.achievedCount >= t.targetCount ? CLR.green : CLR.orange, width: `${Math.min(100, Math.round(t.achievedCount / t.targetCount * 100))}%`, borderRadius: 3 }} />
                    </div>
                  </div>
                </div>
              ))
            }
          </>
        )}
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// DAILY TARGETS PAGE
// ═══════════════════════════════════════════════════════════════
export function DailyTargetsPage() {
  const [staff,    setStaff]    = useState([]);
  const [selected, setSelected] = useState(null);
  const [summary,  setSummary]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [loadingS, setLoadingS] = useState(false);
  const [showSet,  setShowSet]  = useState(false);
  const [form,     setForm]     = useState({});
  const [saving,   setSaving]   = useState(false);
  const { toast, ToastContainer } = useToast();

  useEffect(() => {
    crmAPI.staff({}).then(r => setStaff(unwrap(r))).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const loadSummary = async (staffMember) => {
    setSelected(staffMember); setLoadingS(true);
    try {
      const from = new Date(Date.now() - 30*24*60*60*1000).toISOString().slice(0,10);
      const to   = new Date().toISOString().slice(0,10);
      const r = await crmAPI.targetSummary(staffMember.id, { from, to });
      setSummary(r.data?.summary || []);
    } catch { setSummary([]); }
    finally { setLoadingS(false); }
  };

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const setTarget = async () => {
    if (!form.targetType || !form.targetDate || !form.targetCount) { toast('All fields required', 'error'); return; }
    setSaving(true);
    try {
      await crmAPI.setTarget(selected.id, { targetDate: form.targetDate, targetType: form.targetType, targetCount: parseInt(form.targetCount), notes: form.notes });
      toast('Target set ✓'); setShowSet(false); setForm({}); loadSummary(selected);
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <ToastContainer />
      <PageHeader title="Daily Targets" subtitle="Set and track daily goals for marketing & telecaller staff"
        action={selected && <Button variant="primary" onClick={() => setShowSet(true)}><i className="ti ti-plus" aria-hidden="true" /> Set Target</Button>} />

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 16 }}>
        {/* Staff list */}
        <Card>
          <CardHeader title="Staff" subtitle="Select to manage" />
          {loading && <Spinner />}
          {!loading && staff.map(s => (
            <div key={s.id} onClick={() => loadSummary(s)}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, cursor: 'pointer', background: selected?.id === s.id ? CLR.orangeL : 'transparent', border: `0.5px solid ${selected?.id === s.id ? CLR.orange : 'transparent'}`, marginBottom: 4 }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: CLR.orangeL, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <i className={`ti ${s.role === 'TELECALLER' ? 'ti-phone' : s.role === 'MARKETING' ? 'ti-speakerphone' : 'ti-map-pin'}`} style={{ fontSize: 15, color: CLR.orange }} aria-hidden="true" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: selected?.id === s.id ? CLR.orangeD : CLR.text }}>{s.name}</div>
                <div style={{ fontSize: 11, color: CLR.text3 }}>{s.role?.replace(/_/g, ' ')}</div>
              </div>
            </div>
          ))}
          {!loading && staff.length === 0 && <div style={{ fontSize: 12, color: CLR.text3 }}>No staff added yet</div>}
        </Card>

        {/* Target summary */}
        <div>
          {!selected && (
            <div style={{ textAlign: 'center', padding: 60, color: CLR.text3 }}>
              <i className="ti ti-user" style={{ fontSize: 40, display: 'block', marginBottom: 12 }} aria-hidden="true" />
              <div>Select a staff member to view targets</div>
            </div>
          )}
          {selected && (
            <Card>
              <CardHeader title={`${selected.name} — Last 30 Days`} subtitle="Target vs Achieved summary" />
              {loadingS && <Spinner />}
              {!loadingS && summary.length === 0 && <div style={{ color: CLR.text3, fontSize: 12, padding: 20 }}>No targets set for this staff member yet. Click "Set Target" to add one.</div>}
              {!loadingS && summary.map(s => (
                <div key={s.type} style={{ padding: '14px 0', borderBottom: `0.5px solid #F0F1F8` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{s.type?.replace(/_/g, ' ')}</div>
                      <div style={{ fontSize: 11, color: CLR.text3 }}>{s.days} working days</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 18, fontWeight: 500, color: s.hitRate >= 80 ? CLR.green : s.hitRate >= 50 ? CLR.amber : CLR.red }}>
                        {s.totalAchieved}<span style={{ fontSize: 12, color: CLR.text3, fontWeight: 400 }}>/{s.totalTarget}</span>
                      </div>
                      <div style={{ fontSize: 11, color: CLR.text3 }}>Hit rate: {s.hitRate}%</div>
                    </div>
                  </div>
                  <div style={{ height: 8, background: '#F0F1F8', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: s.hitRate >= 80 ? CLR.green : s.hitRate >= 50 ? CLR.amber : CLR.red, borderRadius: 4, width: `${Math.min(100, s.hitRate)}%`, transition: 'width .4s' }} />
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>

      {/* Set target modal */}
      <Modal open={showSet} onClose={() => { setShowSet(false); setForm({}); }} title={`Set Target — ${selected?.name}`} width={460}>
        <Alert type="info">POST /api/crm/staff/{selected?.id}/targets</Alert>
        <FormRow>
          <Input label="Target Date *" type="date" value={form.targetDate || new Date().toISOString().slice(0,10)} onChange={f('targetDate')} />
          <Select label="Target Type *" value={form.targetType || ''} onChange={f('targetType')}>
            <option value="">Select type</option>
            {TARGET_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </Select>
        </FormRow>
        <Input label="Target Count *" type="number" value={form.targetCount || ''} onChange={f('targetCount')} placeholder="e.g. 5 vendor onboardings today" />
        <Input label="Notes (optional)" value={form.notes || ''} onChange={f('notes')} placeholder="Focus on Banjara Hills area vendors" />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" style={{ flex: 1 }} onClick={setTarget} loading={saving}>Set Target</Button>
          <Button style={{ flex: 1 }} onClick={() => { setShowSet(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// TELECALLER MY WORK — personal dashboard for telecallers
// ═══════════════════════════════════════════════════════════════
export function TelecallerDashboard() {
  const [tickets,  setTickets]  = useState([]);
  const [targets,  setTargets]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [showQuick,setShowQuick]= useState(false);
  const [form,     setForm]     = useState({});
  const [saving,   setSaving]   = useState(false);
  const { toast, ToastContainer } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, tg] = await Promise.all([
        crmAPI.myTickets({}),
        crmAPI.staff({}).then(r => {
          const me = unwrap(r)[0];
          return me ? crmAPI.targets(me.id, { date: new Date().toISOString().slice(0,10) }) : { data: [] };
        })
      ]);
      setTickets(unwrap(t));
      setTargets(tg.data || []);
    } catch { } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const quickTicket = async () => {
    if (!form.leadPhone || !form.subject) { toast('Phone and subject required', 'error'); return; }
    setSaving(true);
    try {
      await crmAPI.createTicket({
        targetType: 'LEAD', leadName: form.leadName, leadPhone: form.leadPhone,
        ticketType: form.ticketType || 'CALL_BACK', subject: form.subject,
        description: form.notes || form.subject, priority: 'MEDIUM',
      });
      toast('Ticket created ✓'); setShowQuick(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  const todaysCalls = tickets.filter(t => t.callScheduled && new Date(t.callScheduled).toDateString() === new Date().toDateString());

  return (
    <div>
      <ToastContainer />
      <PageHeader title="My Work Today" subtitle="Telecaller dashboard"
        action={<Button variant="primary" onClick={() => setShowQuick(true)}><i className="ti ti-plus" aria-hidden="true" /> Quick Ticket</Button>} />

      {/* Today's targets */}
      {targets.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 12, marginBottom: 16 }}>
          {targets.map(t => (
            <div key={t.id} style={{ background: '#fff', border: `0.5px solid ${CLR.border}`, borderRadius: 12, padding: '14px 16px' }}>
              <div style={{ fontSize: 11, color: CLR.text3, marginBottom: 6 }}>{t.targetType?.replace(/_/g, ' ')}</div>
              <div style={{ fontSize: 28, fontWeight: 500, color: t.achievedCount >= t.targetCount ? CLR.green : CLR.orange }}>
                {t.achievedCount}<span style={{ fontSize: 14, color: CLR.text3 }}>/{t.targetCount}</span>
              </div>
              <div style={{ height: 5, background: '#F0F1F8', borderRadius: 3, overflow: 'hidden', marginTop: 8 }}>
                <div style={{ height: '100%', background: t.achievedCount >= t.targetCount ? CLR.green : CLR.orange, width: `${Math.min(100, Math.round(t.achievedCount/t.targetCount*100))}%`, borderRadius: 3 }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Today's calls */}
      {todaysCalls.length > 0 && (
        <Card style={{ marginBottom: 16 }}>
          <CardHeader title={`Today's Calls (${todaysCalls.length})`} />
          {todaysCalls.map(t => (
            <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: `0.5px solid #F0F1F8` }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: CLR.purpleL, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <i className="ti ti-phone" style={{ fontSize: 15, color: CLR.purple }} aria-hidden="true" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{t.subject}</div>
                <div style={{ fontSize: 11, color: CLR.text3 }}>{t.leadName || `Vendor #${t.vendorId}` || `SP #${t.servicePersonId}`} · {new Date(t.callScheduled).toLocaleTimeString('en-IN', { timeStyle: 'short' })}</div>
              </div>
              <Badge color={t.callStatus === 'COMPLETED' ? 'green' : 'purple'}>{t.callStatus || 'SCHEDULED'}</Badge>
              <a href={`tel:+91${t.leadPhone || ''}`}
                style={{ padding: '6px 10px', background: CLR.green, color: '#fff', borderRadius: 8, fontSize: 12, textDecoration: 'none', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4 }}>
                <i className="ti ti-phone" aria-hidden="true" /> Call
              </a>
            </div>
          ))}
        </Card>
      )}

      {/* My open tickets */}
      <Card>
        <CardHeader title="My Open Tickets" subtitle={`${tickets.filter(t=>t.status==='OPEN').length} open`} />
        {loading && <Spinner />}
        {!loading && tickets.filter(t => t.status !== 'CLOSED' && t.status !== 'RESOLVED').map(t => (
          <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: `0.5px solid #F0F1F8` }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{t.subject}</div>
              <div style={{ fontSize: 11, color: CLR.text3 }}>{t.leadName || `#${t.vendorId || t.servicePersonId}`} · {t.leadPhone || ''} · #{t.id}</div>
            </div>
            <Badge color={priorityColor(t.priority)}>{t.priority}</Badge>
            <StatusBadge status={t.status} />
          </div>
        ))}
        {!loading && tickets.filter(t => t.status !== 'CLOSED' && t.status !== 'RESOLVED').length === 0 && (
          <div style={{ fontSize: 12, color: CLR.text3, padding: '16px 0' }}>No open tickets assigned to you 🎉</div>
        )}
      </Card>

      {/* Quick ticket modal */}
      <Modal open={showQuick} onClose={() => { setShowQuick(false); setForm({}); }} title="Quick Ticket / Call Log" width={480}>
        <FormRow>
          <Input label="Lead Phone *" value={form.leadPhone || ''} onChange={f('leadPhone')} placeholder="9876543210" prefix="+91" />
          <Input label="Lead Name" value={form.leadName || ''} onChange={f('leadName')} placeholder="Business name" />
        </FormRow>
        <Select label="Ticket Type" value={form.ticketType || 'CALL_BACK'} onChange={f('ticketType')}>
          <option value="CALL_BACK">📞 Call Back</option>
          <option value="FOLLOW_UP">🔄 Follow Up</option>
          <option value="ONBOARDING">🚀 Onboarding</option>
          <option value="COMPLAINT">⚠️ Complaint</option>
          <option value="DOCUMENT">📄 Document</option>
        </Select>
        <Input label="Subject *" value={form.subject || ''} onChange={f('subject')} placeholder="e.g. Interested in vendor onboarding" />
        <Textarea label="Notes" value={form.notes || ''} onChange={f('notes')} placeholder="Discussed pricing, send them the T&C PDF…" rows={2} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" style={{ flex: 1 }} onClick={quickTicket} loading={saving}><i className="ti ti-ticket" aria-hidden="true" /> Create Ticket</Button>
          <Button style={{ flex: 1 }} onClick={() => { setShowQuick(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { api, onboardAPI, spAPI, unwrap } from '../../api';
import { vendorsAPI } from '../../api';
import {
  Card, CardHeader, Table, StatusBadge, Badge, Button, Modal, Input,
  Select, FormRow, Textarea, ImageUpload, useToast, Alert, Spinner,
  ErrorState, ConfirmDialog, CLR
} from '../../components/ui';
import { PageHeader } from '../../components/layout';

// ── API helpers ───────────────────────────────────────────────


// ── DOC STATUS BADGE ──────────────────────────────────────────
function DocBadge({ status }) {
  const MAP = { APPROVED:'green', PENDING:'amber', REJECTED:'red', NOT_UPLOADED:'gray' };
  const LABEL = { APPROVED:'✓ Approved', PENDING:'⏳ Pending Review', REJECTED:'✗ Rejected', NOT_UPLOADED:'Not Uploaded' };
  return <Badge color={MAP[status]||'gray'}>{LABEL[status]||status}</Badge>;
}

// ── SIGNATURE PAD ─────────────────────────────────────────────
function SignaturePad({ onSave, onClose }) {
  const canvasRef = useRef(null);
  const [drawing, setDrawing] = useState(false);
  const [hasStrokes, setHasStrokes] = useState(false);

  const getPos = (e, canvas) => {
    const r = canvas.getBoundingClientRect();
    const t = e.touches?.[0] || e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  };

  const start = e => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPos(e, canvas);
    ctx.beginPath(); ctx.moveTo(pos.x, pos.y);
    setDrawing(true);
  };

  const draw = e => {
    e.preventDefault();
    if (!drawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = '#1A1A2E'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    const pos = getPos(e, canvas);
    ctx.lineTo(pos.x, pos.y); ctx.stroke();
    setHasStrokes(true);
  };

  const end = () => setDrawing(false);

  const clear = () => {
    const canvas = canvasRef.current;
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    setHasStrokes(false);
  };

  const save = () => {
    if (!hasStrokes) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    onSave(dataUrl);
  };

  return (
    <div>
      <div style={{ border: `2px dashed ${CLR.border2}`, borderRadius: 10, background: '#FAFAFA', marginBottom: 10, overflow: 'hidden', touchAction: 'none' }}>
        <canvas ref={canvasRef} width={460} height={160}
          onMouseDown={start} onMouseMove={draw} onMouseUp={end} onMouseLeave={end}
          onTouchStart={start} onTouchMove={draw} onTouchEnd={end}
          style={{ display: 'block', cursor: 'crosshair', width: '100%', height: 160 }} />
      </div>
      <div style={{ fontSize: 11, color: CLR.text3, marginBottom: 12, textAlign: 'center' }}>
        <i className="ti ti-pencil" aria-hidden="true" /> Draw signature above using mouse or touch
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <Button onClick={clear} style={{ flex: 1 }}><i className="ti ti-eraser" aria-hidden="true" /> Clear</Button>
        <Button variant="success" style={{ flex: 1 }} onClick={save} disabled={!hasStrokes}>
          <i className="ti ti-check" aria-hidden="true" /> Save Signature
        </Button>
        <Button style={{ flex: 1 }} onClick={onClose}>Cancel</Button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// VENDOR ONBOARDING PAGE
// ═══════════════════════════════════════════════════════════════════
export function VendorOnboarding({ vendorId }) {
  const [checklist,  setChecklist]  = useState(null);
  const [agreements, setAgreements] = useState([]);
  const [templates,  setTemplates]  = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [showAgree,  setShowAgree]  = useState(false);
  const [showSig,    setShowSig]    = useState(false);
  const [activeDoc,  setActiveDoc]  = useState(null);
  const [form,       setForm]       = useState({});
  const [saving,     setSaving]     = useState(false);
  const [sig,        setSig]        = useState('');
  const { toast, ToastContainer }   = useToast();

  const load = useCallback(async () => {
    if (!vendorId) return;
    
    setLoading(true); setError('');
    
    try {
      const [cl, ag, tp] = await Promise.all([
        onboardAPI.vendorChecklist(vendorId),
        onboardAPI.vendorAgreements(vendorId),
        onboardAPI.templates(),
      ]);
      
      setChecklist(cl.data);
      setAgreements(ag.data || []);
      setTemplates(tp.data || []);
      
    } catch (e) { setError(e?.response?.data?.message || 'Failed to load'); }
    finally { setLoading(false); }
  }, [vendorId]);

  useEffect(() => { load(); }, [load]);
  

  const openUpload = (docItem) => { setActiveDoc(docItem); setForm({ docType: docItem.DocType, fileUrl: '', remarks: '' }); setShowUpload(true); };

  const submitDoc = async () => {
    if (!form.fileUrl) { toast('Please upload a file first', 'error'); return; }
    setSaving(true);
    try {
      await onboardAPI.uploadVendorDoc(vendorId, { docType: form.docType, fileUrl: form.fileUrl, remarks: form.remarks });
      toast(`${activeDoc?.Label || form.docType} uploaded ✓ — pending admin review`);
      setShowUpload(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message || 'Upload failed', 'error'); }
    finally { setSaving(false); }
  };

  const submitAgreement = async () => {
    if (!form.signedByName) { toast('Signatory name required', 'error'); return; }
    setSaving(true);
    try {
      await onboardAPI.recordVendorAgreement(vendorId, {
        agreementType: 'VENDOR_TNC', documentUrl: form.documentUrl || '',
        signatureUrl: sig, notes: form.notes, signedByName: form.signedByName,
        collectionMethod: form.collectionMethod || 'PORTAL',
      });
      toast('Agreement recorded ✓'); setShowAgree(false); setForm({}); setSig(''); load();
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  const progress = checklist ? Math.round((checklist.approved / checklist.totalRequired) * 100) : 0;

  return (
    <div>
      <ToastContainer />
      {loading && <Spinner text="Loading onboarding checklist…" />}
      {error   && <ErrorState error={error} onRetry={load} />}

      {!loading && !error && checklist && (
        <>
          {/* Progress header */}
          <div style={{ background: '#fff', border: `0.5px solid ${CLR.border}`, borderRadius: 14, padding: 20, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 16 }}>{checklist.vendorName}</div>
                <div style={{ fontSize: 12, color: CLR.text3 }}>Vendor onboarding checklist</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <StatusBadge status={checklist.vendorStatus} />
                <div style={{ fontSize: 12, color: CLR.text3, marginTop: 4 }}>
                  {checklist.approved}/{checklist.totalRequired} required docs approved
                </div>
              </div>
            </div>
            <div style={{ height: 8, background: '#F0F1F8', borderRadius: 4, overflow: 'hidden', marginBottom: 6 }}>
              <div style={{ height: '100%', background: progress === 100 ? CLR.green : CLR.orange, borderRadius: 4, width: `${progress}%`, transition: 'width .4s ease' }} />
            </div>
            <div style={{ fontSize: 12, color: CLR.text2 }}>{progress}% complete {checklist.isComplete ? '— Ready for approval ✓' : ''}</div>
          </div>

          {/* T&C Templates download */}
          <Card style={{ marginBottom: 16 }}>
            <CardHeader title="Terms & Conditions — Templates" subtitle="Download, print, get signed, upload scan" />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 10 }}>
              {templates.map(t => (
                <div key={t.type} style={{ border: `0.5px solid ${CLR.border}`, borderRadius: 10, padding: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
                    <i className="ti ti-file-type-pdf" style={{ fontSize: 22, color: CLR.red, flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{t.label}</div>
                      <div style={{ fontSize: 11, color: CLR.text3, marginTop: 2 }}>{t.description}</div>
                    </div>
                  </div>
                  <a href={t.url} target="_blank" rel="noreferrer"
                    style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 10px', background: CLR.orangeL, border: `0.5px solid ${CLR.orange}`, borderRadius: 7, fontSize: 12, color: CLR.orangeD, textDecoration: 'none', fontWeight: 500 }}>
                    <i className="ti ti-download" aria-hidden="true" /> Download PDF
                  </a>
                </div>
              ))}
            </div>
          </Card>

          {/* Document checklist */}
          <Card style={{ marginBottom: 16 }}>
            <CardHeader title="Document Checklist" subtitle="Upload all required documents"
              action={<Button variant="primary" size="sm" onClick={() => setShowAgree(true)}><i className="ti ti-writing" aria-hidden="true" /> Record Agreement</Button>} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {(checklist.checklist || []).map((item, i) => (
                <div key={item.DocType} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: i < checklist.checklist.length - 1 ? `0.5px solid #F0F1F8` : 'none' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: item.Status === 'APPROVED' ? CLR.greenL : item.Status === 'PENDING' ? CLR.amberL : item.Status === 'REJECTED' ? CLR.redL : '#F8F9FD', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <i className={`ti ${item.Status === 'APPROVED' ? 'ti-circle-check' : item.Status === 'PENDING' ? 'ti-clock' : item.Status === 'REJECTED' ? 'ti-circle-x' : 'ti-upload'}`}
                      style={{ fontSize: 18, color: item.Status === 'APPROVED' ? CLR.green : item.Status === 'PENDING' ? CLR.amber : item.Status === 'REJECTED' ? CLR.red : CLR.text3 }} aria-hidden="true" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{item.Label}</span>
                      {item.Required && <Badge color="red" style={{ fontSize: 9 }}>Required</Badge>}
                    </div>
                    <div style={{ fontSize: 11, color: CLR.text3, marginTop: 2 }}>{item.Description}</div>
                    {item.Remarks && <div style={{ fontSize: 11, color: item.Status === 'REJECTED' ? CLR.red : CLR.text3, marginTop: 3 }}>Note: {item.Remarks}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                    <DocBadge status={item.Status} />
                    {item.FileUrl && (
                      <a href={item.FileUrl} target="_blank" rel="noreferrer"
                        style={{ fontSize: 11, color: CLR.blue, textDecoration: 'none' }}>
                        <i className="ti ti-eye" aria-hidden="true" /> View
                      </a>
                    )}
                    <Button size="sm" onClick={() => openUpload(item)}>
                      {item.Status === 'NOT_UPLOADED' ? <><i className="ti ti-upload" aria-hidden="true" /> Upload</> : <><i className="ti ti-refresh" aria-hidden="true" /> Re-upload</>}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Agreement history */}
          {agreements.length > 0 && (
            <Card>
              <CardHeader title="Agreement History" />
              {agreements.map(ag => (
                <div key={ag.id} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: `0.5px solid #F0F1F8` }}>
                  <i className="ti ti-writing" style={{ fontSize: 20, color: CLR.purple, marginTop: 2 }} aria-hidden="true" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{ag.agreementType?.replace(/_/g, ' ')}</div>
                    <div style={{ fontSize: 11, color: CLR.text3 }}>Signed by {ag.signedByName} · {new Date(ag.signedAt).toLocaleString('en-IN')} · via {ag.collectionMethod}</div>
                    {ag.notes && <div style={{ fontSize: 11, color: CLR.text2, marginTop: 3 }}>{ag.notes}</div>}
                  </div>
                  {ag.documentUrl && <a href={ag.documentUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: CLR.blue, textDecoration: 'none', alignSelf: 'center' }}><i className="ti ti-file" aria-hidden="true" /> View</a>}
                  {ag.signatureUrl && <img src={ag.signatureUrl} alt="sig" style={{ height: 36, border: `0.5px solid ${CLR.border}`, borderRadius: 6 }} />}
                </div>
              ))}
            </Card>
          )}
        </>
      )}

      {/* Upload doc modal */}
      <Modal open={showUpload} onClose={() => { setShowUpload(false); setForm({}); }}
        title={`Upload — ${activeDoc?.Label || ''}`} width={500}>
        <Alert type="info">POST /api/onboarding/vendor/{vendorId}/documents</Alert>
        <div style={{ background: '#F8F9FD', border: `0.5px solid ${CLR.border}`, borderRadius: 10, padding: 12, marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 4 }}>{activeDoc?.Label}</div>
          <div style={{ fontSize: 12, color: CLR.text3 }}>{activeDoc?.Description}</div>
        </div>
        <ImageUpload label="Upload Document (image/scan/PDF screenshot)" folder="vendor-docs"
          value={form.fileUrl} onUpload={url => setForm(p => ({ ...p, fileUrl: url }))} />
        <Input label="Notes (optional)" value={form.remarks || ''} onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))} placeholder="e.g. GST certificate for FY 2024-25" />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" style={{ flex: 1 }} onClick={submitDoc} loading={saving}>Submit for Review</Button>
          <Button style={{ flex: 1 }} onClick={() => { setShowUpload(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>

      {/* Record agreement modal */}
      <Modal open={showAgree} onClose={() => { setShowAgree(false); setForm({}); setSig(''); }}
        title="Record Signed Agreement" width={520}>
        <Alert type="info">POST /api/onboarding/vendor/{vendorId}/agreement</Alert>
        <Select label="Agreement Type" value={form.agreementType || 'VENDOR_TNC'} onChange={e => setForm(p => ({ ...p, agreementType: e.target.value }))}>
          <option value="VENDOR_TNC">Vendor Terms & Conditions</option>
          <option value="PRIVACY_POLICY">Privacy Policy</option>
          <option value="NDA">Non-Disclosure Agreement</option>
        </Select>
        <Select label="Collection Method" value={form.collectionMethod || 'PORTAL'} onChange={e => setForm(p => ({ ...p, collectionMethod: e.target.value }))}>
          <option value="PORTAL">Portal (online)</option>
          <option value="FIELD">Field visit (marketing team)</option>
          <option value="TELECALLER">Telecaller (remote)</option>
        </Select>
        <Input label="Signatory Name *" value={form.signedByName || ''} onChange={e => setForm(p => ({ ...p, signedByName: e.target.value }))} placeholder="Name of person who signed" />
        <ImageUpload label="Upload Signed Document (scan/photo)" folder="agreements"
          value={form.documentUrl} onUpload={url => setForm(p => ({ ...p, documentUrl: url }))} />

        {/* Signature pad */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: CLR.text2, marginBottom: 6 }}>Digital Signature (optional)</div>
          {sig
            ? <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <img src={sig} alt="sig" style={{ height: 50, border: `0.5px solid ${CLR.border}`, borderRadius: 8 }} />
                <Button size="sm" onClick={() => { setSig(''); setShowSig(false); }}>Remove</Button>
              </div>
            : <Button size="sm" onClick={() => setShowSig(true)}><i className="ti ti-pencil" aria-hidden="true" /> Draw Signature</Button>}
        </div>

        {showSig && (
          <div style={{ marginBottom: 14, padding: 14, background: '#F8F9FD', borderRadius: 12 }}>
            <SignaturePad onSave={dataUrl => { setSig(dataUrl); setShowSig(false); }} onClose={() => setShowSig(false)} />
          </div>
        )}

        <Textarea label="Notes (optional)" value={form.notes || ''} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="Any notes about this agreement…" rows={2} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" style={{ flex: 1 }} onClick={submitAgreement} loading={saving}>Record Agreement</Button>
          <Button style={{ flex: 1 }} onClick={() => { setShowAgree(false); setForm({}); setSig(''); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SERVICE PERSON ONBOARDING PAGE
// ═══════════════════════════════════════════════════════════════════
export function SpOnboarding({ spId }) {
  const [checklist,  setChecklist]  = useState(null);
  const [agreements, setAgreements] = useState([]);
  const [templates,  setTemplates]  = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [showAgree,  setShowAgree]  = useState(false);
  const [showSig,    setShowSig]    = useState(false);
  const [activeDoc,  setActiveDoc]  = useState(null);
  const [form,       setForm]       = useState({});
  const [saving,     setSaving]     = useState(false);
  const [sig,        setSig]        = useState('');
  const { toast, ToastContainer }   = useToast();

  const load = useCallback(async () => {
    if (!spId) return;
    setLoading(true); setError('');
    try {
      const [cl, ag, tp] = await Promise.all([
        onboardAPI.spChecklist(spId),
        onboardAPI.spAgreements(spId),
        onboardAPI.templates(),
      ]);
      setChecklist(cl.data);
      setAgreements(ag.data || []);
      setTemplates(tp.data || []);
    } catch (e) { setError(e?.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  }, [spId]);

  useEffect(() => { load(); }, [load]);

  const openUpload = (item) => { setActiveDoc(item); setForm({ docType: item.DocType, fileUrl: '', remarks: '' }); setShowUpload(true); };

  const submitDoc = async () => {
    if (!form.fileUrl) { toast('Please upload a file', 'error'); return; }
    setSaving(true);
    try {
      await onboardAPI.uploadSpDoc(spId, { docType: form.docType, fileUrl: form.fileUrl, remarks: form.remarks });
      toast(`${activeDoc?.Label || form.docType} uploaded ✓`);
      setShowUpload(false); setForm({}); load();
    } catch (e) { toast(e?.response?.data?.message || 'Upload failed', 'error'); }
    finally { setSaving(false); }
  };

  const submitAgreement = async () => {
    if (!form.signedByName) { toast('Signatory name required', 'error'); return; }
    setSaving(true);
    try {
      await onboardAPI.recordSpAgreement(spId, {
        agreementType: 'SP_TNC', documentUrl: form.documentUrl || '',
        signatureUrl: sig, notes: form.notes, signedByName: form.signedByName,
        collectionMethod: form.collectionMethod || 'PORTAL',
      });
      toast('Agreement recorded ✓'); setShowAgree(false); setForm({}); setSig(''); load();
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  const progress = checklist ? Math.round((checklist.approved / checklist.totalRequired) * 100) : 0;

  return (
    <div>
      <ToastContainer />
      {loading && <Spinner text="Loading SP checklist…" />}
      {error   && <ErrorState error={error} onRetry={load} />}

      {!loading && !error && checklist && (
        <>
          {/* Progress */}
          <div style={{ background: '#fff', border: `0.5px solid ${CLR.border}`, borderRadius: 14, padding: 20, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 16 }}>{checklist.name}</div>
                <div style={{ fontSize: 12, color: CLR.text3 }}>Service person onboarding</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <StatusBadge status={checklist.status} />
                <div style={{ fontSize: 12, color: CLR.text3, marginTop: 4 }}>
                  {checklist.isVerified ? '✓ Verified' : 'Not verified yet'}
                </div>
              </div>
            </div>
            <div style={{ height: 8, background: '#F0F1F8', borderRadius: 4, overflow: 'hidden', marginBottom: 6 }}>
              <div style={{ height: '100%', background: progress === 100 ? CLR.green : '#7C3AED', borderRadius: 4, width: `${progress}%`, transition: 'width .4s' }} />
            </div>
            <div style={{ fontSize: 12, color: CLR.text2 }}>{progress}% complete · {checklist.approved}/{checklist.totalRequired} approved</div>
          </div>

          {/* T&C Templates */}
          <Card style={{ marginBottom: 16 }}>
            <CardHeader title="Service Agreement Templates" subtitle="Download → print → collect signature → upload scan" />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 10 }}>
              {templates.filter(t => t.type === 'SP_TNC' || t.type === 'PRIVACY_POLICY').map(t => (
                <div key={t.type} style={{ border: `0.5px solid ${CLR.border}`, borderRadius: 10, padding: 12 }}>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <i className="ti ti-file-type-pdf" style={{ fontSize: 22, color: CLR.red, flexShrink: 0 }} aria-hidden="true" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{t.label}</div>
                      <div style={{ fontSize: 11, color: CLR.text3, marginTop: 2 }}>{t.description}</div>
                    </div>
                  </div>
                  <a href={t.url} target="_blank" rel="noreferrer"
                    style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 10px', background: '#EDE9FE', border: '0.5px solid #7C3AED', borderRadius: 7, fontSize: 12, color: '#5B21B6', textDecoration: 'none', fontWeight: 500 }}>
                    <i className="ti ti-download" aria-hidden="true" /> Download PDF
                  </a>
                </div>
              ))}
            </div>
          </Card>

          {/* Checklist */}
          <Card style={{ marginBottom: 16 }}>
            <CardHeader title="Document Checklist"
              action={<Button variant="primary" size="sm" style={{ background: '#7C3AED', borderColor: '#6D28D9' }} onClick={() => setShowAgree(true)}>
                <i className="ti ti-writing" aria-hidden="true" /> Record Agreement
              </Button>} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {(checklist.checklist || []).map((item, i) => (
                <div key={item.DocType} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: i < checklist.checklist.length - 1 ? `0.5px solid #F0F1F8` : 'none' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: item.Status === 'APPROVED' ? CLR.greenL : item.Status === 'PENDING' ? CLR.amberL : item.Status === 'REJECTED' ? CLR.redL : '#F8F9FD', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <i className={`ti ${item.Status === 'APPROVED' ? 'ti-circle-check' : item.Status === 'PENDING' ? 'ti-clock' : item.Status === 'REJECTED' ? 'ti-circle-x' : 'ti-upload'}`}
                      style={{ fontSize: 18, color: item.Status === 'APPROVED' ? CLR.green : item.Status === 'PENDING' ? CLR.amber : item.Status === 'REJECTED' ? CLR.red : CLR.text3 }} aria-hidden="true" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{item.Label}</span>
                      {item.Required && <Badge color="red" style={{ fontSize: 9 }}>Required</Badge>}
                    </div>
                    <div style={{ fontSize: 11, color: CLR.text3, marginTop: 2 }}>{item.Description}</div>
                    {item.Remarks && <div style={{ fontSize: 11, color: item.Status === 'REJECTED' ? CLR.red : CLR.text3, marginTop: 3 }}>Note: {item.Remarks}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                    <DocBadge status={item.Status} />
                    {item.FileUrl && <a href={item.FileUrl} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: CLR.blue }}><i className="ti ti-eye" aria-hidden="true" /> View</a>}
                    <Button size="sm" onClick={() => openUpload(item)}>
                      {item.Status === 'NOT_UPLOADED' ? <><i className="ti ti-upload" aria-hidden="true" /> Upload</> : <><i className="ti ti-refresh" aria-hidden="true" /> Re-upload</>}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Agreement history */}
          {agreements.length > 0 && (
            <Card>
              <CardHeader title="Agreement History" />
              {agreements.map(ag => (
                <div key={ag.id} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: `0.5px solid #F0F1F8` }}>
                  <i className="ti ti-writing" style={{ fontSize: 20, color: '#7C3AED' }} aria-hidden="true" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{ag.agreementType?.replace(/_/g, ' ')}</div>
                    <div style={{ fontSize: 11, color: CLR.text3 }}>Signed by {ag.signedByName} · {new Date(ag.signedAt).toLocaleString('en-IN')} · via {ag.collectionMethod}</div>
                  </div>
                  {ag.signatureUrl && <img src={ag.signatureUrl} alt="sig" style={{ height: 36, borderRadius: 6, border: `0.5px solid ${CLR.border}` }} />}
                </div>
              ))}
            </Card>
          )}
        </>
      )}

      {/* Upload modal */}
      <Modal open={showUpload} onClose={() => { setShowUpload(false); setForm({}); }} title={`Upload — ${activeDoc?.Label || ''}`} width={500}>
        <Alert type="info">POST /api/onboarding/sp/{spId}/documents</Alert>
        <div style={{ background: '#F8F9FD', borderRadius: 10, padding: 12, marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 500 }}>{activeDoc?.Label}</div>
          <div style={{ fontSize: 12, color: CLR.text3, marginTop: 3 }}>{activeDoc?.Description}</div>
        </div>
        <ImageUpload label="Upload Document" folder="sp-docs" value={form.fileUrl} onUpload={url => setForm(p => ({ ...p, fileUrl: url }))} />
        <Input label="Notes (optional)" value={form.remarks || ''} onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" style={{ flex: 1, background: '#7C3AED', borderColor: '#6D28D9' }} onClick={submitDoc} loading={saving}>Submit for Review</Button>
          <Button style={{ flex: 1 }} onClick={() => { setShowUpload(false); setForm({}); }}>Cancel</Button>
        </div>
      </Modal>

      {/* Agreement modal */}
      <Modal open={showAgree} onClose={() => { setShowAgree(false); setForm({}); setSig(''); }} title="Record Signed Agreement" width={520}>
        <Alert type="info">POST /api/onboarding/sp/{spId}/agreement</Alert>
        <Select label="Collection Method" value={form.collectionMethod || 'PORTAL'} onChange={e => setForm(p => ({ ...p, collectionMethod: e.target.value }))}>
          <option value="PORTAL">Portal (online)</option>
          <option value="FIELD">Field visit (marketing team)</option>
          <option value="TELECALLER">Telecaller (remote)</option>
        </Select>
        <Input label="Signatory Name *" value={form.signedByName || ''} onChange={e => setForm(p => ({ ...p, signedByName: e.target.value }))} placeholder="Full name of professional" />
        <ImageUpload label="Upload Signed Agreement (scan/photo)" folder="agreements"
          value={form.documentUrl} onUpload={url => setForm(p => ({ ...p, documentUrl: url }))} />
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: CLR.text2, marginBottom: 6 }}>Digital Signature (optional)</div>
          {sig
            ? <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <img src={sig} alt="sig" style={{ height: 50, border: `0.5px solid ${CLR.border}`, borderRadius: 8 }} />
                <Button size="sm" onClick={() => setSig('')}>Remove</Button>
              </div>
            : <Button size="sm" onClick={() => setShowSig(true)}><i className="ti ti-pencil" aria-hidden="true" /> Draw Signature</Button>}
        </div>
        {showSig && (
          <div style={{ marginBottom: 14, padding: 14, background: '#F8F9FD', borderRadius: 12 }}>
            <SignaturePad onSave={dataUrl => { setSig(dataUrl); setShowSig(false); }} onClose={() => setShowSig(false)} />
          </div>
        )}
        <Textarea label="Notes" value={form.notes || ''} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="primary" style={{ flex: 1 }} onClick={submitAgreement} loading={saving}>Record Agreement</Button>
          <Button style={{ flex: 1 }} onClick={() => { setShowAgree(false); setForm({}); setSig(''); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// ADMIN: Document review panel (approve / reject docs)
// ═══════════════════════════════════════════════════════════════════
export function DocumentReviewPanel({ type = 'vendor' }) {
  // type = 'vendor' | 'sp'
  const [items,   setItems]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [selected,setSelected]= useState(null);
  const [rejForm, setRejForm] = useState({ remarks: '' });
  const { toast, ToastContainer } = useToast();
  const spId = new URLSearchParams(window.location.search).get('id');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      // Get all pending docs across all vendors/SPs
      const endpoint = type === 'vendor' ? '/vendors' : '/service-persons';
      const res = await api.get(endpoint, { params: { pageSize: 200 } });
      const entities = unwrap(res);
const filteredEntities = spId
  ? entities.filter(
      e => String(e.Id || e.id) === String(spId)
    )
  : entities;
      // Load docs for each
      const withDocs = await Promise.all(filteredEntities.map(async e => {
        try {
          const id = e.id || e.Id;
          const docsRes = type === 'vendor'
            ? await onboardAPI.vendorDocs(id)
            : await onboardAPI.spDocs(id);
          const docs = docsRes.data || [];
          const pendingDocs = docs.filter(
  d => (d.status || d.Status) === 'PENDING'
);
          return pendingDocs.length > 0 ? { entity: e, docs: pendingDocs } : null;
        } catch { return null; }
      }));

      setItems(withDocs.filter(Boolean));
    } catch (e) { setError(e?.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  }, [type]);

  useEffect(() => { load(); }, [load]);

  const approveDoc = async (doc, entityId) => {
    try {
      const fn = type === 'vendor' ? onboardAPI.approveVendorDoc : onboardAPI.approveSpDoc;
      await fn(doc.id || doc.Id, { status: 'APPROVED', remarks: 'Approved by admin' });
      toast(`${doc.docType || doc.DocType} approved ✓`); load();
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
  };

  const rejectDoc = async () => {
    if (!rejForm.remarks) { toast('Please enter rejection reason', 'error'); return; }
    try {
      const fn = type === 'vendor' ? onboardAPI.approveVendorDoc : onboardAPI.approveSpDoc;
      await fn(selected.doc.id || selected.doc.Id, { status: 'REJECTED', remarks: rejForm.remarks });
      toast('Document rejected'); setSelected(null); setRejForm({ remarks: '' }); load();
    } catch (e) { toast(e?.response?.data?.message || 'Failed', 'error'); }
  };
  const approveServicePerson = async (id) => {
  try {
    await spAPI.approve(id);
    await spAPI.verify(id);

    toast('Service Person Approved ✓');

    load();
  } catch (e) {
    toast(
      e?.response?.data?.message || 'Failed',
      'error'
    );
  }
};
const approveVendor = async (id) => {
  try {
    await vendorsAPI.approve(id);

    toast('Vendor Approved ✓');

    load();
  } catch (e) {
    toast(
      e?.response?.data?.message || 'Failed',
      'error'
    );
  }
};

const rejectServicePerson = async (id) => {
  try {
    await spAPI.reject(id);

    toast('Service Person Rejected ✓');

    load();
  } catch (e) {
    toast(
      e?.response?.data?.message || 'Failed',
      'error'
    );
  }
};

const rejectVendor = async (id) => {
  try {
    await vendorsAPI.reject(id, 'Rejected by Admin');

    toast('Vendor Rejected ✓');

    load();
  } catch (e) {
    toast(
      e?.response?.data?.message || 'Failed',
      'error'
    );
  }
};

  const accentColor = type === 'vendor' ? CLR.orange : '#7C3AED';
  const entityLabel = type === 'vendor' ? 'vendor' : 'service person';

  return (
    <div>
      <ToastContainer />
      <PageHeader title={`Document Review — ${type === 'vendor' ? 'Vendors' : 'Service Persons'}`}
        subtitle={`${items.reduce((sum, i) => sum + i.docs.length, 0)} documents pending review`}
        action={<Button size="sm" onClick={load}><i className="ti ti-refresh" aria-hidden="true" /></Button>} />

      {error   && <ErrorState error={error} onRetry={load} />}
      {loading && <Spinner text="Loading pending documents…" />}

      {!loading && !error && items.length === 0 && (
        <div style={{ textAlign: 'center', padding: 60, color: CLR.text3 }}>
          <i className="ti ti-circle-check" style={{ fontSize: 48, color: CLR.green, display: 'block', marginBottom: 12 }} aria-hidden="true" />
          <div style={{ fontSize: 16, fontWeight: 500, color: CLR.text2 }}>All clear!</div>
          <div style={{ fontSize: 13, marginTop: 6 }}>No pending documents to review</div>
        </div>
      )}

      {!loading && !error && items.map(({ entity, docs }) => {
  

const id = entity.id || entity.Id;

const name =
  entity.BusinessName ||
  entity.businessName ||
  entity.FullName ||
  entity.fullName ||
  entity.Name ||
  entity.name ||
  entity.UserName ||
  entity.userName ||
  `${type === 'vendor' ? 'Vendor' : 'SP'} #${id}`;
        return (
          <Card key={id} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 14 }}>{name}</div>
                <div style={{ fontSize: 12, color: CLR.text3 }}>{type === 'vendor' ? `Vendor #${id}` : `SP #${id}`}</div>
              </div>
             <div style={{ display:'flex', gap:8 }}>
  <Badge color="amber">
    {docs.length} pending
  </Badge>

  {type === 'sp' && (
    <>
      <Button
        size="sm"
        variant="success"
        onClick={() => approveServicePerson(id)}
      >
        Approve SP
      </Button>

      <Button
        size="sm"
        variant="danger"
        onClick={() => rejectServicePerson(id)}
      >
        Reject SP
      </Button>
    </>
  )}
  {type === 'vendor' && (
  <>
    <Button
      size="sm"
      variant="success"
      onClick={() => approveVendor(id)}
    >
      Approve Vendor
    </Button>

    <Button
      size="sm"
      variant="danger"
      onClick={() => rejectVendor(id)}
    >
      Reject Vendor
    </Button>
  </>
)}
</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {docs.map(doc => (
                <div key={doc.id || doc.Id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: '#F8F9FD', borderRadius: 10, border: `0.5px solid ${CLR.border}` }}>
                  <i className="ti ti-file" style={{ fontSize: 20, color: accentColor }} aria-hidden="true" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{doc.docType || doc.DocType}</div>
                    {doc.remarks && <div style={{ fontSize: 11, color: CLR.text3 }}>{doc.remarks}</div>}
                    <div style={{ fontSize: 11, color: CLR.text3 }}>Uploaded {new Date(doc.createdAt || doc.CreatedAt).toLocaleDateString('en-IN')}</div>
                  </div>
                  {(doc.fileUrl || doc.FileUrl) &&  (
                    <a href={doc.fileUrl || doc.FileUrl} target="_blank" rel="noreferrer"
                      style={{ padding: '5px 10px', background: CLR.blueL, border: `0.5px solid ${CLR.blue}`, borderRadius: 7, fontSize: 12, color: '#0C447C', textDecoration: 'none', whiteSpace: 'nowrap' }}>
                      <i className="ti ti-eye" aria-hidden="true" /> View Doc
                    </a>
                  )}
                  <Button size="sm" variant="success" onClick={() => approveDoc(doc, id)}>
                    <i className="ti ti-check" aria-hidden="true" /> Approve
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => setSelected({ doc, entityName: name })}>
                    <i className="ti ti-x" aria-hidden="true" /> Reject
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        );
      })}

      {/* Rejection modal */}
      <Modal open={!!selected} onClose={() => { setSelected(null); setRejForm({ remarks: '' }); }} title="Reject Document" width={440}>
        <Alert type="danger">This will notify the {entityLabel} to re-upload the document.</Alert>
        <div style={{ padding: '10px 12px', background: '#F8F9FD', borderRadius: 8, marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 500 }}>{selected?.entityName}</div>
          <div style={{ fontSize: 12, color: CLR.text3 }}>Document: {selected?.doc?.docType}</div>
        </div>
        <Textarea label="Rejection Reason *" value={rejForm.remarks} onChange={e => setRejForm({ remarks: e.target.value })}
          placeholder="e.g. Image is blurry. Please re-upload a clear scan. GST number on doc doesn't match registration." rows={3} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="danger" style={{ flex: 1 }} onClick={rejectDoc}>Reject Document</Button>
          <Button style={{ flex: 1 }} onClick={() => { setSelected(null); setRejForm({ remarks: '' }); }}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

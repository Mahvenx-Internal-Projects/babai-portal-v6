import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { spAPI, onboardAPI } from '../../api';

export default function SpOnboardingDashboard() {
  const [servicePersons, setServicePersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [docCounts, setDocCounts] = useState({});
  const totalSPs = servicePersons.length;

const approvedSPs = servicePersons.filter(
  sp => (sp.Status || sp.status) === 'ACTIVE'
).length;
const pendingSPs = servicePersons.filter(
  sp => (sp.Status || sp.status) === 'PENDING'
).length;
const rejectedSPs = servicePersons.filter(
  sp => (sp.Status || sp.status) === 'INACTIVE'
).length;

  const navigate = useNavigate();

  useEffect(() => {
    loadServicePersons();
  }, []);

const loadServicePersons = async () => {
  try {
    const res = await spAPI.list();

    const persons = res.data.items || [];

    setServicePersons(persons);

    const counts = {};

    for (const sp of persons) {
      try {
        const id = sp.Id || sp.id;

        const docsRes = await onboardAPI.spDocs(id);

        const docs = docsRes.data || [];

        const approvedDocs = docs.filter(
          d => (d.status || d.Status) === 'APPROVED'
        );

       counts[id] = {
  approved: approvedDocs.length,
  total: 8
};
      } catch (err) {
        console.error('Failed to load docs for SP:', sp, err);

        counts[sp.Id || sp.id] = {
          approved: 0,
          total: 0
        };
      }
    }


    setDocCounts(counts);
  } catch (err) {
    console.error(err);
  } finally {
    setLoading(false);
  }
};

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h2 style={{ marginBottom: 20 }}>
        SP Onboarding
      </h2>
      <div
  style={{
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 16,
    marginBottom: 20
  }}
>
  <div
    style={{
      background: '#fff',
      padding: 20,
      borderRadius: 12,
      border: '1px solid #eee'
    }}
  >
    <div style={{ fontSize: 13, color: '#666' }}>
      Total Service Persons
    </div>

    <div
      style={{
        fontSize: 28,
        fontWeight: 700,
        marginTop: 8
      }}
    >
      {totalSPs}
    </div>
  </div>
  <div
  style={{
    background: '#fff',
    padding: 20,
    borderRadius: 12,
    border: '1px solid #eee'
  }}
>
  <div style={{ fontSize: 13, color: '#666' }}>
    Pending
  </div>

  <div
    style={{
      fontSize: 28,
      fontWeight: 700,
      color: '#f59e0b',
      marginTop: 8
    }}
  >
    {pendingSPs}
  </div>
</div>

  <div
    style={{
      background: '#fff',
      padding: 20,
      borderRadius: 12,
      border: '1px solid #eee'
    }}
  >
    <div style={{ fontSize: 13, color: '#666' }}>
      Approved
    </div>

    <div
      style={{
        fontSize: 28,
        fontWeight: 700,
        color: '#16a34a',
        marginTop: 8
      }}
    >
      {approvedSPs}
    </div>
  </div>

  <div
    style={{
      background: '#fff',
      padding: 20,
      borderRadius: 12,
      border: '1px solid #eee'
    }}
  >
    <div style={{ fontSize: 13, color: '#666' }}>
      Rejected
    </div>

    <div
      style={{
        fontSize: 28,
        fontWeight: 700,
        color: '#dc2626',
        marginTop: 8
      }}
    >
      {rejectedSPs}
    </div>
  </div>
</div>

      <div style={{ overflowX: 'auto' }}>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            background: '#fff'
          }}
        >
          <thead>
            <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ padding: 12, textAlign: 'left' }}>Name</th>
              <th style={{ padding: 12, textAlign: 'left' }}>Phone</th>
              <th style={{ padding: 12, textAlign: 'left' }}>Skills</th>
              <th style={{ padding: 12, textAlign: 'left' }}>Experience</th>
              <th style={{ padding: 12, textAlign: 'left' }}>Status</th>
              <th style={{ padding: 12, textAlign: 'left' }}>Documents</th>
              <th style={{ padding: 12, textAlign: 'center' }}>Actions</th>
              <th style={{ padding: 12, textAlign: 'center' }}>Approval</th>
            </tr>
          </thead>

          <tbody>
            {servicePersons.map(sp => (
              <tr
                key={sp.Id || sp.id}
                style={{ borderBottom: '1px solid #f1f5f9' }}
              >
                <td style={{ padding: 12 }}>
                  {sp.FullName ||
                    sp.fullName ||
                    sp.Name ||
                    sp.name ||
                    '-'}
                </td>

                <td style={{ padding: 12 }}>
                  {sp.Phone || sp.phone || '-'}
                </td>

     <td style={{ padding: 12 }}>
  {sp.SkillTags || sp.skills || '-'}
</td>

                <td style={{ padding: 12 }}>
                  {sp.Experience || sp.experience || '-'}
                </td>

                <td style={{ padding: 12 }}>
                  {sp.Status || sp.status || '-'}
                </td>

<td style={{ padding: 12 }}>
  {docCounts[sp.Id || sp.id]
    ? `${docCounts[sp.Id || sp.id].approved}/${docCounts[sp.Id || sp.id].total}`
    : '0/0'}
</td>

                <td style={{ padding: 12 }}>
                  <div
                    style={{
                      display: 'flex',
                      gap: 6,
                      justifyContent: 'center'
                    }}
                  >
    <button
  onClick={() =>
    navigate(`/admin/onboarding/sp/${sp.Id || sp.id}`)
  }
  style={{
    padding: '6px 12px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    background: '#fff',
    cursor: 'pointer'
  }}
>
  👁 View
</button>
                  </div>
                </td>

                <td style={{ padding: 12, textAlign: 'center' }}>
     <button
 onClick={() =>
  navigate(`/admin/onboarding/docs/sp?id=${sp.Id || sp.id}`)
}
  style={{
    padding: '6px 12px',
    border: '1px solid #f59e0b',
    borderRadius: '8px',
    background: '#fff7ed',
    color: '#b45309',
    cursor: 'pointer',
    fontWeight: 500
  }}
>
  Review Docs
</button>
                </td>
              </tr>
            ))}

            {servicePersons.length === 0 && (
              <tr>
                <td
                  colSpan="8"
                  style={{
                    textAlign: 'center',
                    padding: 40,
                    color: '#64748b'
                  }}
                >
                  No Service Persons Found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
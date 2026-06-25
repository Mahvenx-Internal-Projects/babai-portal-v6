import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { vendorsAPI, onboardAPI } from '../../api';

export default function VendorOnboardingDashboard() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [docCounts, setDocCounts] = useState({});

  const navigate = useNavigate();

  const totalVendors = vendors.length;

  const approvedVendors = vendors.filter(
    v => (v.Status || v.status) === 'APPROVED'
  ).length;

  const pendingVendors = vendors.filter(
    v => (v.Status || v.status) === 'PENDING'
  ).length;

  const rejectedVendors = vendors.filter(
    v =>
      (v.Status || v.status) === 'REJECTED' ||
      (v.Status || v.status) === 'SUSPENDED'
  ).length;

  useEffect(() => {
    loadVendors();
  }, []);

  const loadVendors = async () => {
  try {
    const vendorsData = await vendorsAPI.list({ pageSize: 200 });


    const vendorList =
      vendorsData?.data?.items ||
      vendorsData?.items ||
      vendorsData?.data ||
      [];

    setVendors(vendorList);

    const counts = {};

    for (const vendor of vendorList) {
      try {
        const id = vendor.Id || vendor.id;

        const docsRes = await onboardAPI.vendorDocs(id);

        const docs =
          docsRes?.data?.items ||
          docsRes?.data ||
          [];

        const approvedDocs = docs.filter(
          d =>
            (d.Status || d.status || '').toUpperCase() ===
            'APPROVED'
        );

        counts[id] = {
          approved: approvedDocs.length,
          total: 8
        };
      } catch (err) {
        console.error(
          "Vendor docs error:",
          vendor,
          err
        );

        counts[vendor.Id || vendor.id] = {
          approved: 0,
          total: 8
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
        Vendor Onboarding
      </h2>

      {/* Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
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
            Total Vendors
          </div>

          <div
            style={{
              fontSize: 28,
              fontWeight: 700,
              marginTop: 8
            }}
          >
            {totalVendors}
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
            {pendingVendors}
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
            {approvedVendors}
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
            {rejectedVendors}
          </div>
        </div>
      </div>

      {/* Table */}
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
              <th style={{ padding: 12, textAlign: 'left' }}>
                Business Name
              </th>

              <th style={{ padding: 12, textAlign: 'left' }}>
                Phone
              </th>

              <th style={{ padding: 12, textAlign: 'left' }}>
                Type
              </th>

              <th style={{ padding: 12, textAlign: 'left' }}>
                City
              </th>

              <th style={{ padding: 12, textAlign: 'left' }}>
                Status
              </th>

              <th style={{ padding: 12, textAlign: 'left' }}>
                Documents
              </th>

              <th style={{ padding: 12, textAlign: 'center' }}>
                Actions
              </th>

              <th style={{ padding: 12, textAlign: 'center' }}>
                Approval
              </th>
            </tr>
          </thead>

          <tbody>
            {vendors.map(vendor => (
              <tr
                key={vendor.Id || vendor.id}
                style={{
                  borderBottom: '1px solid #f1f5f9'
                }}
              >
                <td style={{ padding: 12 }}>
                  {vendor.BusinessName || '-'}
                </td>

                <td style={{ padding: 12 }}>
                  {vendor.Phone || '-'}
                </td>

                <td style={{ padding: 12 }}>
                  {vendor.BusinessType || '-'}
                </td>

                <td style={{ padding: 12 }}>
                  {vendor.City || '-'}
                </td>

                <td style={{ padding: 12 }}>
                  {vendor.Status || '-'}
                </td>

                <td style={{ padding: 12 }}>
                  {docCounts[vendor.Id || vendor.id]
                    ? `${docCounts[vendor.Id || vendor.id].approved}/${docCounts[vendor.Id || vendor.id].total}`
                    : '0/8'}
                </td>

                <td style={{ padding: 12 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center'
                    }}
                  >
                    <button
                      onClick={() =>
                        navigate(
                          `/admin/onboarding/vendor/${vendor.Id || vendor.id}`
                        )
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

                <td
                  style={{
                    padding: 12,
                    textAlign: 'center'
                  }}
                >
                  <button
                    onClick={() =>
                      navigate(
                        `/admin/onboarding/docs/vendors?id=${vendor.Id || vendor.id}`
                      )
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

            {vendors.length === 0 && (
              <tr>
                <td
                  colSpan="8"
                  style={{
                    textAlign: 'center',
                    padding: 40,
                    color: '#64748b'
                  }}
                >
                  No Vendors Found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
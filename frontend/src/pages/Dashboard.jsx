import { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar.jsx';
import Pagination from '../components/Pagination.jsx';
import ContactFormModal from '../components/ContactFormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ActivityLogPanel from '../components/ActivityLogPanel.jsx';
import {
  getContactsApi,
  createContactApi,
  updateContactApi,
  deleteContactApi,
  exportContactsCsvApi,
  getActivityLogsApi,
} from '../api/contactsApi';

const PAGE_SIZE = 10;
const STATUS_OPTIONS = ['All', 'Lead', 'Prospect', 'Customer'];

export default function Dashboard() {
  const [contacts, setContacts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [page, setPage] = useState(1);

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [deletingContact, setDeletingContact] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: PAGE_SIZE };
      if (search.trim()) params.search = search.trim();
      if (status !== 'All') params.status = status;

      const { data } = await getContactsApi(params);
      setContacts(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load contacts');
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const { data } = await getActivityLogsApi({ limit: 15 });
      setLogs(data.data);
    } catch {
      // non-critical, ignore
    } finally {
      setLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Reset to page 1 whenever search/filter changes
  useEffect(() => {
    setPage(1);
  }, [search, status]);

  const handleCreate = async (payload) => {
    await createContactApi(payload);
    await fetchContacts();
    await fetchLogs();
  };

  const handleUpdate = async (payload) => {
    await updateContactApi(editingContact._id, payload);
    await fetchContacts();
    await fetchLogs();
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteContactApi(deletingContact._id);
      setDeletingContact(null);
      await fetchContacts();
      await fetchLogs();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete contact');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await exportContactsCsvApi();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'contacts.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setError('Failed to export contacts');
    }
  };

  return (
    <div className="app-shell">
      <Navbar />
      <div className="dashboard-layout">
        <main className="main-content">
          <div className="dashboard-header">
            <h1 style={{ margin: 0 }}>Contacts</h1>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" onClick={handleExportCsv}>
                Export CSV
              </button>
              <button
                className="btn btn-primary"
                style={{ width: 'auto' }}
                onClick={() => {
                  setEditingContact(null);
                  setShowFormModal(true);
                }}
              >
                + Add Contact
              </button>
            </div>
          </div>

          <div className="toolbar">
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ minWidth: 240 }}
            />
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All statuses' : s}
                </option>
              ))}
            </select>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="table-wrapper">
            {loading ? (
              <div style={{ padding: 40 }}>
                <div className="spinner" />
              </div>
            ) : contacts.length === 0 ? (
              <div className="empty-state">No contacts found. Try adjusting your search or add a new contact.</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Company</th>
                    <th>Status</th>
                    <th>Updated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.map((c) => (
                    <tr key={c._id}>
                      <td>{c.name}</td>
                      <td>{c.email}</td>
                      <td>{c.phone}</td>
                      <td>{c.company || '—'}</td>
                      <td>
                        <span className={`badge badge-${c.status}`}>{c.status}</span>
                      </td>
                      <td>{new Date(c.updatedAt).toLocaleDateString()}</td>
                      <td>
                        <div className="actions-cell">
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setEditingContact(c);
                              setShowFormModal(true);
                            }}
                          >
                            Edit
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => setDeletingContact(c)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />

          <div style={{ marginTop: 24 }}>
            <ActivityLogPanel logs={logs} loading={logsLoading} />
          </div>
        </main>
      </div>

      {showFormModal && (
        <ContactFormModal
          initialData={editingContact}
          onClose={() => setShowFormModal(false)}
          onSubmit={editingContact ? handleUpdate : handleCreate}
        />
      )}

      {deletingContact && (
        <ConfirmDialog
          title="Delete contact"
          message={`Are you sure you want to delete "${deletingContact.name}"? This cannot be undone.`}
          onCancel={() => setDeletingContact(null)}
          onConfirm={handleDelete}
          confirming={deleting}
        />
      )}
    </div>
  );
}

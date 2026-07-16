function timeAgo(dateStr) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function ActivityLogPanel({ logs, loading }) {
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Recent Activity</h3>
      {loading && <div className="spinner" />}
      {!loading && logs.length === 0 && <p className="empty-state">No activity yet</p>}
      {!loading && logs.length > 0 && (
        <ul className="activity-list">
          {logs.map((log) => (
            <li key={log._id}>
              <div>{log.message}</div>
              <div className="activity-meta">{timeAgo(log.createdAt)}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

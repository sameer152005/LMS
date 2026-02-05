import { useNavigate } from 'react-router-dom';

export default function UserDashboard({ user, onLogout }) {
  const navigate = useNavigate();

  const transactionOptions = [
    { title: 'Request Book', description: 'Request books from library', path: '/transactions/request-book' },
    { title: 'Return Book', description: 'Return borrowed books', path: '/transactions/return-book' },
    { title: 'View Issued Books', description: 'See all issued books', path: '/transactions/view-issued' },
  ];

  const reportOptions = [
    { title: 'Membership Report', description: 'View all members', path: '/reports/membership' },
    { title: 'Book Report', description: 'View book transactions', path: '/reports/books' },
  ];

  return (
    <div className="page-container" data-testid="user-dashboard">
      <div className="header">
        <div>
          <h1 data-testid="dashboard-title">Library Management System</h1>
          <p style={{ margin: '4px 0 0 0', color: '#6b7280' }}>Welcome, {user.name} (User)</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/')} data-testid="home-button">Home</button>
          <button className="btn btn-danger" onClick={onLogout} data-testid="logout-button">Logout</button>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Transactions Module</h2>
        <div className="dashboard-grid">
          {transactionOptions.map((option, index) => (
            <div key={index} className="dashboard-card" onClick={() => navigate(option.path)} data-testid={`transaction-option-${index}`}>
              <h3>{option.title}</h3>
              <p>{option.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <h2 style={{ marginTop: 0 }}>Reports Module</h2>
        <div className="dashboard-grid">
          {reportOptions.map((option, index) => (
            <div key={index} className="dashboard-card" onClick={() => navigate(option.path)} data-testid={`report-option-${index}`}>
              <h3>{option.title}</h3>
              <p>{option.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
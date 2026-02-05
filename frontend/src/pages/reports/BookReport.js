import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function BookReport({ user, onLogout }) {
  const navigate = useNavigate();
  const [issues, setIssues] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all', 'issued', 'returned', 'overdue'

  useEffect(() => {
    fetchIssues();
  }, []);

  const fetchIssues = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/reports/books`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIssues(response.data);
    } catch (error) {
      toast.error('Failed to fetch book report');
    }
  };

  const filteredIssues = issues.filter(issue => {
    if (filter === 'all') return true;
    return issue.status === filter;
  });

  return (
    <div className="page-container" data-testid="book-report-page">
      <div className="header">
        <h1>Book Issue/Return Report</h1>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/')} data-testid="home-button">Home</button>
          <button className="btn btn-danger" onClick={onLogout} data-testid="logout-button">Logout</button>
        </div>
      </div>

      <div className="card">
        <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <label style={{ marginRight: '12px', fontWeight: '500' }}>Filter by Status:</label>
            <select 
              value={filter} 
              onChange={(e) => setFilter(e.target.value)}
              style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #d1d5db' }}
              data-testid="filter-book-report-dropdown"
            >
              <option value="all">All</option>
              <option value="issued">Issued</option>
              <option value="returned">Returned</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
          <div style={{ fontSize: '14px', color: '#6b7280' }}>
            Total Transactions: {filteredIssues.length}
          </div>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Issue ID</th>
              <th>Member</th>
              <th>Membership No.</th>
              <th>Book</th>
              <th>Book ID</th>
              <th>Issue Date</th>
              <th>Due Date</th>
              <th>Return Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredIssues.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center' }}>No transactions found</td>
              </tr>
            ) : (
              filteredIssues.map((issue) => (
                <tr key={issue.issue_id}>
                  <td>{issue.issue_id}</td>
                  <td>{issue.member_name}</td>
                  <td>{issue.membership_number}</td>
                  <td>{issue.book_title}</td>
                  <td>{issue.book_id}</td>
                  <td>{new Date(issue.issue_date).toLocaleDateString()}</td>
                  <td>{new Date(issue.due_date).toLocaleDateString()}</td>
                  <td>{issue.return_date ? new Date(issue.return_date).toLocaleDateString() : '-'}</td>
                  <td>
                    <span className={`badge badge-${
                      issue.status === 'issued' ? 'success' : 
                      issue.status === 'returned' ? 'info' : 'danger'
                    }`}>
                      {issue.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
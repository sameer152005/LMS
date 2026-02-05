import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ReturnBook({ user, onLogout }) {
  const navigate = useNavigate();
  const [issues, setIssues] = useState([]);
  const [selectedIssue, setSelectedIssue] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchIssues();
  }, []);

  const fetchIssues = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/transactions/issues`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIssues(response.data.filter(i => i.status === 'issued'));
    } catch (error) {
      toast.error('Failed to fetch issued books');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedIssue) {
      toast.error('Please select an issued book');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API}/transactions/return`, 
        { issue_id: selectedIssue },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.status === 'overdue') {
        toast.warning('Book returned but it was overdue!');
      } else {
        toast.success('Book returned successfully');
      }
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to return book');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" data-testid="return-book-page">
      <div className="header">
        <h1>Return Book</h1>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/')} data-testid="home-button">Home</button>
          <button className="btn btn-danger" onClick={onLogout} data-testid="logout-button">Logout</button>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Issued Book *</label>
            <select
              value={selectedIssue}
              onChange={(e) => setSelectedIssue(e.target.value)}
              required
              data-testid="select-issue-dropdown"
            >
              <option value="">-- Select Book to Return --</option>
              {issues.map((issue) => (
                <option key={issue.issue_id} value={issue.issue_id}>
                  {issue.issue_id} - {issue.book_title} (Member: {issue.member_name})
                </option>
              ))}
            </select>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={loading}
            data-testid="return-book-button"
          >
            {loading ? 'Returning...' : 'Return Book'}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <h3>Currently Issued Books</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Issue ID</th>
              <th>Book</th>
              <th>Member</th>
              <th>Issue Date</th>
              <th>Due Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {issues.map((issue) => {
              const dueDate = new Date(issue.due_date);
              const isOverdue = dueDate < new Date();
              return (
                <tr key={issue.issue_id}>
                  <td>{issue.issue_id}</td>
                  <td>{issue.book_title}</td>
                  <td>{issue.member_name}</td>
                  <td>{new Date(issue.issue_date).toLocaleDateString()}</td>
                  <td>{dueDate.toLocaleDateString()}</td>
                  <td>
                    <span className={`badge badge-${isOverdue ? 'danger' : 'success'}`}>
                      {isOverdue ? 'Overdue' : 'Active'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
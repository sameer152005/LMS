import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function MembershipReport({ user, onLogout }) {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all', 'active', 'expired', 'cancelled'

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/reports/members`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMembers(response.data);
    } catch (error) {
      toast.error('Failed to fetch membership report');
    }
  };

  const filteredMembers = members.filter(member => {
    if (filter === 'all') return true;
    return member.status === filter;
  });

  return (
    <div className="page-container" data-testid="membership-report-page">
      <div className="header">
        <h1>Membership Report</h1>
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
              data-testid="filter-membership-dropdown"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div style={{ fontSize: '14px', color: '#6b7280' }}>
            Total Members: {filteredMembers.length}
          </div>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Membership No.</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Duration</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredMembers.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center' }}>No members found</td>
              </tr>
            ) : (
              filteredMembers.map((member) => (
                <tr key={member.membership_number}>
                  <td>{member.membership_number}</td>
                  <td>{member.name}</td>
                  <td>{member.email}</td>
                  <td>{member.phone}</td>
                  <td>{member.duration}</td>
                  <td>{new Date(member.start_date).toLocaleDateString()}</td>
                  <td>{new Date(member.end_date).toLocaleDateString()}</td>
                  <td>
                    <span className={`badge badge-${
                      member.status === 'active' ? 'success' : 
                      member.status === 'cancelled' ? 'danger' : 'warning'
                    }`}>
                      {member.status}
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
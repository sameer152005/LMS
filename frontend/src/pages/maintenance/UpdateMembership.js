import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function UpdateMembership({ user, onLogout }) {
  const navigate = useNavigate();
  const [membershipNumber, setMembershipNumber] = useState('');
  const [memberData, setMemberData] = useState(null);
  const [action, setAction] = useState('extend'); // 'extend' or 'cancel'
  const [extendDuration, setExtendDuration] = useState('6months');
  const [loading, setLoading] = useState(false);

  const fetchMember = async () => {
    if (!membershipNumber) {
      toast.error('Please enter membership number');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/maintenance/members/${membershipNumber}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMemberData(response.data);
      toast.success('Member found');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Member not found');
      setMemberData(null);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    
    if (!memberData) {
      toast.error('Please fetch member details first');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const updateData = {
        membership_number: membershipNumber,
        cancel: action === 'cancel',
        extend_duration: action === 'extend' ? extendDuration : null
      };

      await axios.put(`${API}/maintenance/members`, updateData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Membership ${action === 'cancel' ? 'cancelled' : 'extended'} successfully`);
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update membership');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" data-testid="update-membership-page">
      <div className="header">
        <h1>Update Membership</h1>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/')} data-testid="home-button">Home</button>
          <button className="btn btn-danger" onClick={onLogout} data-testid="logout-button">Logout</button>
        </div>
      </div>

      <div className="card">
        <div className="form-group">
          <label>Membership Number *</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              value={membershipNumber}
              onChange={(e) => setMembershipNumber(e.target.value)}
              placeholder="Enter membership number (e.g., MEM001)"
              style={{ flex: 1 }}
              data-testid="membership-number-input"
            />
            <button 
              className="btn btn-primary" 
              onClick={fetchMember}
              data-testid="fetch-member-button"
            >
              Fetch
            </button>
          </div>
        </div>

        {memberData && (
          <form onSubmit={handleUpdate}>
            <div style={{ padding: '16px', backgroundColor: '#f9fafb', borderRadius: '6px', marginBottom: '20px' }}>
              <h3 style={{ marginTop: 0 }}>Member Details</h3>
              <p><strong>Name:</strong> {memberData.name}</p>
              <p><strong>Email:</strong> {memberData.email}</p>
              <p><strong>Phone:</strong> {memberData.phone}</p>
              <p><strong>Status:</strong> <span className={`badge badge-${memberData.status === 'active' ? 'success' : 'danger'}`}>{memberData.status}</span></p>
              <p><strong>End Date:</strong> {new Date(memberData.end_date).toLocaleDateString()}</p>
            </div>

            <div className="form-group">
              <label>Action *</label>
              <div className="radio-group">
                <div className="radio-option">
                  <input
                    type="radio"
                    id="extend"
                    name="action"
                    value="extend"
                    checked={action === 'extend'}
                    onChange={(e) => setAction(e.target.value)}
                    data-testid="action-extend"
                  />
                  <label htmlFor="extend">Extend Membership</label>
                </div>
                <div className="radio-option">
                  <input
                    type="radio"
                    id="cancel"
                    name="action"
                    value="cancel"
                    checked={action === 'cancel'}
                    onChange={(e) => setAction(e.target.value)}
                    data-testid="action-cancel"
                  />
                  <label htmlFor="cancel">Cancel Membership</label>
                </div>
              </div>
            </div>

            {action === 'extend' && (
              <div className="form-group">
                <label>Extend Duration *</label>
                <div className="radio-group">
                  <div className="radio-option">
                    <input
                      type="radio"
                      id="extend-6months"
                      name="extend_duration"
                      value="6months"
                      checked={extendDuration === '6months'}
                      onChange={(e) => setExtendDuration(e.target.value)}
                      data-testid="extend-duration-6months"
                    />
                    <label htmlFor="extend-6months">6 Months</label>
                  </div>
                  <div className="radio-option">
                    <input
                      type="radio"
                      id="extend-1year"
                      name="extend_duration"
                      value="1year"
                      checked={extendDuration === '1year'}
                      onChange={(e) => setExtendDuration(e.target.value)}
                      data-testid="extend-duration-1year"
                    />
                    <label htmlFor="extend-1year">1 Year</label>
                  </div>
                  <div className="radio-option">
                    <input
                      type="radio"
                      id="extend-2years"
                      name="extend_duration"
                      value="2years"
                      checked={extendDuration === '2years'}
                      onChange={(e) => setExtendDuration(e.target.value)}
                      data-testid="extend-duration-2years"
                    />
                    <label htmlFor="extend-2years">2 Years</label>
                  </div>
                </div>
              </div>
            )}

            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading}
              data-testid="update-membership-button"
            >
              {loading ? 'Updating...' : action === 'cancel' ? 'Cancel Membership' : 'Extend Membership'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
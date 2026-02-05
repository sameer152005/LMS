import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AddMembership({ user, onLogout }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    duration: '6months'
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.phone || !formData.address) {
      toast.error('All fields are mandatory');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/maintenance/members`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Membership added successfully');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add membership');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" data-testid="add-membership-page">
      <div className="header">
        <h1>Add Membership</h1>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/')} data-testid="home-button">Home</button>
          <button className="btn btn-danger" onClick={onLogout} data-testid="logout-button">Logout</button>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              placeholder="Enter member name"
              required
              data-testid="member-name-input"
            />
          </div>

          <div className="form-group">
            <label>Email *</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              placeholder="Enter email"
              required
              data-testid="member-email-input"
            />
          </div>

          <div className="form-group">
            <label>Phone *</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({...formData, phone: e.target.value})}
              placeholder="Enter phone number"
              required
              data-testid="member-phone-input"
            />
          </div>

          <div className="form-group">
            <label>Address *</label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData({...formData, address: e.target.value})}
              placeholder="Enter address"
              rows="3"
              required
              data-testid="member-address-input"
            />
          </div>

          <div className="form-group">
            <label>Membership Duration *</label>
            <div className="radio-group">
              <div className="radio-option">
                <input
                  type="radio"
                  id="6months"
                  name="duration"
                  value="6months"
                  checked={formData.duration === '6months'}
                  onChange={(e) => setFormData({...formData, duration: e.target.value})}
                  data-testid="duration-6months"
                />
                <label htmlFor="6months">6 Months</label>
              </div>
              <div className="radio-option">
                <input
                  type="radio"
                  id="1year"
                  name="duration"
                  value="1year"
                  checked={formData.duration === '1year'}
                  onChange={(e) => setFormData({...formData, duration: e.target.value})}
                  data-testid="duration-1year"
                />
                <label htmlFor="1year">1 Year</label>
              </div>
              <div className="radio-option">
                <input
                  type="radio"
                  id="2years"
                  name="duration"
                  value="2years"
                  checked={formData.duration === '2years'}
                  onChange={(e) => setFormData({...formData, duration: e.target.value})}
                  data-testid="duration-2years"
                />
                <label htmlFor="2years">2 Years</label>
              </div>
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={loading}
            data-testid="submit-membership-button"
          >
            {loading ? 'Adding...' : 'Add Membership'}
          </button>
        </form>
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function UpdateUser({ user, onLogout }) {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    password: '',
    role: 'user'
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/maintenance/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error) {
      toast.error('Failed to fetch users');
    }
  };

  const handleUserSelect = (email) => {
    setSelectedEmail(email);
    const selectedUser = users.find(u => u.email === email);
    if (selectedUser) {
      setFormData({
        name: selectedUser.name,
        password: '',
        role: selectedUser.role
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedEmail) {
      toast.error('Please select a user');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const updateData = {
        email: selectedEmail,
        name: formData.name,
        role: formData.role
      };
      
      if (formData.password) {
        updateData.password = formData.password;
      }

      await axios.put(`${API}/maintenance/users`, updateData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('User updated successfully');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" data-testid="update-user-page">
      <div className="header">
        <h1>Update User</h1>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/')} data-testid="home-button">Home</button>
          <button className="btn btn-danger" onClick={onLogout} data-testid="logout-button">Logout</button>
        </div>
      </div>

      <div className="card">
        <div className="form-group">
          <label>Select User *</label>
          <select
            value={selectedEmail}
            onChange={(e) => handleUserSelect(e.target.value)}
            required
            data-testid="select-user-dropdown"
          >
            <option value="">-- Select User --</option>
            {users.map((u) => (
              <option key={u.email} value={u.email}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
        </div>

        {selectedEmail && (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="Enter user name"
                required
                data-testid="update-user-name-input"
              />
            </div>

            <div className="form-group">
              <label>Password (Leave blank to keep current)</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                placeholder="Enter new password"
                data-testid="update-user-password-input"
              />
            </div>

            <div className="form-group">
              <label>Role *</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({...formData, role: e.target.value})}
                required
                data-testid="update-user-role-select"
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading}
              data-testid="update-user-button"
            >
              {loading ? 'Updating...' : 'Update User'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
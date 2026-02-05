import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function IssueBook({ user, onLogout }) {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [books, setBooks] = useState([]);
  const [formData, setFormData] = useState({
    membership_number: '',
    book_id: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchMembers();
    fetchBooks();
  }, []);

  const fetchMembers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/maintenance/members`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMembers(response.data.filter(m => m.status === 'active'));
    } catch (error) {
      toast.error('Failed to fetch members');
    }
  };

  const fetchBooks = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/transactions/books`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBooks(response.data.filter(b => b.available_quantity > 0));
    } catch (error) {
      toast.error('Failed to fetch books');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.membership_number || !formData.book_id) {
      toast.error('All fields are mandatory');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/transactions/issue`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Book issued successfully');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to issue book');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" data-testid="issue-book-page">
      <div className="header">
        <h1>Issue Book</h1>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/')} data-testid="home-button">Home</button>
          <button className="btn btn-danger" onClick={onLogout} data-testid="logout-button">Logout</button>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Member *</label>
            <select
              value={formData.membership_number}
              onChange={(e) => setFormData({...formData, membership_number: e.target.value})}
              required
              data-testid="select-member-dropdown"
            >
              <option value="">-- Select Member --</option>
              {members.map((member) => (
                <option key={member.membership_number} value={member.membership_number}>
                  {member.membership_number} - {member.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Select Book *</label>
            <select
              value={formData.book_id}
              onChange={(e) => setFormData({...formData, book_id: e.target.value})}
              required
              data-testid="select-book-dropdown"
            >
              <option value="">-- Select Book --</option>
              {books.map((book) => (
                <option key={book.book_id} value={book.book_id}>
                  {book.book_id} - {book.title} (Available: {book.available_quantity})
                </option>
              ))}
            </select>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={loading}
            data-testid="issue-book-button"
          >
            {loading ? 'Issuing...' : 'Issue Book'}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <h3>Available Books</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Book ID</th>
              <th>Title</th>
              <th>Author</th>
              <th>Category</th>
              <th>Available</th>
            </tr>
          </thead>
          <tbody>
            {books.map((book) => (
              <tr key={book.book_id}>
                <td>{book.book_id}</td>
                <td>{book.title}</td>
                <td>{book.author}</td>
                <td>{book.category}</td>
                <td>{book.available_quantity} / {book.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function RequestBook({ user, onLogout }) {
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [requests, setRequests] = useState([]);
  const [selectedBook, setSelectedBook] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchBooks();
    fetchRequests();
  }, []);

  const fetchBooks = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/transactions/books`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBooks(response.data);
    } catch (error) {
      toast.error('Failed to fetch books');
    }
  };

  const fetchRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/transactions/requests`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(response.data);
    } catch (error) {
      toast.error('Failed to fetch requests');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedBook) {
      toast.error('Please select a book');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/transactions/request`, 
        { book_id: selectedBook },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Book request submitted successfully');
      setSelectedBook('');
      fetchRequests();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to request book');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" data-testid="request-book-page">
      <div className="header">
        <h1>Request Book</h1>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/')} data-testid="home-button">Home</button>
          <button className="btn btn-danger" onClick={onLogout} data-testid="logout-button">Logout</button>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Book *</label>
            <select
              value={selectedBook}
              onChange={(e) => setSelectedBook(e.target.value)}
              required
              data-testid="select-book-request-dropdown"
            >
              <option value="">-- Select Book --</option>
              {books.map((book) => (
                <option key={book.book_id} value={book.book_id}>
                  {book.book_id} - {book.title} by {book.author}
                </option>
              ))}
            </select>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={loading}
            data-testid="submit-request-button"
          >
            {loading ? 'Requesting...' : 'Request Book'}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <h3>Your Book Requests</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Book</th>
              <th>Request Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center' }}>No requests found</td>
              </tr>
            ) : (
              requests.map((request) => (
                <tr key={request.request_id}>
                  <td>{request.request_id}</td>
                  <td>{request.book_title}</td>
                  <td>{new Date(request.request_date).toLocaleDateString()}</td>
                  <td>
                    <span className={`badge badge-${
                      request.status === 'approved' ? 'success' : 
                      request.status === 'rejected' ? 'danger' : 'warning'
                    }`}>
                      {request.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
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
                <td>
                  <span className={`badge badge-${book.available_quantity > 0 ? 'success' : 'danger'}`}>
                    {book.available_quantity} / {book.quantity}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
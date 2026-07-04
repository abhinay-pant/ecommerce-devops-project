import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const [form, setForm] = useState({
    username: '', email: '', password: '', password2: '', first_name: '', last_name: ''
  });
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(form);
      navigate('/login');
    } catch (err) {
      const data = err.response?.data;
      setError(data ? Object.values(data).flat().join(' ') : 'Registration failed.');
    }
  };

  return (
    <div className="auth-page">
      <form onSubmit={handleSubmit} className="auth-form">
        <h2>Create Account</h2>
        {error && <p className="error-text">{error}</p>}
        <input placeholder="Username" required
          onChange={(e) => setForm({ ...form, username: e.target.value })} />
        <input placeholder="Email" type="email" required
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="First Name"
          onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
        <input placeholder="Last Name"
          onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        <input placeholder="Password" type="password" required
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <input placeholder="Confirm Password" type="password" required
          onChange={(e) => setForm({ ...form, password2: e.target.value })} />
        <button type="submit">Register</button>
        <p>Have an account? <Link to="/login">Login</Link></p>
      </form>
    </div>
  );
}

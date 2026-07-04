import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateProfile } from '../services/authService';

export default function Profile() {
  const { user, refreshProfile } = useAuth();
  const [form, setForm] = useState({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (user) setForm(user);
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(form);
      await refreshProfile();
      setMessage('Profile updated.');
    } catch {
      setMessage('Update failed.');
    }
  };

  if (!user) return null;

  return (
    <div className="profile-page">
      <h2>My Profile</h2>
      {message && <p className="info-text">{message}</p>}
      <form onSubmit={handleSubmit} className="profile-form">
        <input placeholder="First Name" value={form.first_name || ''}
          onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
        <input placeholder="Last Name" value={form.last_name || ''}
          onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        <input placeholder="Phone" value={form.phone || ''}
          onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <input placeholder="Address" value={form.address_line1 || ''}
          onChange={(e) => setForm({ ...form, address_line1: e.target.value })} />
        <input placeholder="City" value={form.city || ''}
          onChange={(e) => setForm({ ...form, city: e.target.value })} />
        <input placeholder="State" value={form.state || ''}
          onChange={(e) => setForm({ ...form, state: e.target.value })} />
        <input placeholder="Postal Code" value={form.postal_code || ''}
          onChange={(e) => setForm({ ...form, postal_code: e.target.value })} />
        <button type="submit">Save</button>
      </form>
    </div>
  );
}

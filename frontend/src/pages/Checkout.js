import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { checkout } from '../services/orderService';
import { useCart } from '../context/CartContext';

export default function Checkout() {
  const [form, setForm] = useState({
    shipping_address_line1: '', shipping_address_line2: '', shipping_city: '',
    shipping_state: '', shipping_postal_code: '', shipping_country: '', notes: ''
  });
  const [error, setError] = useState('');
  const { cart, clear } = useCart();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await checkout(form);
      await clear();
      navigate(`/orders/${data.id}`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Checkout failed.');
    }
  };

  return (
    <div className="checkout-page">
      <h2>Checkout</h2>
      <p>Subtotal: ${cart.subtotal} ({cart.item_count} items) + $10.00 shipping</p>
      {error && <p className="error-text">{error}</p>}
      <form onSubmit={handleSubmit} className="checkout-form">
        <input placeholder="Address Line 1" required
          onChange={(e) => setForm({ ...form, shipping_address_line1: e.target.value })} />
        <input placeholder="Address Line 2"
          onChange={(e) => setForm({ ...form, shipping_address_line2: e.target.value })} />
        <input placeholder="City" required
          onChange={(e) => setForm({ ...form, shipping_city: e.target.value })} />
        <input placeholder="State" required
          onChange={(e) => setForm({ ...form, shipping_state: e.target.value })} />
        <input placeholder="Postal Code" required
          onChange={(e) => setForm({ ...form, shipping_postal_code: e.target.value })} />
        <input placeholder="Country" required
          onChange={(e) => setForm({ ...form, shipping_country: e.target.value })} />
        <textarea placeholder="Order notes (optional)"
          onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        <button type="submit">Place Order</button>
      </form>
    </div>
  );
}

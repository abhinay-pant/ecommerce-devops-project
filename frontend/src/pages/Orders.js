import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrders } from '../services/orderService';

export default function Orders() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    getOrders().then(({ data }) => setOrders(data.results || data));
  }, []);

  return (
    <div className="orders-page">
      <h2>Order History</h2>
      {orders.length === 0 ? <p>No orders yet.</p> : (
        <table className="orders-table">
          <thead>
            <tr><th>Order #</th><th>Status</th><th>Total</th><th>Date</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td><Link to={`/orders/${o.id}`}>{o.order_number}</Link></td>
                <td>{o.status}</td>
                <td>${o.total}</td>
                <td>{new Date(o.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

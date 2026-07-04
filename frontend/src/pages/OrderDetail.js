import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getOrderDetail } from '../services/orderService';

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    getOrderDetail(id).then(({ data }) => setOrder(data));
  }, [id]);

  if (!order) return <p>Loading...</p>;

  return (
    <div className="order-detail-page">
      <h2>Order {order.order_number}</h2>
      <p>Status: {order.status}</p>
      <p>Shipping to: {order.shipping_address_line1}, {order.shipping_city}, {order.shipping_state} {order.shipping_postal_code}, {order.shipping_country}</p>
      <table className="order-items-table">
        <thead><tr><th>Product</th><th>Unit Price</th><th>Qty</th><th>Line Total</th></tr></thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.id}>
              <td>{item.product_name}</td>
              <td>${item.unit_price}</td>
              <td>{item.quantity}</td>
              <td>${item.line_total}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Subtotal: ${order.subtotal}</h3>
      <h3>Shipping: ${order.shipping_cost}</h3>
      <h2>Total: ${order.total}</h2>
    </div>
  );
}

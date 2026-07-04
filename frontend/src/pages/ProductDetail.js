import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getProductDetail } from '../services/productService';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const { addItem } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    getProductDetail(slug).then(({ data }) => setProduct(data));
  }, [slug]);

  const handleAddToCart = async () => {
    if (!user) {
      setMessage('Please login to add items to your cart.');
      return;
    }
    try {
      await addItem(product.id, quantity);
      setMessage('Added to cart!');
    } catch (err) {
      setMessage(err.response?.data?.detail || 'Could not add to cart.');
    }
  };

  if (!product) return <p>Loading...</p>;

  return (
    <div className="product-detail-page">
      <div className="product-detail-images">
        {product.images.length > 0 ? (
          product.images.map((img) => <img key={img.id} src={img.image} alt={img.alt_text} />)
        ) : (
          <div className="placeholder">No Image</div>
        )}
      </div>
      <div className="product-detail-info">
        <h1>{product.name}</h1>
        <p className="category">{product.category?.name}</p>
        <p className="price">${product.price}</p>
        <p>{product.description}</p>
        <p>SKU: {product.sku}</p>
        <p>{product.is_in_stock ? `${product.stock} in stock` : 'Out of stock'}</p>
        {product.is_in_stock && (
          <div className="add-to-cart-row">
            <input
              type="number"
              min="1"
              max={product.stock}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            />
            <button onClick={handleAddToCart}>Add to Cart</button>
          </div>
        )}
        {message && <p className="info-text">{message}</p>}
      </div>
    </div>
  );
}

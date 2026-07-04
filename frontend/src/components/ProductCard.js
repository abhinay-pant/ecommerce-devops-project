import React from 'react';
import { Link } from 'react-router-dom';

export default function ProductCard({ product }) {
  const image = product.primary_image?.image;
  return (
    <Link to={`/products/${product.slug}`} className="product-card">
      <div className="product-card-image">
        {image ? <img src={image} alt={product.name} /> : <div className="placeholder">No Image</div>}
        {product.discount_percent > 0 && (
          <span className="badge-discount">-{product.discount_percent}%</span>
        )}
      </div>
      <div className="product-card-body">
        <h3>{product.name}</h3>
        <p className="category">{product.category_name}</p>
        <div className="price-row">
          <span className="price">${product.price}</span>
          {product.compare_at_price && (
            <span className="compare-price">${product.compare_at_price}</span>
          )}
        </div>
        <span className={`stock ${product.is_in_stock ? 'in-stock' : 'out-stock'}`}>
          {product.is_in_stock ? 'In Stock' : 'Out of Stock'}
        </span>
      </div>
    </Link>
  );
}

import React, { createContext, useState, useContext, useCallback } from 'react';
import * as cartService from '../services/cartService';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], item_count: 0, subtotal: '0.00' });
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data } = await cartService.getCart();
      setCart(data);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const addItem = async (productId, quantity = 1) => {
    const { data } = await cartService.addToCart(productId, quantity);
    setCart(data);
  };

  const updateItem = async (productId, quantity) => {
    const { data } = await cartService.updateCartItem(productId, quantity);
    setCart(data);
  };

  const removeItem = async (productId) => {
    const { data } = await cartService.removeCartItem(productId);
    setCart(data);
  };

  const clear = async () => {
    await cartService.clearCart();
    setCart({ items: [], item_count: 0, subtotal: '0.00' });
  };

  return (
    <CartContext.Provider value={{ cart, loading, refreshCart, addItem, updateItem, removeItem, clear }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);

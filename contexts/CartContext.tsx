"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { CartItem } from "@/types/cart";
import { isDiagnosticPricePending } from "@/lib/pricing/corporatePresentation";
import { toast } from "react-toastify";

import { safeConsole } from "@/lib/console";
interface CartContextType {
  cartItems: CartItem[];
  cartLoaded: boolean;
  addToCart: (item: CartItem) => void;
  removeFromCart: (itemId: string) => void;
  updateCartItem: (itemId: string, updates: Partial<CartItem>) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
  isInCart: (itemId: string) => boolean;
  isBouncing: boolean;
  triggerBounce: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isBouncing, setIsBouncing] = useState(false);
  const [cartLoaded, setCartLoaded] = useState(false);

  // Load cart from localStorage on mount
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("cart");
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          const available = parsed.filter((item: CartItem) => !isDiagnosticPricePending(item));
          if (available.length !== parsed.length) {
            toast.info("The AI Decision Gap Diagnostic was removed from your basket while its pricing is being updated.", { toastId: "diagnostic-price-pending" });
          }
          setCartItems(available);
        }
      }
    } catch (error) {
      safeConsole.error("Error loading cart from localStorage:", error);
    } finally {
      setCartLoaded(true);
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    if (!cartLoaded) return;
    try {
      // Do not create an empty persistent cart for a visitor who has not added anything.
      if (cartItems.length) localStorage.setItem("cart", JSON.stringify(cartItems));
      else localStorage.removeItem("cart");
    } catch (error) {
      safeConsole.error("Error saving cart to localStorage:", error);
    }
  }, [cartItems, cartLoaded]);

  const addToCart = (item: CartItem) => {
    if (isDiagnosticPricePending(item)) {
      toast.info("Please contact us for updated AI Decision Gap Diagnostic pricing.", { toastId: "diagnostic-price-pending" });
      return;
    }
    setCartItems((prev) => {
      // Check if item already exists in cart
      const existingItem = prev.find((cartItem) => cartItem.id === item.id);
      if (existingItem) {
        return prev; // Don't add duplicate
      }
      return [...prev, item];
    });

    // Trigger bounce animation
    triggerBounce();
  };

  const removeFromCart = (itemId: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const updateCartItem = (itemId: string, updates: Partial<CartItem>) => {
    setCartItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, ...updates } : item))
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const cartCount = cartItems.length;

  const cartTotal = cartItems.reduce(
    (total, item) => total + (item.price || 0),
    0
  );

  const isInCart = (itemId: string) => {
    return cartItems.some((item) => item.id === itemId);
  };

  const triggerBounce = () => {
    setIsBouncing(true);
    setTimeout(() => setIsBouncing(false), 600);
  };

  const value = {
    cartItems,
    cartLoaded,
    addToCart,
    removeFromCart,
    updateCartItem,
    clearCart,
    cartCount,
    cartTotal,
    isInCart,
    isBouncing,
    triggerBounce,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}

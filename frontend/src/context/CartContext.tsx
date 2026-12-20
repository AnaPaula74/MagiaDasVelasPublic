import {
  useCallback,
  useEffect,
  useRef,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  addToCart as addToCartRequest,
  clearCart as clearCartRequest,
  getCart as getCartRequest,
  removeCartItem as removeCartItemRequest,
  updateCartItem as updateCartItemRequest,
} from "../services/cartService";

import { useAuth } from "../hooks/useAuth";
import { CartContext } from "./cartContextValue";

import type { Cart } from "../types/cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>({
    items: [],
    total: 0,
  });

  const [loading, setLoading] = useState(false);

  const itemsCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  const { user } = useAuth();
  const [failed, setFailed] = useState(false);
  const serial = useRef(0);
  const resetCart = useCallback(() => {
    serial.current++;
    setCart({ items: [], total: 0 });
    setFailed(false);
    setLoading(false);
  }, []);
  const loadCart = useCallback(async () => {
    const id = ++serial.current;
    try {
      setLoading(true);
      const data = await getCartRequest();
      if (id === serial.current) {
        setCart(data);
        setFailed(false);
      }
    } catch {
      if (id === serial.current) setFailed(true);
    } finally {
      if (id === serial.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    resetCart();
    if (user?.role === "user") void loadCart();
    return resetCart;
  }, [user?.id, user?.role, loadCart, resetCart]);

  const addProduct = useCallback(
    async (productId: number, quantity = 1) => {
      await addToCartRequest(productId, quantity);
      sessionStorage.removeItem("checkout-attempt");
      await loadCart();
    },
    [loadCart],
  );

  const updateQuantity = useCallback(
    async (cartItemId: number, quantity: number) => {
      await updateCartItemRequest(cartItemId, quantity);
      sessionStorage.removeItem("checkout-attempt");
      await loadCart();
    },
    [loadCart],
  );

  const removeProduct = useCallback(
    async (cartItemId: number) => {
      await removeCartItemRequest(cartItemId);
      sessionStorage.removeItem("checkout-attempt");
      await loadCart();
    },
    [loadCart],
  );

  const clear = useCallback(async () => {
    await clearCartRequest();
    sessionStorage.removeItem("checkout-attempt");
    resetCart();
  }, [resetCart]);

  const value = useMemo(
    () => ({
      items: cart.items,
      total: cart.total,
      itemsCount,
      loading,
      failed,
      resetCart,
      loadCart,
      addProduct,
      updateQuantity,
      removeProduct,
      clear,
    }),
    [
      addProduct,
      cart.items,
      cart.total,
      clear,
      itemsCount,
      loadCart,
      loading,
      failed,
      resetCart,
      removeProduct,
      updateQuantity,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

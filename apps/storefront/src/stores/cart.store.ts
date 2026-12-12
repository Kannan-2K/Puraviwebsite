import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface GuestCartItem {
  variantId: string;
  quantity: number;
}

interface CartState {
  items: GuestCartItem[];
  couponCode: string;
  isDrawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (variantId: string, quantity?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  setCouponCode: (code: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      couponCode: '',
      isDrawerOpen: false,
      setDrawerOpen: (isDrawerOpen) => set({ isDrawerOpen }),
      addItem: (variantId, quantity = 1) =>
        set((state) => {
          const existing = state.items.find((i) => i.variantId === variantId);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.variantId === variantId
                  ? { ...i, quantity: Math.min(20, i.quantity + quantity) }
                  : i,
              ),
              isDrawerOpen: true,
            };
          }
          return {
            items: [...state.items, { variantId, quantity: Math.min(20, quantity) }],
            isDrawerOpen: true,
          };
        }),
      updateQuantity: (variantId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.variantId !== variantId)
              : state.items.map((i) =>
                  i.variantId === variantId ? { ...i, quantity: Math.min(20, quantity) } : i,
                ),
        })),
      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),
      setCouponCode: (couponCode) => set({ couponCode }),
      clearCart: () => set({ items: [], couponCode: '' }),
    }),
    {
      name: 'puravi_cart',
      partialize: (state) => ({ items: state.items, couponCode: state.couponCode }),
    },
  ),
);

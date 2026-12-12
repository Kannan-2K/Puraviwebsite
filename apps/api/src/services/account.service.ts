import { prisma } from '../config/prisma.js';
import { accountRepository } from '../repositories/account.repository.js';
import { authRepository } from '../repositories/auth.repository.js';
import { hashPassword, verifyPassword } from '../utils/crypto.js';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../utils/errors.js';
import { buildPaginationMeta } from '../utils/pagination.js';

export const accountService = {
  async getProfile(userId: string) {
    const user = await accountRepository.getCustomerProfile(userId);
    if (!user) throw new NotFoundError('User not found');
    return user;
  },

  updateProfile(userId: string, data: { name?: string; phone?: string | null }) {
    return accountRepository.updateCustomerProfile(userId, data);
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await authRepository.findCustomerById(userId);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedError('Password login is not configured for this account');
    }
    const valid = await verifyPassword(user.passwordHash, currentPassword);
    if (!valid) {
      throw new UnauthorizedError('Current password is incorrect');
    }
    const nextHash = await hashPassword(newPassword);
    await accountRepository.updateCustomerPassword(userId, nextHash);
    return { updated: true };
  },

  listAddresses(userId: string) {
    return accountRepository.listAddresses(userId);
  },

  createAddress(
    userId: string,
    input: {
      fullName: string;
      phone: string;
      line1: string;
      line2?: string | null;
      city: string;
      state: string;
      pinCode: string;
      country: string;
      isDefault: boolean;
    },
  ) {
    return accountRepository.createAddress(userId, input);
  },

  async deleteAddress(userId: string, addressId: string) {
    const address = await accountRepository.findAddressById(addressId);
    if (!address) throw new NotFoundError('Address not found');
    if (address.userId !== userId) {
      throw new ForbiddenError('You do not own this address');
    }
    await accountRepository.deleteAddress(addressId);
    return { deleted: true };
  },

  async listOrders(userId: string, page: number, limit: number) {
    const [items, total] = await accountRepository.listOrdersForCustomer(userId, page, limit);
    return { items, meta: buildPaginationMeta(page, limit, total) };
  },

  async getOrderDetail(userId: string, orderNumber: string) {
    const order = await accountRepository.findOrderByNumber(orderNumber);
    if (!order) throw new NotFoundError('Order not found');
    if (order.userId !== userId) {
      throw new ForbiddenError('You do not have access to this order');
    }
    return order;
  },

  async mergeGuestCart(userId: string, guestItems: Array<{ variantId: string; quantity: number }>) {
    const cart = await accountRepository.getOrCreateCart(userId);
    if (guestItems.length === 0) {
      return prisma.cart.findUnique({ where: { id: cart.id }, include: { items: true } });
    }

    const variants = await prisma.productVariant.findMany({
      where: { id: { in: guestItems.map((i) => i.variantId) }, isActive: true },
    });
    const variantMap = new Map(variants.map((v) => [v.id, v]));

    await prisma.$transaction(async (tx) => {
      for (const item of guestItems) {
        const variant = variantMap.get(item.variantId);
        if (!variant || variant.stock <= 0) continue;

        const existing = await tx.cartItem.findUnique({
          where: { cartId_variantId: { cartId: cart.id, variantId: item.variantId } },
        });
        const mergedQty = Math.min(
          20,
          variant.stock,
          (existing?.quantity ?? 0) + item.quantity,
        );

        await tx.cartItem.upsert({
          where: { cartId_variantId: { cartId: cart.id, variantId: item.variantId } },
          update: { quantity: mergedQty },
          create: { cartId: cart.id, variantId: item.variantId, quantity: mergedQty },
        });
      }
    });

    return prisma.cart.findUnique({ where: { id: cart.id }, include: { items: true } });
  },

  async exportData(userId: string) {
    const data = await accountRepository.exportCustomerData(userId);
    if (!data) throw new NotFoundError('Account not found');
    return data;
  },

  async deleteAccount(userId: string) {
    await accountRepository.anonymizeCustomerAccount(userId);
    return { deleted: true };
  },
};

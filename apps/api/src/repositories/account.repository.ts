import { prisma } from '../config/prisma.js';

export const accountRepository = {
  getCustomerProfile(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        createdAt: true,
      },
    });
  },

  updateCustomerProfile(userId: string, data: { name?: string; phone?: string | null }) {
    return prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, email: true, name: true, phone: true },
    });
  },

  updateCustomerPassword(userId: string, passwordHash: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  },

  listAddresses(userId: string) {
    return prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  },

  findAddressById(id: string) {
    return prisma.address.findUnique({ where: { id } });
  },

  async createAddress(
    userId: string,
    data: {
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
    return prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      }
      return tx.address.create({ data: { ...data, userId } });
    });
  },

  deleteAddress(id: string) {
    return prisma.address.delete({ where: { id } });
  },

  listOrdersForCustomer(userId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    return Promise.all([
      prisma.order.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { items: true },
      }),
      prisma.order.count({ where: { userId } }),
    ]);
  },

  findOrderByNumber(orderNumber: string) {
    return prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true, payments: true },
    });
  },

  async getOrCreateCart(userId: string) {
    const existing = await prisma.cart.findUnique({
      where: { userId },
      include: { items: true },
    });
    if (existing) return existing;
    return prisma.cart.create({
      data: { userId },
      include: { items: true },
    });
  },

  async exportCustomerData(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        createdAt: true,
        addresses: true,
        orders: {
          include: { items: true },
        },
      },
    });
  },

  async anonymizeCustomerAccount(userId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.address.deleteMany({ where: { userId } });
      await tx.cart.deleteMany({ where: { userId } });
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return tx.user.update({
        where: { id: userId },
        data: {
          email: `deleted_${userId}@anonymized.puravi.local`,
          name: 'Deleted User',
          phone: null,
          passwordHash: null,
          deletedAt: new Date(),
        },
      });
    });
  },
};

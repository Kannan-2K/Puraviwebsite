import type { Prisma } from '@prisma/client';
import type { Request } from 'express';
import { prisma } from '../config/prisma.js';

export const auditLogService = {
  record(params: {
    adminUserId: string;
    action: string;
    entityType: string;
    entityId: string;
    beforeJson?: Prisma.InputJsonValue;
    afterJson?: Prisma.InputJsonValue;
    req?: Request;
  }) {
    return prisma.auditLog.create({
      data: {
        adminUserId: params.adminUserId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        beforeJson: params.beforeJson,
        afterJson: params.afterJson,
        ipAddress: params.req?.ip,
        userAgent: params.req?.get('user-agent'),
      },
    });
  },
};

import { prisma } from '../config/prisma';

export async function logAudit(params: {
  userId?: string | null;
  action: string;
  module: string;
  entityId?: string | null;
  details?: string;
  ipAddress?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        module: params.module,
        entityId: params.entityId ?? null,
        details: params.details,
        ipAddress: params.ipAddress,
      },
    });
  } catch {
    // Non-blocking audit logging
  }
}

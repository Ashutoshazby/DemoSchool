import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { verifyToken } from '../utils/jwt';

export interface AuthUser {
  id: string;
  schoolId: string;
  email: string;
  username: string;
  fullName: string;
  role: string;
  roleDisplayName: string;
  permissions: string[];
  sessionId: string;
  studentId?: string | null;
  parentId?: string | null;
  teacherId?: string | null;
  staffId?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = verifyToken(token);
    const session = await prisma.userSession.findUnique({
      where: { tokenId: decoded.sessionId },
    });

    if (!session || !session.isActive || session.expiresAt < new Date()) {
      return res.status(401).json({ error: 'Session expired or revoked. Please log in again.' });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
        studentProfile: { select: { id: true } },
        parentProfile: { select: { id: true } },
        teacherProfile: { select: { id: true } },
        staffProfile: { select: { id: true } },
      },
    });

    if (!user || !user.isActive) {
      return res.status(403).json({ error: 'Account is deactivated or does not exist.' });
    }

    const perms =
      user.role.name === 'SUPER_ADMIN'
        ? ['*']
        : user.role.permissions.map((rp) => rp.permission.code);

    req.user = {
      id: user.id,
      schoolId: user.schoolId,
      email: user.email,
      username: user.username,
      fullName: user.fullName,
      role: user.role.name,
      roleDisplayName: user.role.displayName,
      permissions: perms,
      sessionId: decoded.sessionId,
      studentId: user.studentProfile?.id ?? null,
      parentId: user.parentProfile?.id ?? null,
      teacherId: user.teacherProfile?.id ?? null,
      staffId: user.staffProfile?.id ?? null,
    };

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export function requirePermission(permissionCode: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (req.user.role === 'SUPER_ADMIN' || req.user.permissions.includes('*')) {
      return next();
    }
    if (req.user.permissions.includes(permissionCode)) {
      return next();
    }
    return res.status(403).json({ error: `Permission denied: requires ${permissionCode}` });
  };
}

export function requireRoles(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (req.user.role === 'SUPER_ADMIN' || roles.includes(req.user.role)) {
      return next();
    }
    return res.status(403).json({ error: 'Role access denied' });
  };
}

import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "../utils/prisma.js";
import { ok } from "../utils/response.js";
import { ApiError } from "../middleware/errorHandler.js";

function formatDisplayName(email: string) {
  const localPart = email.split("@")[0] ?? "user";
  return localPart
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const changePasswordSchema = z.object({
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
});

// TODO: Replace with email-based flow before production
const DEFAULT_PASSWORD = '12345678';

export const UsersController = {
  async list(req: Request, res: Response) {
    const role =
      typeof req.query.role === "string" && req.query.role.trim()
        ? req.query.role.trim().toUpperCase()
        : undefined;
    const active =
      typeof req.query.active === "string" && req.query.active.trim()
        ? req.query.active.trim().toLowerCase()
        : undefined;

    const users = await prisma.user.findMany({
      where: {
        deletedAt: null,
        ...(role === "ADMIN" || role === "SUPER_ADMIN" || role === "FACULTY" ? { role } : {}),
        ...(active === "true" ? { isActive: true } : {}),
        ...(active === "false" ? { isActive: false } : {}),
      },
      orderBy: { email: "asc" },
      select: {
        id: true,
        email: true,
        role: true,
        department: true,
        isActive: true,
      },
    });

    return ok(
      res,
      users.map((user) => ({
        id: user.id,
        name: formatDisplayName(user.email),
        email: user.email,
        department: user.department,
        isActive: user.isActive,
        role: user.role,
      })),
    );
  },

  async create(req: Request, res: Response) {
    const createSchema = z.object({
      email: z.string().email(),
      department: z.string().nullable().optional(),
      designation: z.string().nullable().optional(),
      phone: z.string().nullable().optional(),
      role: z.enum(["ADMIN", "FACULTY"]).default("FACULTY"),
    });

    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError({
        status: 422,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Validation failed",
      });
    }

    const data = parsed.data;

    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existingUser) {
      throw new ApiError({ status: 409, code: "CONFLICT", message: "Email already exists" });
    }

    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 12);

    const newUser = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: data.role,
        department: data.department ?? null,
        designation: data.designation ?? null,
      },
    });

    const { passwordHash: _, ...userWithoutPassword } = newUser;
    return ok(res, userWithoutPassword);
  },

  /**
   * PATCH /users/:id/password
   * Admin-only endpoint to reset any user's password.
   * Protected by requireNotSuperAdmin — cannot reset SUPER_ADMIN password.
   */
  async changePassword(req: Request, res: Response) {
    const { id } = req.params;

    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError({
        status: 422,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Validation failed",
      });
    }

    const { newPassword } = parsed.data;

    const user = await prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!user) {
      throw new ApiError({ status: 404, code: "NOT_FOUND", message: "User not found" });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id },
      data: { passwordHash },
    });

    // Revoke all existing refresh tokens so the user must log in again
    await prisma.refreshToken.updateMany({
      where: { userId: id },
      data: { isRevoked: true },
    });

    return ok(res, { ok: true });
  },

  /**
   * PATCH /users/:id
   * Update user details
   */
  async update(req: Request, res: Response) {
    const { id } = req.params;
    const updateSchema = z.object({
      email: z.string().email().optional(),
      department: z.string().nullable().optional(),
      designation: z.string().nullable().optional(),
      phone: z.string().nullable().optional(),
      role: z.enum(["ADMIN", "FACULTY"]).optional(),
      isActive: z.boolean().optional(),
    });

    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError({
        status: 422,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Validation failed",
      });
    }

    const user = await prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
    if (!user) {
      throw new ApiError({ status: 404, code: "NOT_FOUND", message: "User not found" });
    }

    if (parsed.data.email && parsed.data.email !== user.email) {
      const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
      if (existing) {
        throw new ApiError({ status: 409, code: "CONFLICT", message: "Email already exists" });
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        email: parsed.data.email,
        department: parsed.data.department,
        designation: parsed.data.designation,
        role: parsed.data.role,
        isActive: parsed.data.isActive,
      },
    });

    const { passwordHash: _, ...safeUser } = updated;
    return ok(res, safeUser);
  },

  /**
   * DELETE /users/:id
   * Soft delete user
   */
  async delete(req: Request, res: Response) {
    const { id } = req.params;

    const user = await prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
    if (!user) {
      throw new ApiError({ status: 404, code: "NOT_FOUND", message: "User not found" });
    }

    await prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });

    // Revoke tokens
    await prisma.refreshToken.updateMany({
      where: { userId: id },
      data: { isRevoked: true },
    });

    return ok(res, { success: true });
  },
};

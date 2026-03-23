import type { NextFunction, Request, Response } from "express";
import { prisma } from "../utils/prisma.js";
import { fail } from "../utils/response.js";

/**
 * requireStructureUnlocked
 *
 * Blocks PUT / DELETE on exam setup routes when exam_setups.isStructureLocked = true.
 * GET requests always pass through.
 *
 * Reads examSetupId from req.params.setupId (adjust to match actual route param name).
 *
 * Usage: router.put("/:id/setup/:setupId", authenticate, requireOfferingAssignment, requireStructureUnlocked, handler)
 */
export async function requireStructureUnlocked(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  // Only restrict mutating methods
  if (req.method === "GET") {
    return next();
  }

  const setupId = req.params.setupId ?? req.params.id;
  if (!setupId) {
    return fail(res, 400, { code: "BAD_REQUEST", message: "Missing setup id in route params" });
  }

  const setup = await prisma.examSetup.findUnique({
    where: { id: setupId },
    select: { isStructureLocked: true },
  });

  if (!setup) {
    return fail(res, 404, { code: "NOT_FOUND", message: "Exam setup not found" });
  }

  if (setup.isStructureLocked) {
    return fail(res, 403, { code: "STRUCTURE_LOCKED", message: "Exam structure is locked and cannot be modified" });
  }

  return next();
}

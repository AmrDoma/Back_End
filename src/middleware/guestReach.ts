/**
 * The shared guest account (the "Sign in as demo user" button) is anonymous, so it may only
 * message, invite or follow the seeded sample members, never people who signed up for real.
 */
import { Request, Response, NextFunction } from "express";
import User from "../models/users.model.ts";
import tokenUtils from "../utils/token.utils.ts";

const GUEST_USER_ID = process.env.LINKUP_GUEST_USER_ID || "linkup-guest";
const SEED_EMAIL = /@linkup\.demo$/i;
export const GUEST_REACH_MESSAGE = "The demo account can only contact the sample members.";

/** True unless the sender is the guest and the target is a real (non-seeded) member. */
export async function guestMayReach(senderUserId: string | null | undefined, targetUserId: unknown): Promise<boolean> {
  if (senderUserId !== GUEST_USER_ID) return true;
  if (typeof targetUserId !== "string" || !targetUserId) return true; // the handler rejects it anyway
  const target = await User.findOne({ user_id: targetUserId }, { email: 1 }).lean();
  return !target || SEED_EMAIL.test(String(target.email ?? ""));
}

/** Route guard: `param` names the route parameter that holds the target's user_id. */
export const guestReach = (param: string) => async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  let sender: string | undefined;
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : header;
    sender = (tokenUtils.validateToken(token) as { userId?: string } | null)?.userId;
  } catch {
    return next(); // no valid token: the route's own auth answers
  }
  try {
    if (!(await guestMayReach(sender, req.params[param]))) {
      res.status(403).json({ message: GUEST_REACH_MESSAGE });
      return;
    }
  } catch (err) {
    next(err);
    return;
  }
  next();
};

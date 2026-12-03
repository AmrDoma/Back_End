import { CustomError } from "../utils/customError.utils.ts";
import { UserRepository } from "../repositories/user.repository.ts";
import tokenFunctionalities from "../utils/token.utils.ts";
import { JWT_CONFIG } from "../../config/jwt.config.ts";
import { Request, Response, NextFunction } from "express";
import {
  oauth2Client,
  getGoogleUserInfo,
} from "../services/googleAuth.service.ts";
import { generateHashedPassword } from "../utils/helperFunctions.utils.ts";
import { generateUniqueId } from "../utils/helperFunctions.utils.ts";
import User from "../models/users.model.ts";
import { connectNewMember } from "./newMember.service.ts";

export class AuthService {
  private userRepo = new UserRepository();

  // Local login: validates email and password, then generates a JWT token.
  async login(email: string, password: string) {
    const user = await this.userRepo.findByEmail(email);
    if (!user || !(await user.comparePassword(password))) {
      throw new CustomError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }
    const token = tokenFunctionalities.createToken({
      time: "1h",
      userID: user.user_id as string,
    });
    return { token, user };
  }

  // Google login: processes the passportUser from Passport's Google strategy.
  async googleLogin(passportUser: any) {
    if (!passportUser) {
      throw new CustomError(
        "Google authentication failed",
        401,
        "GOOGLE_AUTH_FAILED"
      );
    }

    const googleProfile = passportUser.profile;
    const accessToken = passportUser.tokens?.accessToken;
    if (!accessToken || !googleProfile) {
      throw new CustomError(
        "Incomplete Google user data",
        400,
        "INCOMPLETE_GOOGLE_DATA"
      );
    }

    const googleUserInfo = await getGoogleUserInfo(accessToken);
    if (!googleUserInfo) {
      throw new CustomError(
        "Failed to fetch Google user info",
        500,
        "GOOGLE_INFO_FETCH_FAILED"
      );
    }
    // Matching accounts by email is only safe when Google has verified that email.
    if (!googleUserInfo.email || googleUserInfo.verified_email !== true) {
      throw new CustomError("Your Google account's email is not verified.", 401, "GOOGLE_EMAIL_UNVERIFIED");
    }
    const email = googleUserInfo.email.toLowerCase();
    // Check if a user with the Google email exists in the DB.
    let user = await this.userRepo.findByEmail(email);
    // Seeded accounts and admins sign in with their password only, so a Google account can't
    // take one over by matching its email.
    if (user && (user.is_admin || email.endsWith("@linkup.demo"))) {
      throw new CustomError("This account can't use Google sign-in.", 403, "GOOGLE_NOT_ALLOWED");
    }
    if (user) {
      const token = tokenFunctionalities.createToken({
        time: "1h",
        userID: user.user_id,
      });
      // updateOne, not save(): a full-document save re-validates fields this login doesn't touch.
      await User.updateOne({ _id: user._id }, { $set: { is_verified: true } });
      user.is_verified = true;
      return { token, user };
    } else {
      // If user doesn't exist, create a new record. Some Google accounts have no family name.
      const [fallbackFirst, ...rest] = (googleUserInfo.name || email.split("@")[0]).trim().split(/\s+/);
      const firstName = (googleUserInfo.given_name || fallbackFirst || "LinkUp").slice(0, 50);
      const lastName = (googleUserInfo.family_name || rest.join(" ") || "Member").slice(0, 50);
      let user_id = await generateUniqueId(firstName, lastName);
      user = await this.userRepo.createGoogleUser(
        user_id as unknown as string,
        email,
        firstName,
        lastName,
        generateHashedPassword() // Use a generated or placeholder password.
      );
      const photo = typeof googleUserInfo.picture === "string" && /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//i.test(googleUserInfo.picture)
        ? googleUserInfo.picture
        : undefined;
      await User.updateOne({ _id: user._id }, { $set: { is_verified: true, ...(photo ? { profile_photo: photo } : {}) } });
      user.is_verified = true;
      if (photo) user.profile_photo = photo;
      // A new member's feed shouldn't be empty: connect them to Amr and a few seeded people.
      await connectNewMember(user._id as any).catch((err) => console.error("Auto-connect failed:", err?.message));
      const token = tokenFunctionalities.createToken({
        time: "1h",
        userID: user.user_id,
      });
      return { token, user };
    }
  }

  // Google logout: revokes the Google access token, destroys the session, and clears the cookie.
  async googleLogout(req: Request, res: Response, next: NextFunction) {
    if (req.session && req.session.tokens && req.session.tokens.access_token) {
      await oauth2Client.revokeToken(req.session.tokens.access_token);
    }

    req.session?.destroy((err: Error) => {
      if (err) {
        return next(
          new CustomError(
            "Session destruction error",
            500,
            "SESSION_DESTROY_ERROR"
          )
        );
      }
    });

    res.clearCookie(JWT_CONFIG.COOKIE_NAME);
    res.clearCookie("linkup_user_id");
    return res.status(200).json({ message: "Google logout successful" });
  }

  // Regular logout: simply clears the authentication cookie.
  async logout(req: Request, res: Response) {
    const isProduction = process.env.NODE_ENV === "production";

    // Clear JWT cookie
    res.clearCookie(JWT_CONFIG.COOKIE_NAME, {
      httpOnly: JWT_CONFIG.HTTP_ONLY,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      domain: isProduction ? process.env.DOMAIN : undefined,
    });

    res.clearCookie("linkup_user_type", {
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      domain: isProduction ? process.env.DOMAIN : undefined,
    });

    // Clear user ID cookie
    res.clearCookie("linkup_user_id", {
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      domain: isProduction ? process.env.DOMAIN : undefined,
    });

    return res.status(200).json({ message: "Logout successful" });
  }
}

import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import asyncHandler from "../../middleware/asyncHandler.ts";
import { CustomError } from "../../utils/customError.utils.ts";
import { JWT_CONFIG } from "../../../config/jwt.config.ts";
import { AuthService } from "../../services/authService.service.ts";
import { UserRepository } from "../../repositories/user.repository.ts";

const authService = new AuthService();
const userRepository = new UserRepository();
const isProduction = process.env.NODE_ENV === "production";

/**
 * Local Email or Phone/Password Login
 */
const login = asyncHandler(   
  async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new CustomError(
        "Email and password are required",
        400,
        "MISSING_CREDENTIALS"
      );
    }
    email.toLowerCase();

    const { user, token } = await authService.login(email, password);

    res.cookie(JWT_CONFIG.COOKIE_NAME, token, {
      httpOnly: JWT_CONFIG.HTTP_ONLY,
      maxAge: 3600000, // 1 hour,
      sameSite: "none",
      secure: true,
      domain: isProduction? process.env.DOMAIN: undefined, 
    });
    res.cookie("linkup_user_id", user.user_id, {
      maxAge: 3600000,
      httpOnly: false,
      sameSite: "none",
      secure: true,
      domain: isProduction? process.env.DOMAIN: undefined,
    });

    return res
      .status(200)
      .json({
        message: "Login successful",
        user: {
          id: user.user_id,
          email: user.email,
          isVerified: user.is_verified,
          isAdmin: user.is_admin
        },
      }); // 1 hour expiration
  }
);

/**
 * Google OAuth Callback/Login Endpoint
 *
 * This endpoint is called by Passport after successful Google authentication.
 * Passport populates req.user with an object of the form:
 * { profile: { ... }, tokens: { accessToken, refreshToken } }
 */
const googleCallback = asyncHandler(
  async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    const passportUser = req.user as {
      profile: any;
      tokens: { accessToken: string; refreshToken: string };
    };
    if (!passportUser) {
      throw new CustomError(
        "Google authentication failed",
        401,
        "GOOGLE_AUTH_FAILED"
      );
    }

    // Store the Google access token in the session.
    if (req.session) {
      req.session.tokens = {
        access_token: passportUser.tokens?.accessToken,
        refresh_token: passportUser.tokens?.refreshToken,
        expiry_date: Date.now() + 3600000, // 1 hour expiration
      };
    }

    // Delegate the Google login logic to AuthService,
    // which handles user lookup/creation and token generation.
    const { user, token } = await authService.googleLogin(passportUser);

    // Store the user ID in the session.
    if (req.session) {
      req.session.userId = user.user_id as unknown as string; // Cast to string
    }

    // Set the JWT as an HTTP-only cookie.
    res.cookie(JWT_CONFIG.COOKIE_NAME, token, {
      httpOnly: JWT_CONFIG.HTTP_ONLY,
      maxAge: 3600000, // 1 hour,
      sameSite: "none",
      secure: true,
      domain:isProduction? process.env.DOMAIN: undefined,
    });

    const userCheck = await userRepository.findByEmail(user.email);

    if (!userCheck?.bio?.location) {
      // A browser is navigating here, so send it back to the login page instead of JSON.
      return res.redirect(`${process.env.FRONTEND_REDIRECT_URL}/login?google=failed`);
    }

    if (
      userCheck.bio.location.country_region &&
      userCheck.bio.location.country_region.length !== 0
    ) {
      res.cookie("linkup_user_id", userCheck.user_id, {
        maxAge: 3600000,
        httpOnly: false,
        sameSite: "none",
        secure: true,
        domain: isProduction? process.env.DOMAIN: undefined,
      });
      res.cookie("linkup_user_type", userCheck.is_admin?  "admin": "user", {
        maxAge: 3600000,
        httpOnly: false,
        sameSite: "none",
        secure: true,
        domain: isProduction? process.env.DOMAIN: undefined,
      }); 
      return res
        .status(200)
        .redirect(`${process.env.FRONTEND_REDIRECT_URL}/feed`);
    } else {
      // Only what the sign-up pages display. The password hash used to ride along here in a
      // script-readable cookie; the finishing step is now an authenticated profile update.
      res.cookie(
        "linkup_user_data",
        JSON.stringify({
          user_id: user.user_id,
          firstName: user.bio.first_name,
          lastName: user.bio.last_name,
          email: user.email.toLowerCase(),
          isVerified: user.is_verified,
          google: true,
      }),
        {
          httpOnly: false,
          maxAge: 3600000,
          sameSite: "lax",
          secure: isProduction,
          domain: isProduction? process.env.DOMAIN: undefined,
        }
      );
      // The sign-up pages call authenticated endpoints before the next full login.
      res.cookie("linkup_user_id", user.user_id, {
        maxAge: 3600000,
        httpOnly: false,
        sameSite: "none",
        secure: true,
        domain: isProduction? process.env.DOMAIN: undefined,
      });
      return res.redirect(
        `${process.env.FRONTEND_REDIRECT_URL}/signup/location`
      );
    }
  }
);

/**
 * Google Logout Endpoint
 *
 * Revokes the Google access token (if present) and clears the session and cookie.
 */
const googleLogout = asyncHandler(
  async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    await authService.googleLogout(req, res, next);
  }
);

/**
 * Regular Logout Endpoint (for local authentication)
 */
const logout = asyncHandler(
  async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    await authService.logout(req, res);
  }
);

/**
 * Finishes a Google sign-up: the signed-in user sets their location and, optionally, a job or
 * school. Only allowed while the account has no location yet, so it can't be used as a
 * general profile editor, and it never touches email or password.
 */
const completeGoogleSignup = asyncHandler(
  async (req: Request, res: Response): Promise<Response | void> => {
    const user = req.user as any;
    if (!user?.user_id) throw new CustomError("Unauthorized", 401, "UNAUTHORIZED");
    if (user.bio?.location?.country_region) {
      throw new CustomError("This account has already finished sign-up.", 409, "SIGNUP_ALREADY_DONE");
    }
    const { country, city, isStudent, jobTitle, school, schoolStartYear, schoolEndYear, is16OrAbove, birthDate, employeeType, recentCompany } = req.body ?? {};
    const shortText = (v: unknown) => typeof v === "string" && v.trim().length > 0 && v.trim().length <= 100;
    if (!shortText(country) || !shortText(city)) throw new CustomError("Country and city are required.", 400, "MISSING_LOCATION");
    if (jobTitle !== undefined && jobTitle !== "" && !shortText(jobTitle)) throw new CustomError("Job title is too long.", 400, "INVALID_JOB_TITLE");
    const optionalId = (v: unknown) => {
      const id = typeof v === "object" && v !== null ? (v as any)._id : v;
      if (id === undefined || id === null || id === "") return undefined;
      if (!mongoose.isValidObjectId(id)) throw new CustomError("Invalid organization.", 400, "INVALID_ORGANIZATION");
      return id as string;
    };
    const year = (v: unknown) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 1950 && n <= 2100 ? n : undefined;
    };
    if (is16OrAbove === false) throw new CustomError("You must be at least 16 years old to use LinkUp.", 400, "UNDER_16");
    if (isStudent !== undefined && typeof isStudent !== "boolean") throw new CustomError("isStudent must be true or false.", 400, "INVALID_STUDENT");
    let birth: Date | undefined;
    if (birthDate !== undefined && birthDate !== null && birthDate !== "") {
      birth = new Date(birthDate);
      const age = (Date.now() - birth.getTime()) / (365.25 * 24 * 3600 * 1000);
      if (Number.isNaN(age) || age > 120) throw new CustomError("Invalid birth date.", 400, "INVALID_BIRTH_DATE");
      if (age < 16) throw new CustomError("You must be at least 16 years old to use LinkUp.", 400, "UNDER_16");
    }
    const schoolId = optionalId(school);
    const companyId = optionalId(recentCompany);
    for (const id of [schoolId, companyId]) {
      if (id && !(await mongoose.connection.collection("organizations").findOne({ _id: new mongoose.Types.ObjectId(id) }, { projection: { _id: 1 } }))) {
        throw new CustomError("Organization not found.", 400, "INVALID_ORGANIZATION");
      }
    }

    const updated = await userRepository.update(
      user.user_id,
      user.bio?.first_name,
      user.bio?.last_name,
      user.email,
      user.password, // unchanged; the repository writes it back as-is
      country.trim(),
      city.trim(),
      isStudent === true,
      shortText(jobTitle) ? jobTitle.trim() : undefined,
      schoolId as any,
      year(schoolStartYear),
      year(schoolEndYear),
      true,
      birth,
      typeof employeeType === "string" && employeeType.length <= 40 ? employeeType : undefined,
      companyId as any
    );
    if (!updated) throw new CustomError("Failed to update user", 500);

    res.cookie("linkup_user_id", updated.user_id, {
      maxAge: 3600000, httpOnly: false, sameSite: "none", secure: true, domain: isProduction ? process.env.DOMAIN : undefined,
    });
    res.cookie("linkup_user_type", updated.is_admin ? "admin" : "user", {
      maxAge: 3600000, httpOnly: false, sameSite: "none", secure: true, domain: isProduction ? process.env.DOMAIN : undefined,
    });
    return res.status(200).json({
      message: "Sign-up complete",
      user: { id: updated.user_id, email: updated.email, isVerified: true },
    });
  }
);

export { login, googleCallback, googleLogout, logout, completeGoogleSignup };

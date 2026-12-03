import express, { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { login, googleCallback, googleLogout, logout, completeGoogleSignup } from '../../controllers/authentication/auth.controller.ts';
import { googleEnabled } from '../../middleware/passportStrategy.ts';
import { authorizeUpload } from '../../middleware/authMiddleware.ts';

const router = express.Router();

// Local authentication routes
router.post('/login', login);
router.get('/logout', logout);

const requireGoogle = (req: Request, res: Response, next: NextFunction) => {
  if (!googleEnabled) {
    res.status(503).json({ message: "Google sign-in is not configured on this server." });
    return;
  }
  next();
};

// Google OAuth routes
// This route triggers Passport's Google strategy
router.get('/google', requireGoogle, passport.authenticate('google', { scope: ['profile', 'email'], prompt: 'select_account' } as any));

// Google OAuth callback route - Passport handles authentication and then calls our controller.
// Any failure (denied consent, bad state, Google error) lands back on the login page.
router.get(
  '/google/callback',
  requireGoogle,
  passport.authenticate('google', { failureRedirect: `${process.env.FRONTEND_REDIRECT_URL}/login?google=failed` }),
  googleCallback,
  // A browser lands on this URL, so errors go back to the login page instead of showing JSON.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  (err: Error, req: Request, res: Response, _next: NextFunction) => {
    console.error("Google sign-in failed:", err.message);
    res.redirect(`${process.env.FRONTEND_REDIRECT_URL}/login?google=failed`);
  }
);

// Google logout route - revokes token, destroys session, clears cookie
router.get('/google/logout', googleLogout);

export default router;

/**
 * Finishing a Google sign-up (location, job or school) is a profile update for the signed-in
 * user. It lives under /api/v1/user so the demo content filter checks what people type.
 */
export const googleSignupRouter = express.Router();
googleSignupRouter.post('/google-signup/complete', authorizeUpload, completeGoogleSignup);

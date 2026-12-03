import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import {googleConfig} from "../../config/googleAuth.ts";
import dotenv from "dotenv";
dotenv.config();

/** True when the Google OAuth client is configured; /auth/google answers 503 otherwise. */
export const googleEnabled = Boolean(googleConfig.clientID && googleConfig.clientSecret && googleConfig.callbackURL);

export const googleAuth = (app: any) => {
  if (!googleEnabled) {
    console.warn("Google sign-in is off: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET or GOOGLE_CALLBACK_URL is not set.");
    return;
  }
  passport.use(
    new GoogleStrategy(
      {
        clientID: googleConfig.clientID,
        clientSecret: googleConfig.clientSecret,
        callbackURL: googleConfig.callbackURL,
        // A random state stored in the session and checked on the callback blocks login CSRF.
        state: true,
      },
      (
        accessToken: any,
        refreshToken: any,
        profile: any,
        done: (arg0: null, arg1: any) => void
      ) => {
        // Never log tokens or the profile: the journal is not a secret store.
        const user = { profile, tokens: { accessToken, refreshToken } };
        return done(null, user);
      }
    )
  );

  // The callback reads req.user in the same request, so the session needs no profile or tokens.
  passport.serializeUser((user: any, done: (arg0: null, arg1: any) => void) => {
    done(null, { googleId: user?.profile?.id });
  });

  passport.deserializeUser(
    (user: any, done: (arg0: null, arg1: any) => void) => {
      done(null, user);
    }
  );
};

export default passport;

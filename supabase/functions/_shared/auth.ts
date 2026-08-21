// Shared Firebase ID token verification for edge functions.
// Firebase tokens are signed with Google's rotating public keys. Verify the
// signature locally instead of using the generic OAuth tokeninfo endpoint.
import { createRemoteJWKSet, jwtVerify } from 'https://deno.land/x/jose@v4.15.5/index.ts';

const FIREBASE_PROJECT_ID = 'altera-cloud-notes';
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export async function verifyFirebaseToken(
  token: string
): Promise<{ uid: string; email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      algorithms: ['RS256'],
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });

    const email = typeof payload.email === 'string' ? payload.email : null;
    if (!email || payload.email_verified !== true || !payload.sub) return null;

    return {
      uid: payload.sub,
      email: email.toLowerCase().trim(),
    };
  } catch {
    return null;
  }
}

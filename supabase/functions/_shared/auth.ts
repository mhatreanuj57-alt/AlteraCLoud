// Shared token verification for edge functions.
// Supports both Firebase (Google Sign-In) and Supabase (Email/Password) JWT tokens.
// Firebase tokens are signed with Google's rotating public keys.
// Supabase tokens are signed with the project's JWT secret.
// @ts-ignore
import { createRemoteJWKSet, jwtVerify } from 'https://deno.land/x/jose@v4.15.5/index.ts';
// @ts-ignore
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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
  } catch (err) {
    console.error('Firebase token verification error:', err);
    return null;
  }
}

export async function verifySupabaseToken(
  token: string
): Promise<{ uid: string; email: string } | null> {
  try {
    const supabase = createClient(
      // @ts-ignore
      Deno.env.get('SUPABASE_URL') || '',
      // @ts-ignore
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    );

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user || !user.email) return null;

    return {
      uid: user.id,
      email: user.email.toLowerCase().trim(),
    };
  } catch {
    return null;
  }
}

// Unified token verifier — tries Firebase first, then Supabase.
// All edge functions should use this for dual-auth support.
export async function verifyToken(
  token: string
): Promise<{ uid: string; email: string } | null> {
  // Try Firebase (Google Sign-In) first
  const firebaseUser = await verifyFirebaseToken(token);
  if (firebaseUser) return firebaseUser;

  // Fall back to Supabase (Email/Password)
  const supabaseUser = await verifySupabaseToken(token);
  if (supabaseUser) return supabaseUser;

  return null;
}

// Shared token verification for edge functions.
// Supports both Firebase (Google Sign-In) and Supabase (Email/Password) JWT tokens.
// Firebase tokens are signed with Google's rotating public keys.
// Supabase tokens are signed with the project's JWT secret.
// @ts-ignore
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const FIREBASE_PROJECT_ID = 'altera-cloud-notes';
const FIREBASE_PROJECT_NUMBER = '521682610454';

export async function verifyFirebaseToken(
  token: string
): Promise<{ uid: string; email: string } | null> {
  try {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`
    );
    if (!res.ok) return null;
    const claims = await res.json();
    if (claims.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (String(claims.aud) !== FIREBASE_PROJECT_NUMBER) return null;
    if (!claims.email || !claims.email_verified) return null;
    return {
      uid: String(claims.sub),
      email: String(claims.email).toLowerCase().trim(),
    };
  } catch {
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

// Shared Firebase ID token verification for edge functions.
// Google's tokeninfo endpoint validates the JWT signature and expiry,
// then we pin iss/aud so forged/unrelated tokens are rejected.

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
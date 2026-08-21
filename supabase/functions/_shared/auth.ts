// Shared Firebase ID token verification for edge functions.
// Google's tokeninfo endpoint validates the JWT signature and expiry,
// then we pin iss/aud so forged/unrelated tokens are rejected.

const FIREBASE_PROJECT_ID = 'altera-cloud-notes';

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
    // Firebase ID tokens are issued with the Firebase project ID as `aud`.
    // The project number belongs to the Google OAuth client, and comparing
    // against it rejects every legitimate Firebase session.
    if (String(claims.aud) !== FIREBASE_PROJECT_ID) return null;
    if (!claims.email || !claims.email_verified) return null;
    return {
      uid: String(claims.sub),
      email: String(claims.email).toLowerCase().trim(),
    };
  } catch {
    return null;
  }
}

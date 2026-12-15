export async function getGoogleIdToken(): Promise<string> {
  throw new Error("Google sign-in is available in the CatchMusic mobile app.");
}

export async function googleSignOut(): Promise<void> {}
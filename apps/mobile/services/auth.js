import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";

import { api } from "./api";

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();

const configureGoogle = () => {
  if (!webClientId) {
    throw new Error(
      "Google Sign-In is niet geconfigureerd. EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ontbreekt."
    );
  }

  GoogleSignin.configure({
    webClientId,
    scopes: ["email", "profile"],
    offlineAccess: false,
  });
};

export const isSignInCancelled = (error) =>
  isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED;

export const signInWithGoogle = async () => {
  configureGoogle();

  await GoogleSignin.hasPlayServices({
    showPlayServicesUpdateDialog: true,
  });

  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) {
    return null;
  }

  const idToken = response.data.idToken;
  if (!idToken) {
    throw new Error("Google gaf geen ID-token terug. Probeer opnieuw.");
  }

  let data;
  try {
    ({ data } = await api.post("/auth/google", { id_token: idToken }));
  } catch (error) {
    if (error.response?.status === 403) {
      throw new Error("Dit Google-account heeft geen toegang.");
    }
    throw new Error(
      error.response?.data?.detail || "Kon niet inloggen. Probeer opnieuw."
    );
  }

  return {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
    email: data.email,
  };
};

export const signOutGoogle = async () => {
  try {
    await GoogleSignin.signOut();
  } catch {}
};

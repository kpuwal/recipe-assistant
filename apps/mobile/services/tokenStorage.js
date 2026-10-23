import * as SecureStore from "expo-secure-store";

const SESSION_KEY = "recipe_assistant_session";

export const loadSession = async () => {
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  if (!raw) return null;

  try {
    const session = JSON.parse(raw);
    if (!session?.accessToken) return null;
    if (session.expiresAt && session.expiresAt <= Date.now() + 60_000) {
      await SecureStore.deleteItemAsync(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    return null;
  }
};

export const saveSession = async (session) => {
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
};

export const clearSession = async () => {
  await SecureStore.deleteItemAsync(SESSION_KEY);
};

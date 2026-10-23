import React from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import chinchillaLogo from "../assets/cookbook-logo2.png";
import { useAuth } from "../hooks/useAuth";
import { isSignInCancelled } from "../services/auth";

const LoginScreen = () => {
  const { signIn, signingIn } = useAuth();

  const handleSignIn = async () => {
    try {
      await signIn();
    } catch (error) {
      if (isSignInCancelled(error)) return;
      Alert.alert(
        "Inloggen mislukt",
        error?.message || "Probeer het opnieuw."
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Image
          source={chinchillaLogo}
          style={styles.logo}
          resizeMode="contain"
        />

        <Text style={styles.title}>Chill Chinchilla</Text>
        <Text style={styles.subtitle}>Cookbook</Text>

        <Text style={styles.description}>
          Log in met je Google-account om je recepten te openen.
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
            signingIn && styles.buttonDisabled,
          ]}
          onPress={handleSignIn}
          disabled={signingIn}
          accessibilityRole="button"
          accessibilityLabel="Inloggen met Google"
        >
          {signingIn ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>Inloggen met Google</Text>
          )}
        </Pressable>

        <Text style={styles.note}>
          Alleen toegestane Google-accounts kunnen inloggen.
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fafafa",
  },
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  logo: {
    width: 220,
    height: 255,
    marginBottom: 18,
  },
  title: {
    fontFamily: "PlayfairBold",
    fontSize: 34,
    color: "#1a1a1a",
    lineHeight: 38,
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: "PlayfairRegular",
    fontSize: 24,
    color: "#e74c3c",
    lineHeight: 28,
    includeFontPadding: false,
    marginTop: 2,
  },
  description: {
    fontFamily: "PlayfairRegular",
    fontSize: 16,
    color: "#666",
    lineHeight: 22,
    textAlign: "center",
    marginTop: 28,
    marginBottom: 24,
  },
  button: {
    backgroundColor: "#e74c3c",
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 28,
    minWidth: 220,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  note: {
    color: "#999",
    fontSize: 13,
    textAlign: "center",
    marginTop: 18,
  },
});

export default LoginScreen;

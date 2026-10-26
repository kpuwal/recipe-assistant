import React from 'react';
import { View, Text, Image, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import chinchillaLogo from '../assets/cookbook-logo2.png';

const Header = ({ onLogout }) => {
  return (
    <View style={styles.header}>
      <View style={styles.logoContainer}>
        <Image
          source={chinchillaLogo}
          style={styles.logoImage}
          resizeMode="contain"
        />
        <View style={styles.logoTextContainer} pointerEvents="none">
          <Text
            style={styles.logoText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            Chill Chinchilla
          </Text>
          <Text style={styles.cookbookText}>Cookbook</Text>
          <Text
            style={styles.subtitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            Zoek op ingrediënten, categorie of kooktijd
          </Text>
        </View>
        {onLogout ? (
          <Pressable
            onPress={onLogout}
            hitSlop={10}
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && styles.logoutButtonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Uitloggen"
          >
            <Ionicons name="log-out-outline" size={22} color="#e74c3c" />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 0,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoImage: {
    width: 93,
    height: 138,
    marginRight: 4,
    borderRadius: 10,
  },
  logoTextContainer: {
    flex: 1,
    justifyContent: "center",
  },
  logoutButton: {
    marginLeft: 8,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  logoutButtonPressed: {
    opacity: 0.6,
  },
  logoText: {
    fontFamily: "PlayfairBold",
    fontSize: 30,
    color: "#1a1a1a",
    lineHeight: 31,
    includeFontPadding: false,
  },
  cookbookText: {
    fontFamily: "PlayfairRegular",
    fontSize: 21,
    color: "#e74c3c",
    lineHeight: 22,
    letterSpacing: 0.3,
    marginTop: 0,
    marginBottom: 0,
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: "PlayfairRegular",
    fontSize: 12,
    color: "#999",
    lineHeight: 14,
    includeFontPadding: false,
  },
});

export default Header;

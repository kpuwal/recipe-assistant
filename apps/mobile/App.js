import React, { useState, useCallback, useEffect } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Alert,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import {
  useFonts,
  PlayfairDisplay_400Regular,
  PlayfairDisplay_700Bold,
} from "@expo-google-fonts/playfair-display";

import Header from "./components/Header";
import ActionBar from "./components/ActionBar";
import TagFilters from "./components/TagFilters";
import ChatMessages from "./components/ChatMessages";
import InputArea from "./components/InputArea";
import LoadingOverlay from "./components/LoadingOverlay"
import CheatSheet from "./components/CheatSheet";
import LoginScreen from "./components/LoginScreen";

import RecipeModal from "./modals/RecipeModal";
import EditRecipeModal from "./modals/EditRecipeModal";
import AddRecipeModal from "./modals/AddRecipeModal";
import SyncResultModal from "./modals/SyncResultModal";
import HistoryModal from "./modals/HistoryModal";

import { useChat } from './hooks/useChat';
import { useAuth } from './hooks/useAuth';
import { API_URL, apiService } from './services/api';
import TimerOverlay from './components/timers/TimerOverlay';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [showError, setShowError] = useState(false);
  const { session, loading: authLoading, signOut } = useAuth();

  const [fontsLoaded, fontError] = useFonts({
    PlayfairBold: PlayfairDisplay_700Bold,
    PlayfairRegular: PlayfairDisplay_400Regular,
  });

  useEffect(() => {
    if ((fontsLoaded || fontError) && !authLoading) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError, authLoading]);

  useEffect(() => {
    if (session) {
      apiService.warmup().catch(() => {});
    }
  }, [session]);

  const {
    message,
    setMessage,
    chat,
    activeFilter,
    isLoading: chatLoading,
    chatListRef,
    clearAll,
    applyFilter,
    sendMessage,
    deleteRecipe,
  } = useChat("nl");

  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [historyVisible, setHistoryVisible] = useState(false);

  useEffect(() => {
    if (session) return;
    clearAll();
    setSelectedRecipe(null);
    setModalVisible(false);
    setEditModalVisible(false);
    setAddModalVisible(false);
    setHistoryVisible(false);
    setSyncResult(null);
  }, [session, clearAll]);

  const handleFavoriteChanged = useCallback((updatedRecipe) => {
    setSelectedRecipe(updatedRecipe);
  }, []);

  const handleRecipeUpdated = useCallback((updatedRecipe) => {
    setSelectedRecipe(updatedRecipe);
  }, []);

  const syncRecipes = useCallback(async () => {
    try {
      const response = await apiService.syncRecipes();
      const summary = response.data.summary;
      setSyncResult(summary);
    } catch (error) {
      console.error("Sync error:", error);
      Alert.alert(
        "Sync fout",
        error?.response?.data?.detail || "Kon recepten niet synchroniseren."
      );
    }
  }, []);

  const showRecipe = useCallback(async (recipe) => {
    if (!recipe.id) {
      setSelectedRecipe(recipe);
      setModalVisible(true);
      return;
    }
    try {
      const response = await apiService.getRecipe(recipe.id, "nl");
      setSelectedRecipe(response.data);
      setModalVisible(true);
    } catch (error) {
      console.log(error);
      Alert.alert("Fout", "Kon recept niet laden.");
    }
  }, []);

  const openRecipeFromHistory = useCallback(
    (entry) => {
      setHistoryVisible(false);
      showRecipe({
        id: entry.recipe_id,
        source: entry.source,
        image: entry.image,
        title: entry.title,
      });
    },
    [showRecipe]
  );

  const handleLogout = useCallback(() => {
    Alert.alert(
      "Uitloggen",
      "Wil je uitloggen?",
      [
        { text: "Annuleer", style: "cancel" },
        { text: "Uitloggen", style: "destructive", onPress: signOut },
      ]
    );
  }, [signOut]);

  if (authLoading || (!fontsLoaded && !fontError)) {
    return null;
  }

  if (!session) {
    return <LoginScreen />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>

        <Header onLogout={handleLogout} />

        <ActionBar
          onClear={clearAll}
          onSync={syncRecipes}
          onHistory={() => setHistoryVisible(true)}
        />

        <TagFilters
          activeFilter={activeFilter}
          onFilterPress={applyFilter}
          onAddRecipe={() => setAddModalVisible(true)}
        />

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={{ flex: 1 }}>
            {chat.length === 0 ? (
              <CheatSheet />
            ) : (
              <ChatMessages
                ref={chatListRef}
                chat={chat}
                onShowRecipe={showRecipe}
                onDeleteRecipe={deleteRecipe}
                API_URL={API_URL}
                onSync={syncRecipes}
              />
            )}
            <InputArea
              message={message}
              setMessage={setMessage}
              onSend={sendMessage}
              isLoading={chatLoading}
            />
          </View>
        </KeyboardAvoidingView>

      </View>

      <RecipeModal
        visible={modalVisible && !!selectedRecipe}
        recipe={selectedRecipe}
        language="nl"
        onClose={() => {
          setModalVisible(false);
          setTimeout(() => setSelectedRecipe(null), 300);
        }}
        onFavoriteChanged={handleFavoriteChanged}
        onCookedChanged={handleFavoriteChanged}
        onEditPress={(recipeToEdit) => {
          setModalVisible(false);
          setTimeout(() => {
            setSelectedRecipe(recipeToEdit);
            setEditModalVisible(true);
          }, 350);
        }}
      />

      <EditRecipeModal
        visible={editModalVisible && !!selectedRecipe}
        recipe={selectedRecipe}
        onClose={() => {
          setEditModalVisible(false);
          setTimeout(() => setSelectedRecipe(null), 300);
        }}
        onRecipeUpdated={handleRecipeUpdated}
      />

      <AddRecipeModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onRecipeAdded={() => {
          Alert.alert(
            "Succes",
            "Recept succesvol toegevoegd!"
          );
        }}
      />

      <SyncResultModal
        result={syncResult}
        onClose={() => setSyncResult(null)}
      />

      <HistoryModal
        visible={historyVisible}
        onClose={() => setHistoryVisible(false)}
        onSelectRecipe={openRecipeFromHistory}
      />

      {chatLoading && <LoadingOverlay />}

      <TimerOverlay />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fafafa",
  },

  container: {
    flex: 1,
  },

  chatContainer: {
    flex: 1,
  },

  // inputWrapper: {
  //   position: "absolute",
  //   left: 0,
  //   right: 0,
  //   bottom: 0,
  // },

  splashContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f4f4f4",
  },

  splashImage: {
    width: 320,
    height: 320,
  },
});

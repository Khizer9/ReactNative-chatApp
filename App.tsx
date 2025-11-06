import { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db } from "./src/config/firebaseConfig";
import AuthNavigator from "./src/navigation/AuthNavigator"; // login/register screens
import AppNavigator from "./src/navigation/AppNavigator"; // main app after login
import { ActivityIndicator, View, Platform, Alert } from "react-native";
import { collection, doc, setDoc } from "firebase/firestore";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // 🟢 Handle notification when received (foreground)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true, // 👈 new (required in Expo SDK 51+)
    shouldShowList: true,   // 👈 new (required in Expo SDK 51+)
  }),
});

  // 🟣 Check login state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      // 🟢 Once user logs in, register push token
      if (currentUser) {
        const token = await registerForPushNotificationsAsync();
        if (token) {
          await setDoc(
            doc(collection(db, "users"), currentUser.email!),
            { expoPushToken: token },
            { merge: true }
          );
          console.log("Expo push token saved:", token);
        }
      }
    });

    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? <AppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

// 🔔 Register for push notifications and get Expo token
async function registerForPushNotificationsAsync() {
  try {
    let token;

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== "granted") {
        Alert.alert("Permission required", "Please enable notifications in settings.");
        return;
      }

      const projectId = "1089c3dd-f4b6-4716-bf69-6cfe672154f2"; // 👈 your Expo project ID
      token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
      console.log("📱 Expo Push Token:", token);
    } else {
      Alert.alert("Notifications only work on physical devices");
    }

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
        sound: "default",
      });
    }

    return token;
  } catch (err) {
    console.error("Error getting push token:", err);
    return null;
  }
}

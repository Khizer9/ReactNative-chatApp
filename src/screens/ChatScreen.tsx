import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from "react-native";
import {
  addDoc,
  collection,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { writeBatch, doc } from "firebase/firestore";
import { db, auth } from "../config/firebaseConfig";
import { useRoute } from "@react-navigation/native";

export default function ChatScreen() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const flatListRef = useRef<FlatList<any>>(null);

  const route = useRoute<any>();
  const receiverEmail = route.params?.receiverEmail;

// ✅ Setup chatId dynamically based on logged-in user + route param
useEffect(() => {
  const unsubscribeAuth = auth.onAuthStateChanged((user) => {
    if (user && receiverEmail) {
      // Generate same chatId for both users
      const id = [user.email, receiverEmail].sort().join("__");
      setChatId(id);
    }
  });

  return unsubscribeAuth;
}, [receiverEmail]);

// 🔁 Real-time messages listener
useEffect(() => {
  if (!chatId) return;

  const q = query(
    collection(db, "chats", chatId, "messages"),
    orderBy("createdAt", "asc")
  );

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const allMessages = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    setMessages(allMessages);

    const batch = writeBatch(db);
    snapshot.docs.forEach((d) => {
    const data = d.data();
    if (data.userEmail !== auth.currentUser?.email && !data.seen) {
        batch.update(d.ref, { seen: true });
    }
    });
    batch.commit();

    // auto-scroll to latest message
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 200);
  });

  return unsubscribe;
}, [chatId]);

//   // 📤 Send message
//   const sendMessage = async () => {
//     if (!message.trim() || !chatId) return;
//     const currentUser = auth.currentUser;

//     await addDoc(collection(db, "chats", chatId, "messages"), {
//       text: message.trim(),
//       createdAt: serverTimestamp(),
//       userEmail: currentUser?.email,
//       seen: false,
//     });

//     setMessage("");
//     Keyboard.dismiss();

//     setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 200);
//   };

// 📤 Send message
const sendMessage = async () => {
  if (!message.trim() || !chatId) return;
  const currentUser = auth.currentUser;
  const normalizedReceiverEmail = receiverEmail?.trim().toLowerCase();

  // 1️⃣ Save message in Firestore
  await addDoc(collection(db, "chats", chatId, "messages"), {
    text: message.trim(),
    createdAt: serverTimestamp(),
    userEmail: currentUser?.email,
    seen: false,
  });

  // 2️⃣ Get receiver's push token from Firestore
  if (normalizedReceiverEmail) {
    const receiverRef = doc(db, "users", normalizedReceiverEmail);
    const receiverSnap = await getDoc(receiverRef);

    if (receiverSnap.exists()) {
      const receiverToken = receiverSnap.data().expoPushToken;
      console.log("📩 Sending push to:", receiverToken);

      // 3️⃣ Send push notification via Expo
      if (receiverToken) {
        const res = await fetch("https://exp.host/--/api/v2/push/send", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            to: receiverToken,
            sound: "default",
            title: currentUser?.email || "New Message",
            body: message.trim(),
          }),
        });
        const data = await res.json();
        console.log("Expo push response:", data);
      } else {
        console.log("⚠️ Receiver has no push token saved");
      }
    } else {
      console.log("⚠️ No Firestore doc found for:", normalizedReceiverEmail);
    }
  }

  // 4️⃣ Clear input + scroll to bottom
  setMessage("");
  Keyboard.dismiss();
  setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 200);
};


  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
    >
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View
            style={[
              styles.msgBubble,
              item.userEmail === auth.currentUser?.email
                ? styles.myMsg
                : styles.otherMsg,
            ]}
          >
            <Text style={styles.msgText}>{item.text}</Text>
          </View>
        )}
        contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end", paddingBottom: 10 }}
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd({ animated: true })
        }
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor="#aaa"
          value={message}
          onChangeText={setMessage}
          onSubmitEditing={sendMessage}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
          <Text style={styles.sendText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#d8d2d2ff",
    padding: 10,
  },
  msgBubble: {
    marginVertical: 4,
    padding: 10,
    borderRadius: 10,
    maxWidth: "75%",
  },
  myMsg: {
    backgroundColor: "#007AFF",
    alignSelf: "flex-end",
  },
  otherMsg: {
    backgroundColor: "#333",
    alignSelf: "flex-start",
  },
  msgText: {
    fontSize: 16,
    color: "white",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderColor: "#aaa",
    backgroundColor: "#d8d2d2ff",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#333",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    color: "#000",
    backgroundColor: "#fff",
  },
  sendBtn: {
    backgroundColor: "#007AFF",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginLeft: 8,
  },
  sendText: {
    color: "white",
    fontWeight: "bold",
  },
});

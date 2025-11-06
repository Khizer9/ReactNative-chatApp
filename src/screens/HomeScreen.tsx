import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, FlatList, StyleSheet } from "react-native";
import { collection, onSnapshot, query, where, getDocs, writeBatch } from "firebase/firestore";
import { auth, db } from "../config/firebaseConfig";
import { useNavigation } from "@react-navigation/native";

export default function HomeScreen() {
  const [users, setUsers] = useState<any[]>([]);
  const [unreadCounts, setUnreadCounts] = useState<{ [key: string]: number }>({});
  const navigation = useNavigation<any>();
  const currentUserEmail = auth.currentUser?.email;

  // ✅ Load all users except current
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
      const list = snapshot.docs
        .map((doc) => doc.data())
        .filter((u) => u.email !== currentUserEmail);
      setUsers(list);
    });
    return unsubscribe;
  }, [currentUserEmail]);

  // ✅ Listen to unread counts only after users are loaded
  useEffect(() => {
    if (!currentUserEmail || users.length === 0) return;

    const unsubscribers: (() => void)[] = [];

    users.forEach((u) => {
      const chatId = [currentUserEmail, u.email].sort().join("__");
      const q = query(collection(db, "chats", chatId, "messages"), where("seen", "==", false));

      const unsub = onSnapshot(q, (snapshot) => {
        let count = 0;
        snapshot.forEach((doc) => {
          const data = doc.data();
          // only count unseen messages not sent by current user
          if (data.userEmail !== currentUserEmail) count++;
        });

        setUnreadCounts((prev) => ({
          ...prev,
          [u.email]: count,
        }));
      });

      unsubscribers.push(unsub);
    });

    return () => unsubscribers.forEach((u) => u());
  }, [users, currentUserEmail]);

  // ✅ Mark unseen messages as seen when opening a chat
  const markMessagesSeen = async (receiverEmail: string) => {
    try {
      const chatId = [currentUserEmail, receiverEmail].sort().join("__");
      const q = query(collection(db, "chats", chatId, "messages"), where("seen", "==", false));
      const snapshot = await getDocs(q);
      if (snapshot.empty) return;

      const batch = writeBatch(db);
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.userEmail !== currentUserEmail) batch.update(docSnap.ref, { seen: true });
      });
      await batch.commit();
    } catch (err) {
      console.error("⚠️ Error marking messages seen:", err);
    }
  };

  // ✅ Open chat and mark messages as seen
  const openChat = async (receiverEmail: string) => {
    await markMessagesSeen(receiverEmail);
    navigation.navigate("Chat", { receiverEmail });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Users</Text>

      <TouchableOpacity onPress={() => auth.signOut()} style={{ marginBottom: 20 }}>
        <Text>Logout</Text>
      </TouchableOpacity>

      <FlatList
        data={users}
        keyExtractor={(item) => item.email}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.userRow} onPress={() => openChat(item.email)}>
            <Text style={styles.email}>{item.email}</Text>
            {unreadCounts[item.email] > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCounts[item.email]}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#fff" },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: 20 },
  userRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },
  email: { fontSize: 16 },
  badge: {
    backgroundColor: "red",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: "white", fontWeight: "bold" },
});

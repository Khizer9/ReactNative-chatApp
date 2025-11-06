import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, FlatList, StyleSheet } from "react-native";
import { collection, onSnapshot } from "firebase/firestore";
import { db, auth } from "../config/firebaseConfig";
import { useNavigation } from "@react-navigation/native";

export default function HomeScreen() {
  const [users, setUsers] = useState<any[]>([]);
  const navigation = useNavigation<any>();

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
      const allUsers = snapshot.docs.map((doc) => doc.data());
      const filtered = allUsers.filter((u) => u.email !== auth.currentUser?.email);
      setUsers(filtered);
    });
    return unsubscribe;
  }, []);

  const openChat = (userEmail: string) => {
    navigation.navigate("Chat", { receiverEmail: userEmail });
  };

  return (
    <View style={styles.container}>
      <View style={styles.innerContainer}>
        <Text style={styles.title}>All Users</Text>
        <TouchableOpacity onPress={() => auth.signOut()}>
            <Text> Logout </Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={users}
        keyExtractor={(item) => item.uid}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.userItem} onPress={() => openChat(item.email)}>
            <Text style={styles.userEmail}>{item.email}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 50, backgroundColor: "#d8d2d2ff" },
  innerContainer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  title: { fontSize: 22, fontWeight: "bold" },
  userItem: {
    padding: 15,
    backgroundColor: "#bfc0bfff",
    borderRadius: 10,
    marginBottom: 10,
  },
  userEmail: { color: "white", fontSize: 16 },
});

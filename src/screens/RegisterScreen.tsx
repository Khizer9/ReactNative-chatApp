import React, { useState } from "react";
import { View, TextInput, TouchableOpacity, Text, StyleSheet } from "react-native";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../config/firebaseConfig";

export default function RegisterScreen({ navigation }: any) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleRegister = async () => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // ✅ Save user in Firestore
      await setDoc(doc(db, "users", user.email!), {
        email: user.email,
        createdAt: serverTimestamp(),
      });

      alert("User registered successfully!");
      navigation.navigate("Login");
    } catch (error: any) {
      alert(error.message);
    }
  };

  return (
    <View style={styles.container}>
      <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
      <TouchableOpacity style={styles.btn} onPress={handleRegister}>
        <Text style={styles.btnText}>Register</Text>
      </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate("Login" as never)}>
            <Text style={styles.linkText}>Have an account? Login</Text>
        </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20 },
  input: { borderWidth: 1, borderColor: "#aaa", borderRadius: 5, padding: 10, marginBottom: 10 },
  btn: { backgroundColor: "#007AFF", padding: 12, borderRadius: 5 },
  btnText: { color: "white", textAlign: "center", fontWeight: "bold" },
  linkText: { color: "#007AFF", marginTop: 8, textAlign: "center" },
});

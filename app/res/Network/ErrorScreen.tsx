// ErrorScreen.tsx
import React from "react";
import { View, Text, Button, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AuthStackParamList } from "../navigation/authNavigator";

type NavigationProp = NativeStackNavigationProp<AuthStackParamList>;

const ErrorScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Something Went Wrong</Text>
      <Text style={styles.message}>Please try again later.</Text>
      <Button
        title="Retry"
        color={"#6C4AB6"}
        onPress={() => navigation.goBack()}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 20, fontWeight: "bold", marginBottom: 10, color: "black" },
  message: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 20,
    color: "black",
  },
});

export default ErrorScreen;

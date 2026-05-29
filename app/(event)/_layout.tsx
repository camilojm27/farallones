import { Stack } from "expo-router";

export default function EventLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="[slug]/index" />
      <Stack.Screen name="[slug]/register" />
      <Stack.Screen name="[slug]/transport" />
    </Stack>
  );
}

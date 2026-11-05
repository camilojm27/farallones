import { Stack } from "expo-router";

/**
 * Each tab is its own stack, and community and event screens are shared
 * routes inside all four. Opening an event from Home pushes it onto the Home
 * stack, so the tab bar stays and Back returns to where the user came from.
 * In-app links without a group (`/event/x`) keep the current tab; links that
 * must land in a specific tab name it (`/(events)/events`).
 */
export const unstable_settings = {
  anchor: "index",
  events: { anchor: "events" },
  communities: { anchor: "communities" },
  profile: { anchor: "profile" },
};

export default function TabStackLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

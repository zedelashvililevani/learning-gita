import { Tabs } from "expo-router";
import { SymbolView } from "expo-symbols";

import { useWorkspaceColors } from "@/components/workspace-ui";

export default function AppTabs() {
  const colors = useWorkspaceColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: {
          backgroundColor: "#24182F",
          borderColor: "#453553",
          borderWidth: 1,
          borderRadius: 24,
          marginHorizontal: 12,
          marginBottom: 8,
        },
        tabBarActiveTintColor: "#D5ACFF",
        tabBarInactiveTintColor: "#D0C4DB",
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Glossary",
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: "book", android: "menu_book", web: "menu_book" }}
              tintColor={color}
              size={22}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: "person.crop.circle",
                android: "account_circle",
                web: "account_circle",
              }}
              tintColor={color}
              size={22}
            />
          ),
        }}
      />
    </Tabs>
  );
}

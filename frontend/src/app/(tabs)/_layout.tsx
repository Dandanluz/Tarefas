import { useCores } from "@/components/ui";
import { Tabs } from "expo-router";

export default function TabsLayout() {
  const c = useCores();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.marca,
        tabBarIconStyle: { display: "none" },
        tabBarLabelStyle: { fontSize: 15, fontWeight: "600" },
        tabBarStyle: { backgroundColor: c.cartao },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Tarefas" }} />
      <Tabs.Screen name="agenda" options={{ title: "Agenda" }} />
    </Tabs>
  );
}

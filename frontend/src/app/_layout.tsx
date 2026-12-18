import { useLogado } from "@/services/api";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { useColorScheme } from "react-native";

// Sem sessão salva, só existe a tela de login. Com sessão, só as abas.
export default function RootLayout() {
  const escuro = useColorScheme() === "dark";
  const logado = useLogado();
  if (logado === null) return null;
  return (
    <ThemeProvider value={escuro ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={logado}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!logado}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

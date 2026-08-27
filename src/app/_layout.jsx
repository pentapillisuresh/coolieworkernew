import { useAuth } from "@/utils/auth/useAuth";
import { useSocket } from "@/hooks/useSocket";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      cacheTime: 1000 * 60 * 30,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootLayout() {
  const { initiate, isReady } = useAuth();
  
  // Initialize socket and push notifications when auth is ready
  const { isConnected } = useSocket();
  const { registerForPushNotifications } = usePushNotifications();

  useEffect(() => {
    initiate();
  }, [initiate]);

  useEffect(() => {
    if (isReady) {
      SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false }}>
          {/* Entry */}
          <Stack.Screen name="index" />
          <Stack.Screen name="language" />

          {/* Auth */}
          <Stack.Screen name="auth/login" />
          <Stack.Screen name="auth/otp" />
          <Stack.Screen name="auth/worker-type" />

          {/* Registration */}
          <Stack.Screen name="register/category" />
          <Stack.Screen name="register/subcategory" />
          <Stack.Screen name="register/details" />
          <Stack.Screen name="register/documents" />
          <Stack.Screen name="register/experience" />
          <Stack.Screen name="register/bank" />
          <Stack.Screen name="register/review" />
          <Stack.Screen name="register/pending" />
          <Stack.Screen name="register/approved" />

          {/* Main Tabs */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

          {/* Job Flow */}
          <Stack.Screen name="job/[id]" />
          <Stack.Screen name="job/waiting" />
          <Stack.Screen name="job/confirmed" />
          <Stack.Screen name="job/map" />
          <Stack.Screen name="job/arrived" />
          <Stack.Screen name="job/otp" />
          <Stack.Screen name="job/started" />
          <Stack.Screen name="job/complete" />
          <Stack.Screen name="job/payment" />
          <Stack.Screen name="job/rating" />

          {/* Supervisor */}
          <Stack.Screen name="supervisor/team" />
          <Stack.Screen name="supervisor/projects" />
          <Stack.Screen name="supervisor/assign" />
          <Stack.Screen name="supervisor/attendance" />
          <Stack.Screen name="supervisor/wages" />

          {/* Other */}
          <Stack.Screen name="wallet" />
          <Stack.Screen name="training" />
          <Stack.Screen name="support" />
        </Stack>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
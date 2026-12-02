import { useEffect, useRef, useState } from "react";
import {View,Text,Animated,Dimensions,Image,StatusBar,ImageBackground,TouchableOpacity} from "react-native";
import { useRouter, useRootNavigationState } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import useAppStore from "@/store/useAppStore";

const { width, height } = Dimensions.get("window");
const C = {
  primary: "#0A0A0F",
  accent: "#C9A96E",
  white: "#FFFFFF",
  lightGrey: "#9CA3AF",
};

const MIN_SPLASH_MS = 2000; // keep splash visible at least this long

export default function SplashScreen() {
  const router = useRouter();
  const rootNavigationState = useRootNavigationState(); // guard router readiness

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const [percentage, setPercentage] = useState(0);

  // Navigation guards
  const hasNavigated = useRef(false);
  const mountedAt = useRef(Date.now());
  const [authResolved, setAuthResolved] = useState(false); // set once we know auth
  const [storedLogin, setStoredLogin] = useState(false);

  // ─── 1. Startup animations ───
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 30,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: true,
      })
    ).start();

    return () => {
      // nothing async to clean here; loop is stopped by unmount
    };
  }, [fadeAnim, scaleAnim, rotateAnim]);

  // ─── 2. Fake progress bar (stops at 100) ───
  useEffect(() => {
    const interval = setInterval(() => {
      setPercentage((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 1;
      });
    }, 35);

    return () => clearInterval(interval);
  }, []);

  // ─── 3. Read auth state (AsyncStorage + store) ───
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const raw = await AsyncStorage.getItem("isLogin");
      let isLogin = false;
      try {
        isLogin = JSON.parse(raw ?? "false");
      } catch {
        isLogin = raw === "true";
      }

      if (cancelled) return;
      setStoredLogin(!!isLogin);
      setAuthResolved(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // ─── 4. Navigate once auth resolved, router ready, min splash elapsed ───
  useEffect(() => {
    if (!authResolved) return;
    if (!rootNavigationState?.key) return; // router not mounted yet
    if (hasNavigated.current) return;

    const go = async () => {
      const elapsed = Date.now() - mountedAt.current;
      const wait = Math.max(0, MIN_SPLASH_MS - elapsed);
      if (wait > 0) {
        await new Promise((r) => setTimeout(r, wait));
      }
      if (hasNavigated.current) return;

      hasNavigated.current = true;
console.log("isLogin::",storedLogin);
      if ( storedLogin) {
  router.replace("/(tabs)/home");
      } else {
        router.replace("/auth/login");
      }
    };

    go();
  }, [authResolved, storedLogin, rootNavigationState?.key, router]);

  const handleSkip = () => {
    if (hasNavigated.current) return;
    hasNavigated.current = true;
    router.push("/auth/login");
  };

  // Rotate interpolation
  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={{ flex: 1, backgroundColor: C.primary }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ImageBackground
        source={require("../../assets/images/splashbg.jpg")}
        style={{ flex: 1, width, height }}
        resizeMode="cover"
      >
        <LinearGradient
          colors={[
            "rgba(10, 10, 15, 0.6)",
            "rgba(10, 10, 15, 0.3)",
            "rgba(10, 10, 15, 0.5)",
          ]}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        />

        {/* Decorative glows */}
        <View
          style={{
            position: "absolute",
            width: width * 1.5,
            height: width * 1.5,
            borderRadius: width * 0.75,
            backgroundColor: C.accent,
            opacity: 0.03,
            top: -height * 0.3,
            right: -width * 0.3,
          }}
        />
        <View
          style={{
            position: "absolute",
            width,
            height: width,
            borderRadius: width * 0.5,
            backgroundColor: C.accent,
            opacity: 0.02,
            bottom: -height * 0.2,
            left: -width * 0.2,
          }}
        />

        <Animated.View
          style={{
            flex: 1,
            alignItems: "center",
            paddingHorizontal: 40,
            opacity: fadeAnim,
            paddingTop: 80,
          }}
        >
          {/* Logo */}
          <Animated.View style={{ alignItems: "center", transform: [{ scale: scaleAnim }] }}>
            <Image
              source={require("../../assets/images/coolilogo.png")}
              style={{ width: 120, height: 120 }}
              resizeMode="contain"
            />
          </Animated.View>

          {/* Loader */}
          <View
            style={{
              position: "absolute",
              bottom: 140,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View style={{ width: 70, height: 70, justifyContent: "center", alignItems: "center" }}>
              <Animated.View
                style={{
                  position: "absolute",
                  width: 70,
                  height: 70,
                  borderRadius: 35,
                  borderWidth: 3,
                  borderColor: "rgba(201, 169, 110, 0.1)",
                  borderTopColor: C.accent,
                  borderRightColor: C.accent,
                  borderBottomColor: "rgba(201, 169, 110, 0.05)",
                  transform: [{ rotate: spin }],
                }}
              />
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  borderWidth: 2,
                  borderColor: "rgba(255,255,255,0.05)",
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: "rgba(10, 10, 15, 0.3)",
                }}
              >
                <Text style={{ color: C.accent, fontSize: 18, fontWeight: "800", letterSpacing: 0.5 }}>
                  {percentage}%
                </Text>
              </View>
            </View>

            <Text
              style={{
                color: "rgba(255,255,255,0.3)",
                fontSize: 10,
                fontWeight: "400",
                letterSpacing: 3,
                marginTop: 10,
                textTransform: "uppercase",
              }}
            >
              Loading
            </Text>
          </View>

          {/* Skip */}
          <TouchableOpacity
            onPress={handleSkip}
            style={{
              position: "absolute",
              bottom: 60,
              paddingHorizontal: 28,
              paddingVertical: 10,
              borderRadius: 25,
              borderWidth: 1,
              borderColor: "rgba(201, 169, 110, 0.12)",
              backgroundColor: "rgba(255,255,255,0.02)",
            }}
          >
            <Text
              style={{
                color: "rgba(255,255,255,0.25)",
                fontSize: 12,
                fontWeight: "500",
                letterSpacing: 2,
              }}
            >
              Skip
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </ImageBackground>
    </View>
  );
}
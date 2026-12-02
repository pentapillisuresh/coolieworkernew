import { useEffect, useRef } from "react";
import {
  View,
  Text,
  Animated,
  TouchableOpacity,
  Dimensions,
  ImageBackground,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight, Star, Award, Shield, CheckCircle, Sparkles, TrendingUp, Users, Briefcase } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";

const { width, height } = Dimensions.get("window");
const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  success: "#10B981",
  text2: "#6B7280",
  border: "#E5E7EB",
};

export default function ApprovedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();
  const scale = useRef(new Animated.Value(0.5)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        tension: 40,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(fade, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideUp, {
        toValue: 0,
        duration: 600,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: C.navy }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <ImageBackground
        source={require("../../../assets/images/loginbg2.png")}
        style={{
          flex: 1,
          width: width,
          height: height,
        }}
        resizeMode="cover"
      >
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(13, 27, 42, 0.7)',
        }} />

        <View
          style={{
            flex: 1,
            paddingTop: insets.top + 20,
            paddingHorizontal: 16,
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              backgroundColor: 'rgba(255,255,255,0.95)',
              borderRadius: 24,
              padding: 20,
              shadowColor: "#000",
              shadowOpacity: 0.2,
              shadowRadius: 40,
              shadowOffset: { width: 0, height: 15 },
              elevation: 25,
            }}
          >
            <Animated.View 
              style={{
                alignItems: "center",
                transform: [{ scale }],
                opacity: fade,
              }}
            >
              <View
                style={{
                  width: 100,
                  height: 100,
                  borderRadius: 50,
                  backgroundColor: C.success,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                  shadowColor: C.success,
                  shadowOpacity: 0.3,
                  shadowRadius: 30,
                  shadowOffset: { width: 0, height: 10 },
                  elevation: 15,
                }}
              >
                <CheckCircle size={50} color={C.white} strokeWidth={2} />
              </View>

              <Text
                style={{
                  color: C.navy,
                  fontSize: 28,
                  fontWeight: "900",
                  textAlign: "center",
                }}
              >
                Congratulations!
              </Text>
              <Text
                style={{
                  color: C.orange,
                  fontSize: 18,
                  fontWeight: "700",
                  marginTop: 4,
                  textAlign: "center",
                }}
              >
                You're Approved! 🎉
              </Text>
              <Text
                style={{
                  color: C.text2,
                  fontSize: 14,
                  textAlign: "center",
                  marginTop: 8,
                  lineHeight: 20,
                  paddingHorizontal: 16,
                }}
              >
                Welcome to the Coolie worker family,{" "}
                <Text style={{ color: C.navy, fontWeight: "700" }}>
                  {user?.fullName || "Coolie Worker"}!
                </Text>
              </Text>
            </Animated.View>

            <Animated.View
              style={{
                marginTop: 20,
                opacity: fade,
                transform: [{ translateY: slideUp }],
              }}
            >
              <View style={{ flexDirection: "row", gap: 10, marginBottom: 20 }}>
                {[
                  { icon: Shield, label: "Verified\nWorker", color: "#3B82F6" },
                  { icon: Award, label: "Coolie\nCertified", color: C.orange },
                  { icon: Star, label: "Ready\nto Earn", color: C.success },
                ].map(({ icon: Icon, label, color }) => (
                  <View
                    key={label}
                    style={{
                      flex: 1,
                      backgroundColor: '#F9FAFB',
                      borderRadius: 14,
                      padding: 12,
                      alignItems: "center",
                      borderWidth: 1,
                      borderColor: C.border,
                    }}
                  >
                    <Icon size={24} color={color} />
                    <Text
                      style={{
                        color: C.navy,
                        fontSize: 11,
                        fontWeight: "700",
                        marginTop: 6,
                        textAlign: "center",
                        lineHeight: 14,
                      }}
                    >
                      {label}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={{ marginBottom: 16 }}>
                {[
                  { icon: Briefcase, text: "Receive job requests nearby" },
                  { icon: TrendingUp, text: "Daily earnings settlement" },
                  { icon: Users, text: "Real-time job tracking" },
                  { icon: Sparkles, text: "Build your worker rating" },
                ].map(({ icon: Icon, text }) => (
                  <View
                    key={text}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 8,
                    }}
                  >
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        backgroundColor: C.orange + '15',
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={14} color={C.orange} />
                    </View>
                    <Text style={{ color: C.text2, fontSize: 13, fontWeight: "500" }}>
                      {text}
                    </Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                onPress={() => router.replace("/(tabs)/home")}
                style={{
                  backgroundColor: C.orange,
                  height: 54,
                  borderRadius: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  shadowColor: C.orange,
                  shadowOpacity: 0.3,
                  shadowRadius: 16,
                  shadowOffset: { width: 0, height: 6 },
                  elevation: 10,
                }}
              >
                <Text style={{ color: C.white, fontSize: 17, fontWeight: "800" }}>
                  Go to Dashboard
                </Text>
                <ChevronRight size={20} color={C.white} strokeWidth={2.5} />
              </TouchableOpacity>
            </Animated.View>
          </View>
        </View>
      </ImageBackground>
    </View>
  );
}
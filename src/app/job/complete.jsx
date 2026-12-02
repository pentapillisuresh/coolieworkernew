import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight, CheckCircle, Award, Clock, User, Briefcase, Star } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import jobService from "@/services/jobService";

const { width, height } = Dimensions.get("window");
const C = {
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  dark: "#1A1A2E",
};

export default function CompleteScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeJobId, updateWallet } = useAppStore();
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const checkAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [earned, setEarned] = useState(0);

  useEffect(() => {
    loadJob();
    
    Animated.sequence([
      Animated.spring(checkAnim, {
        toValue: 1,
        tension: 40,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeJobId]);

  const loadJob = async () => {
    setIsLoading(true);
    try {
      if (activeJobId) {
        const data = await jobService.getJobById(activeJobId);
        setJob(data);
        const price = data?.Booking?.totalAmount || 0;
        const earnings = Math.round(price * 0.9);
        setEarned(earnings);
        // Update wallet
        updateWallet(earnings);
      }
    } catch (error) {
      console.error("Load job error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.success} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading...</Text>
      </View>
    );
  }

  const booking = job?.Booking || {};
  const customer = booking.User || {};
  const service = booking.Service || {};

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.success} />
      
      <View
        style={{
          backgroundColor: C.success,
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 30,
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
          alignItems: "center",
        }}
      >
        <Animated.View
          style={{
            alignItems: "center",
            transform: [{ scale: checkAnim }],
          }}
        >
          <View
            style={{
              width: 110,
              height: 110,
              borderRadius: 55,
              backgroundColor: "rgba(255,255,255,0.2)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
              borderWidth: 4,
              borderColor: "rgba(255,255,255,0.4)",
              shadowColor: C.white,
              shadowOpacity: 0.2,
              shadowRadius: 30,
              shadowOffset: { width: 0, height: 10 },
              elevation: 15,
            }}
          >
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                backgroundColor: C.white,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CheckCircle size={48} color={C.success} strokeWidth={2.5} />
            </View>
          </View>
          <Text style={{ color: C.white, fontSize: 32, fontWeight: "900" }}>
            Job Done! 🎉
          </Text>
          <Text
            style={{
              color: "rgba(255,255,255,0.85)",
              fontSize: 15,
              marginTop: 4,
              textAlign: "center",
            }}
          >
            Excellent work, Coolie Worker!
          </Text>
        </Animated.View>
      </View>

      <View
        style={{
          flex: 1,
          paddingHorizontal: 16,
          paddingTop: 16,
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: C.white,
            borderRadius: 24,
            shadowColor: "#000",
            shadowOpacity: 0.06,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 5 },
            elevation: 10,
            padding: 16,
          }}
        >
          <Animated.View
            style={{
              flex: 1,
              opacity: fadeAnim,
            }}
          >
            <View
              style={{
                backgroundColor: C.bg,
                borderRadius: 16,
                padding: 18,
                marginBottom: 16,
              }}
            >
              <View style={{ alignItems: "center", marginBottom: 14 }}>
                <Text
                  style={{
                    color: C.text2,
                    fontSize: 12,
                    fontWeight: "600",
                    letterSpacing: 1.5,
                    textTransform: "uppercase",
                  }}
                >
                  You Earned
                </Text>
                <Text
                  style={{
                    color: C.success,
                    fontSize: 48,
                    fontWeight: "900",
                    marginTop: 2,
                  }}
                >
                  ₹{earned}
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    marginTop: 4,
                  }}
                >
                  <Star size={14} color="#F59E0B" fill="#F59E0B" />
                  <Text style={{ color: C.text2, fontSize: 12 }}>
                    Great job! Payment will be credited to your wallet
                  </Text>
                </View>
              </View>

              <View
                style={{
                  height: 1,
                  backgroundColor: C.border,
                  marginBottom: 12,
                }}
              />

              <View style={{ gap: 8 }}>
                {[
                  { icon: User, label: "Customer", value: customer.name || "Customer" },
                  { icon: Briefcase, label: "Service", value: service.Category?.name || "Service" },
                  { icon: Clock, label: "Duration", value: "~2 hrs" },
                  {
                    icon: Award,
                    label: "Completed",
                    value: new Date().toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                  },
                ].map((row) => (
                  <View
                    key={row.label}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingVertical: 2,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <row.icon size={14} color={C.text2} />
                      <Text style={{ color: C.text2, fontSize: 12 }}>
                        {row.label}
                      </Text>
                    </View>
                    <Text style={{ color: C.dark, fontSize: 13, fontWeight: "700" }}>
                      {row.value}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            <View
              style={{
                backgroundColor: "#FFFBEB",
                borderRadius: 14,
                padding: 14,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: "#FDE68A",
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: "#FDE68A",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Star size={18} color="#92400E" fill="#92400E" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: "#92400E",
                    fontSize: 13,
                    fontWeight: "800",
                  }}
                >
                  Rate your customer experience
                </Text>
                <Text
                  style={{
                    color: "#78350F",
                    fontSize: 11,
                    marginTop: 1,
                  }}
                >
                  Your feedback helps us improve
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => router.replace("/job/payment")}
              style={{
                backgroundColor: C.orange,
                height: 52,
                borderRadius: 14,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                shadowColor: C.orange,
                shadowOpacity: 0.25,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
                elevation: 6,
              }}
            >
              <Text style={{ color: C.white, fontSize: 16, fontWeight: "800" }}>
                View Payment Details
              </Text>
              <ChevronRight size={20} color={C.white} strokeWidth={2.5} />
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}
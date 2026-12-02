import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  ScrollView,
  Dimensions,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ChevronRight,
  Landmark,
  CheckCircle,
  ArrowDownLeft,
  Wallet,
  User,
  Briefcase,
  Calendar,
  Award,
} from "lucide-react-native";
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
  warning: "#F59E0B",
};

export default function PaymentScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeJobId, user, updateWallet } = useAppStore();
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const tickAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [earned, setEarned] = useState(0);

  useEffect(() => {
    loadJob();
    
    Animated.sequence([
      Animated.spring(tickAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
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
        // Update wallet in store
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
  const price = booking.totalAmount || 0;
  const platformFee = Math.round(price * 0.1);
  const walletBalance = user?.wallet || 0;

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
            transform: [{ scale: tickAnim }],
          }}
        >
          <View
            style={{
              width: 90,
              height: 90,
              borderRadius: 30,
              backgroundColor: "rgba(255,255,255,0.2)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 14,
              borderWidth: 3,
              borderColor: "rgba(255,255,255,0.3)",
            }}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 22,
                backgroundColor: C.white,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Wallet size={34} color={C.success} />
            </View>
          </View>
          <Text style={{ color: C.white, fontSize: 26, fontWeight: "900" }}>
            Payment Received! 💰
          </Text>
          <Text
            style={{
              color: "rgba(255,255,255,0.85)",
              fontSize: 14,
              marginTop: 4,
              textAlign: "center",
            }}
          >
            Your earnings are in your Coolie Wallet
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
            height: "75%",
            backgroundColor: C.white,
            borderRadius: 24,
            shadowColor: "#000",
            shadowOpacity: 0.06,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 5 },
            elevation: 10,
            padding: 16,
            overflow: 'hidden',
          }}
        >
          <Animated.View
            style={{
              flex: 1,
              opacity: fadeAnim,
            }}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 10 }}
            >
              <View
                style={{
                  backgroundColor: C.dark,
                  borderRadius: 18,
                  padding: 18,
                  marginBottom: 14,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <ArrowDownLeft size={18} color={C.success} />
                  <Text
                    style={{ color: C.success, fontSize: 12, fontWeight: "800" }}
                  >
                    CREDITED TO WALLET
                  </Text>
                </View>
                <Text style={{ color: C.white, fontSize: 40, fontWeight: "900" }}>
                  ₹{earned}
                </Text>
                <Text style={{ color: C.text2, fontSize: 12, marginTop: 2 }}>
                  Available in your wallet now
                </Text>
              </View>

              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 16,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <Text
                  style={{
                    color: C.dark,
                    fontSize: 14,
                    fontWeight: "800",
                    marginBottom: 12,
                  }}
                >
                  Payment Breakdown
                </Text>
                {[
                  { label: "Service Price", value: `₹${price}` },
                  {
                    label: "Platform Fee (10%)",
                    value: `-₹${platformFee}`,
                    red: true,
                  },
                ].map((r) => (
                  <View
                    key={r.label}
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      marginBottom: 8,
                    }}
                  >
                    <Text style={{ color: C.text2, fontSize: 13 }}>
                      {r.label}
                    </Text>
                    <Text
                      style={{
                        color: r.red ? "#EF4444" : C.dark,
                        fontSize: 13,
                        fontWeight: "700",
                      }}
                    >
                      {r.value}
                    </Text>
                  </View>
                ))}
                <View
                  style={{
                    height: 1,
                    backgroundColor: C.border,
                    marginVertical: 8,
                  }}
                />
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={{ color: C.dark, fontSize: 15, fontWeight: "800" }}
                  >
                    You Received
                  </Text>
                  <Text
                    style={{ color: C.success, fontSize: 18, fontWeight: "900" }}
                  >
                    ₹{earned}
                  </Text>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 16,
                  padding: 14,
                  marginBottom: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    backgroundColor: C.orange + '15',
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Landmark size={20} color={C.orange} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{ color: C.text2, fontSize: 12, fontWeight: "600" }}
                  >
                    New Wallet Balance
                  </Text>
                  <Text
                    style={{
                      color: C.success,
                      fontSize: 18,
                      fontWeight: "900",
                      marginTop: 1,
                    }}
                  >
                    ₹{walletBalance.toLocaleString("en-IN")}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: C.success + '15',
                    paddingHorizontal: 10,
                    paddingVertical: 3,
                    borderRadius: 16,
                  }}
                >
                  <Text
                    style={{ color: C.success, fontSize: 10, fontWeight: "700" }}
                  >
                    UPDATED
                  </Text>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 16,
                  padding: 14,
                }}
              >
                <Text
                  style={{
                    color: C.dark,
                    fontSize: 14,
                    fontWeight: "800",
                    marginBottom: 10,
                  }}
                >
                  Job Summary
                </Text>
                {[
                  { icon: User, label: "Customer", value: customer.name || "Customer" },
                  { icon: Briefcase, label: "Service", value: service.Category?.name || "Service" },
                  { icon: Calendar, label: "Date", value: booking.scheduledDate + ", " + booking.scheduledTime },
                  { icon: Award, label: "Status", value: "✅ Completed" },
                ].map((r) => (
                  <View
                    key={r.label}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 6,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <r.icon size={12} color={C.text2} />
                      <Text style={{ color: C.text2, fontSize: 12 }}>
                        {r.label}
                      </Text>
                    </View>
                    <Text
                      style={{ color: C.dark, fontSize: 12, fontWeight: "700" }}
                    >
                      {r.value}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </Animated.View>
        </View>

        <View
          style={{
            paddingVertical: 12,
            paddingHorizontal: 0,
          }}
        >
          <TouchableOpacity
            onPress={() => router.replace("/job/rating")}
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
              See Customer's Rating
            </Text>
            <ChevronRight size={20} color={C.white} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
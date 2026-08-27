import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Animated,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Clock, User, MapPin, ChevronRight } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import jobService from "@/services/jobService";
import { useSocket } from "@/hooks/useSocket";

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

export default function WaitingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeJobId, user } = useAppStore();
  const { isConnected, joinBookingRoom } = useSocket();
  const [job, setJob] = useState(null);
  const [countdown, setCountdown] = useState(30);
  const [isLoading, setIsLoading] = useState(true);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const dotAnims = [
    useRef(new Animated.Value(0.3)).current,
    useRef(new Animated.Value(0.3)).current,
    useRef(new Animated.Value(0.3)).current,
  ];

  useEffect(() => {
    loadJob();
    
    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // Fade in
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    // Dot animations
    dotAnims.forEach((d, i) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 300),
          Animated.timing(d, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(d, {
            toValue: 0.3,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    });

    // Auto-navigate after countdown - FIXED
    const interval = setInterval(() => {
      setCountdown((prev) => {
        const newCount = prev - 1;
        if (newCount <= 0) {
          clearInterval(interval);
          // Navigate after state update is complete
          setTimeout(() => {
            if (!isConfirmed) {
              router.replace("/job/confirmed");
            }
          }, 0);
          return 0;
        }
        return newCount;
      });
    }, 1000);

    // Listen for job confirmation via socket
    const handleJobConfirmed = (data) => {
      if (data.bookingId === job?.bookingId) {
        setIsConfirmed(true);
        router.replace("/job/confirmed");
      }
    };

    return () => {
      clearInterval(interval);
    };
  }, [activeJobId]);

  const loadJob = async () => {
    setIsLoading(true);
    try {
      if (activeJobId) {
        const data = await jobService.getJobById(activeJobId);
        setJob(data);
        
        // Join booking room for real-time updates
        if (data?.bookingId) {
          joinBookingRoom(data.bookingId);
        }
      }
    } catch (error) {
      console.error("Load job error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    router.replace("/job/confirmed");
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading...</Text>
      </View>
    );
  }

  const customer = job?.Booking?.User || { name: "Customer" };
  const location = job?.Booking?.address || "Location";

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />
      
      <View
        style={{
          backgroundColor: C.orange,
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 30,
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
          alignItems: "center",
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            position: 'absolute',
            top: insets.top + 16,
            left: 16,
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: "rgba(255,255,255,0.15)",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10,
          }}
        >
          <ArrowLeft size={20} color={C.white} />
        </TouchableOpacity>

        <View
          style={{
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 14,
            marginTop: 10,
          }}
        >
          {[160, 130, 100].map((size, i) => (
            <View
              key={i}
              style={{
                position: "absolute",
                width: size,
                height: size,
                borderRadius: size / 2,
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.15)",
              }}
            />
          ))}
          
          <Animated.View
            style={{
              width: 80,
              height: 80,
              borderRadius: 28,
              backgroundColor: "rgba(255,255,255,0.2)",
              alignItems: "center",
              justifyContent: "center",
              transform: [{ scale: pulseAnim }],
              borderWidth: 2,
              borderColor: "rgba(255,255,255,0.3)",
            }}
          >
            <Clock size={36} color={C.white} />
          </Animated.View>
        </View>

        <Text
          style={{
            color: C.white,
            fontSize: 24,
            fontWeight: "900",
            textAlign: "center",
          }}
        >
          Waiting for
        </Text>
        <Text
          style={{
            color: C.white,
            fontSize: 24,
            fontWeight: "900",
            textAlign: "center",
          }}
        >
          Customer Confirmation
        </Text>
        <Text
          style={{
            color: "rgba(255,255,255,0.8)",
            fontSize: 14,
            textAlign: "center",
            marginTop: 4,
            paddingHorizontal: 20,
            lineHeight: 20,
          }}
        >
          {customer.name} is reviewing your acceptance.
        </Text>

        <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
          {dotAnims.map((d, i) => (
            <Animated.View
              key={i}
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: C.white,
                opacity: d,
              }}
            />
          ))}
        </View>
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
            <View
              style={{
                backgroundColor: C.bg,
                borderRadius: 14,
                padding: 14,
                marginBottom: 14,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  backgroundColor: C.orange,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>
                  {customer.name?.charAt(0) || "C"}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.dark, fontSize: 15, fontWeight: "800" }}>
                  {customer.name || "Customer"}
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <MapPin size={12} color={C.text2} />
                  <Text style={{ color: C.text2, fontSize: 12 }} numberOfLines={1}>
                    {location.split(',')[0] || "Location"}
                  </Text>
                </View>
              </View>
              <View
                style={{
                  backgroundColor: C.warning + '15',
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 12,
                }}
              >
                <Text style={{ color: C.warning, fontSize: 10, fontWeight: "700" }}>
                  ⏳ {countdown}s
                </Text>
              </View>
            </View>

            <View
              style={{
                backgroundColor: C.bg,
                borderRadius: 14,
                padding: 14,
                marginBottom: 14,
              }}
            >
              <Text style={{ color: C.dark, fontSize: 13, fontWeight: "800", marginBottom: 8 }}>
                Job Details
              </Text>
              {[
                { label: "Service", value: job?.Booking?.Service?.Category?.name || "Service" },
                { label: "Subcategory", value: job?.Booking?.Service?.name || "" },
                { label: "Price", value: `₹${job?.Booking?.totalAmount || 0}` },
                { label: "Duration", value: job?.Booking?.Service?.duration || "2 hrs" },
              ].map((item) => (
                <View
                  key={item.label}
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    paddingVertical: 4,
                    borderBottomWidth: 1,
                    borderBottomColor: C.border + '50',
                  }}
                >
                  <Text style={{ color: C.text2, fontSize: 12 }}>{item.label}</Text>
                  <Text style={{ color: C.dark, fontSize: 12, fontWeight: "600" }}>
                    {item.value}
                  </Text>
                </View>
              ))}
            </View>

            <View
              style={{
                backgroundColor: "#EFF6FF",
                borderRadius: 12,
                padding: 12,
                borderWidth: 1,
                borderColor: "#BFDBFE",
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
              }}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: "#DBEAFE",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <User size={14} color="#3B82F6" />
              </View>
              <Text style={{ color: "#1E40AF", fontSize: 12, flex: 1 }}>
                {customer.name} will confirm shortly
              </Text>
            </View>
          </Animated.View>
        </View>

        <View
          style={{
            paddingVertical: 12,
            paddingHorizontal: 0,
          }}
        >
          <TouchableOpacity
            onPress={handleSkip}
            style={{
              backgroundColor: C.dark,
              height: 48,
              borderRadius: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              shadowColor: C.dark,
              shadowOpacity: 0.15,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 4 },
              elevation: 4,
            }}
          >
            <Text style={{ color: C.white, fontSize: 14, fontWeight: "700" }}>
              Skip to Confirmed
            </Text>
            <ChevronRight size={18} color={C.orange} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
import { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Linking, Dimensions, StatusBar, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MapPin, Phone, ChevronRight, Clock, CheckCircle, User, Navigation } from "lucide-react-native";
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

export default function ArrivedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeJobId } = useAppStore();
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [arrivedTime, setArrivedTime] = useState("");

  useEffect(() => {
    loadJob();
    // Set arrived time
    const now = new Date();
    setArrivedTime(now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    }));
  }, [activeJobId]);

  const loadJob = async () => {
    setIsLoading(true);
    try {
      if (activeJobId) {
        const data = await jobService.getJobById(activeJobId);
        setJob(data);
      }
    } catch (error) {
      console.error("Load job error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleArrive = async () => {
    try {
      // Notify backend that worker has arrived
      await jobService.arriveAtLocation(activeJobId, {
        latitude: 28.6273, // Would use GPS in real app
        longitude: 77.3725,
      });
    } catch (error) {
      console.error("Arrive update error:", error);
      // Continue anyway - user can still proceed
    }
    router.push("/job/otp");
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading...</Text>
      </View>
    );
  }

  const booking = job?.Booking || {};
  const customer = booking.User || {};
  const address = booking.address || "Location";
  const shortAddress = address.split(',')[0] || "Location";

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />
      
      <View
        style={{
          backgroundColor: C.orange,
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 20,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          alignItems: "center",
        }}
      >
        <View
          style={{
            width: 80,
            height: 80,
            borderRadius: 28,
            backgroundColor: "rgba(255,255,255,0.2)",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 12,
            borderWidth: 2,
            borderColor: "rgba(255,255,255,0.3)",
          }}
        >
          <CheckCircle size={40} color={C.white} />
        </View>
        <Text
          style={{
            color: C.white,
            fontSize: 26,
            fontWeight: "900",
            textAlign: "center",
          }}
        >
          You've Arrived!
        </Text>
        <Text
          style={{
            color: "rgba(255,255,255,0.8)",
            fontSize: 14,
            textAlign: "center",
            marginTop: 4,
            lineHeight: 20,
          }}
        >
          You're at the customer's location.{"\n"}Notify them and get the OTP to start.
        </Text>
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
            borderRadius: 20,
            shadowColor: "#000",
            shadowOpacity: 0.08,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 5 },
            elevation: 10,
            padding: 16,
          }}
        >
          <View
            style={{
              backgroundColor: C.bg,
              borderRadius: 16,
              padding: 14,
              marginBottom: 14,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
            }}
          >
            <View
              style={{
                width: 50,
                height: 50,
                borderRadius: 16,
                backgroundColor: C.orange,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: C.white, fontSize: 20, fontWeight: "900" }}>
                {customer.name?.charAt(0) || "C"}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.dark, fontSize: 15, fontWeight: "800" }}>
                {customer.name || "Customer"}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                <MapPin size={12} color={C.text2} />
                <Text style={{ color: C.text2, fontSize: 12 }} numberOfLines={1}>
                  {shortAddress}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => Linking.openURL(`tel:${customer.mobile || ""}`)}
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: C.orange + '15',
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Phone size={20} color={C.orange} />
            </TouchableOpacity>
          </View>

          <View
            style={{
              backgroundColor: "#FFFBEB",
              borderRadius: 14,
              padding: 14,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: "#FDE68A",
            }}
          >
            <Text
              style={{
                color: "#92400E",
                fontSize: 13,
                fontWeight: "800",
                marginBottom: 8,
              }}
            >
              📋 What to do now:
            </Text>
            {[
              "Ring the doorbell / knock",
              "Introduce yourself as Kooli worker",
              "Ask the customer for their 4-digit OTP",
              "Enter OTP in the app to start the job timer",
            ].map((step, i) => (
              <View
                key={i}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 4,
                }}
              >
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: "#FDE68A",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: "#92400E", fontSize: 10, fontWeight: "800" }}>
                    {i + 1}
                  </Text>
                </View>
                <Text
                  style={{
                    color: "#78350F",
                    fontSize: 12,
                    lineHeight: 18,
                    flex: 1,
                  }}
                >
                  {step}
                </Text>
              </View>
            ))}
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              backgroundColor: C.bg,
              borderRadius: 12,
              padding: 12,
              marginBottom: 16,
            }}
          >
            <Clock size={18} color={C.orange} />
            <Text style={{ color: C.dark, fontSize: 13, fontWeight: "700" }}>
              Arrived at {arrivedTime}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${booking.latitude || 28.6273},${booking.longitude || 77.3725}`)}
            style={{
              backgroundColor: C.bg,
              height: 44,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              marginBottom: 12,
              borderWidth: 1,
              borderColor: C.border,
            }}
          >
            <Navigation size={18} color={C.orange} />
            <Text style={{ color: C.dark, fontSize: 14, fontWeight: "700" }}>
              Open in Maps
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleArrive}
            style={{
              backgroundColor: C.orange,
              height: 50,
              borderRadius: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              shadowColor: C.orange,
              shadowOpacity: 0.3,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 6,
            }}
          >
            <Text style={{ color: C.white, fontSize: 16, fontWeight: "800" }}>
              Enter Customer OTP
            </Text>
            <ChevronRight size={20} color={C.white} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
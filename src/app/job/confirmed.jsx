import { useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Linking,
  Dimensions,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Phone,
  Navigation,
  MessageSquare,
  MapPin,
  Clock,
  ChevronRight,
  CheckCircle,
  User,
  Briefcase,
  DollarSign,
} from "lucide-react-native";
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
};

export default function ConfirmedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeJobId } = useAppStore();
  const { joinBookingRoom } = useSocket();
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const checkAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadJob();
    
    Animated.parallel([
      Animated.spring(checkAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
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
  const service = booking.Service || {};
  const category = service.Category || {};

  const jobData = {
    customerName: customer.name || "Customer",
    customerAvatar: customer.name?.charAt(0) || "C",
    customerPhone: customer.mobile || "",
    category: category.name || "Service",
    subcategory: service.name || "",
    price: booking.totalAmount || 0,
    address: booking.address || "Location",
    shortAddress: booking.address?.split(',')[0] || "Location",
    date: booking.scheduledDate || "Today",
    time: booking.scheduledTime || "10:30 AM",
    duration: service.duration || "2 hrs",
  };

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
              width: 100,
              height: 100,
              borderRadius: 50,
              backgroundColor: "rgba(255,255,255,0.2)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
              borderWidth: 3,
              borderColor: "rgba(255,255,255,0.3)",
              shadowColor: C.white,
              shadowOpacity: 0.2,
              shadowRadius: 30,
              shadowOffset: { width: 0, height: 10 },
              elevation: 15,
            }}
          >
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 36,
                backgroundColor: C.white,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CheckCircle size={40} color={C.success} strokeWidth={2.5} />
            </View>
          </View>
          <Text
            style={{
              color: C.white,
              fontSize: 28,
              fontWeight: "900",
              textAlign: "center",
            }}
          >
            Booking Confirmed! 🎉
          </Text>
          <Text
            style={{
              color: "rgba(255,255,255,0.85)",
              fontSize: 14,
              marginTop: 4,
              textAlign: "center",
              lineHeight: 20,
            }}
          >
            {jobData.customerName} confirmed your job.{"\n"}Head to the location now!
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
        <Animated.View
          style={{
            flex: 1,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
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
            <View
              style={{
                backgroundColor: C.bg,
                borderRadius: 16,
                padding: 16,
                marginBottom: 16,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  marginBottom: 12,
                }}
              >
                <View
                  style={{
                    width: 50,
                    height: 50,
                    borderRadius: 14,
                    backgroundColor: C.orange,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{ color: C.white, fontSize: 20, fontWeight: "900" }}
                  >
                    {jobData.customerAvatar}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{ color: C.dark, fontSize: 16, fontWeight: "900" }}
                  >
                    {jobData.customerName}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <Briefcase size={12} color={C.text2} />
                    <Text style={{ color: C.text2, fontSize: 12 }}>
                      {jobData.category} • {jobData.subcategory}
                    </Text>
                  </View>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ color: C.success, fontSize: 20, fontWeight: "900" }}>
                    ₹{jobData.price}
                  </Text>
                  <Text style={{ color: C.text2, fontSize: 10 }}>Fixed Price</Text>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: C.white,
                  borderRadius: 12,
                  padding: 12,
                  gap: 6,
                }}
              >
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <MapPin size={14} color={C.orange} />
                  <Text
                    style={{
                      color: C.dark,
                      fontSize: 12,
                      fontWeight: "600",
                      flex: 1,
                    }}
                    numberOfLines={1}
                  >
                    {jobData.address}
                  </Text>
                </View>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <Clock size={14} color={C.text2} />
                  <Text
                    style={{ color: C.dark, fontSize: 12, fontWeight: "600" }}
                  >
                    {jobData.date}, {jobData.time} • {jobData.duration}
                  </Text>
                </View>
              </View>
            </View>

            <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
              <TouchableOpacity
                onPress={() => Linking.openURL(`tel:${jobData.customerPhone}`)}
                style={{
                  flex: 1,
                  height: 50,
                  borderRadius: 14,
                  backgroundColor: C.bg,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 2,
                  borderWidth: 1,
                  borderColor: C.border,
                }}
              >
                <Phone size={20} color={C.dark} />
                <Text style={{ color: C.dark, fontSize: 11, fontWeight: "700" }}>
                  Call
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  flex: 1,
                  height: 50,
                  borderRadius: 14,
                  backgroundColor: C.bg,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 2,
                  borderWidth: 1,
                  borderColor: C.border,
                }}
              >
                <MessageSquare size={20} color={C.dark} />
                <Text style={{ color: C.dark, fontSize: 11, fontWeight: "700" }}>
                  Chat
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push("/job/map")}
                style={{
                  flex: 2,
                  height: 50,
                  borderRadius: 14,
                  backgroundColor: C.orange,
                  alignItems: "center",
                  justifyContent: "center",
                  flexDirection: "row",
                  gap: 6,
                  shadowColor: C.orange,
                  shadowOpacity: 0.25,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 6,
                }}
              >
                <Navigation size={20} color={C.white} />
                <Text style={{ color: C.white, fontSize: 13, fontWeight: "800" }}>
                  Navigate
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => router.push("/job/arrived")}
              style={{
                backgroundColor: C.dark,
                height: 52,
                borderRadius: 14,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                shadowColor: C.dark,
                shadowOpacity: 0.2,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 4 },
                elevation: 6,
              }}
            >
              <Text style={{ color: C.white, fontSize: 16, fontWeight: "800" }}>
                I've Arrived at Location
              </Text>
              <ChevronRight size={20} color={C.orange} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
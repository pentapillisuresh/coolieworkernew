import {
  View,
  Text,
  TouchableOpacity,
  Linking,
  Dimensions,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Navigation,
  MapPin,
  Phone,
  ChevronRight,
  Clock,
  Home,
  User,
  LocateFixed,
} from "lucide-react-native";
import { useState, useEffect } from "react";
import useAppStore from "@/store/useAppStore";
import jobService from "@/services/jobService";

const { width, height } = Dimensions.get("window");
const C = {
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  dark: "#1A1A2E",
  success: "#10B981",
  warning: "#F59E0B",
};

export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeJobId } = useAppStore();
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadJob();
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

  const openGoogleMaps = () => {
    const lat = job?.Booking?.latitude || 28.6273;
    const lng = job?.Booking?.longitude || 77.3725;
    Linking.openURL(`https://maps.google.com/?q=${lat},${lng}`);
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading map...</Text>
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
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: "rgba(255,255,255,0.15)",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 8,
          }}
        >
          <ArrowLeft size={20} color={C.white} />
        </TouchableOpacity>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor: "rgba(255,255,255,0.15)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LocateFixed size={22} color={C.white} />
          </View>
          <View>
            <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>
              Navigate to Location
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 12 }}>
              {booking.distance || "2.5 km"} • {booking.estimatedTime || "15 min"}
            </Text>
          </View>
        </View>
      </View>

      {/* Map simulation */}
      <View
        style={{
          height: height * 0.45,
          backgroundColor: "#E8F4FD",
          position: "relative",
          overflow: "hidden",
          marginHorizontal: 16,
          marginTop: 16,
          borderRadius: 20,
          shadowColor: "#000",
          shadowOpacity: 0.08,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }}
      >
        {[...Array(8)].map((_, i) => (
          <View
            key={`h${i}`}
            style={{
              position: "absolute",
              top: i * ((height * 0.45) / 8),
              left: 0,
              right: 0,
              height: 1,
              backgroundColor: "#B0CEE8",
              opacity: 0.5,
            }}
          />
        ))}
        {[...Array(6)].map((_, i) => (
          <View
            key={`v${i}`}
            style={{
              position: "absolute",
              left: i * (width / 6),
              top: 0,
              bottom: 0,
              width: 1,
              backgroundColor: "#B0CEE8",
              opacity: 0.5,
            }}
          />
        ))}

        <View
          style={{
            position: "absolute",
            top: "40%",
            left: 0,
            right: 0,
            height: 14,
            backgroundColor: "#D4E6F1",
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: "#A9CCE3",
          }}
        />
        <View
          style={{
            position: "absolute",
            left: "35%",
            top: 0,
            bottom: 0,
            width: 14,
            backgroundColor: "#D4E6F1",
            borderLeftWidth: 1,
            borderRightWidth: 1,
            borderColor: "#A9CCE3",
          }}
        />
        <View
          style={{
            position: "absolute",
            top: "60%",
            left: 0,
            right: 0,
            height: 10,
            backgroundColor: "#D4E6F1",
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: "#A9CCE3",
          }}
        />

        <View
          style={{
            position: "absolute",
            left: "20%",
            top: "50%",
            alignItems: "center",
          }}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: "#3B82F6",
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 3,
              borderColor: C.white,
              shadowColor: "#000",
              shadowOpacity: 0.3,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 4 },
              elevation: 8,
            }}
          >
            <User size={18} color={C.white} />
          </View>
          <View
            style={{
              backgroundColor: "#3B82F6",
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 10,
              marginTop: 4,
            }}
          >
            <Text style={{ color: C.white, fontSize: 8, fontWeight: "800" }}>
              YOU
            </Text>
          </View>
        </View>

        <View
          style={{
            position: "absolute",
            right: "20%",
            top: "30%",
            alignItems: "center",
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: C.orange,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 3,
              borderColor: C.white,
              shadowColor: C.orange,
              shadowOpacity: 0.5,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 6 },
              elevation: 10,
            }}
          >
            <Home size={20} color={C.white} />
          </View>
          <View
            style={{
              backgroundColor: C.orange,
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 10,
              marginTop: 4,
            }}
          >
            <Text style={{ color: C.white, fontSize: 8, fontWeight: "800" }}>
              CUSTOMER
            </Text>
          </View>
        </View>

        <View
          style={{
            position: "absolute",
            left: "24%",
            right: "24%",
            top: "38%",
            height: 3,
            backgroundColor: C.orange,
            opacity: 0.8,
            borderRadius: 2,
          }}
        />

        <View
          style={{
            position: "absolute",
            bottom: 12,
            left: 12,
            backgroundColor: "rgba(255,255,255,0.95)",
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 8,
            flexDirection: "row",
            gap: 14,
            shadowColor: "#000",
            shadowOpacity: 0.1,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 2 },
            elevation: 4,
          }}
        >
          <View style={{ alignItems: "center" }}>
            <Text style={{ color: C.dark, fontSize: 14, fontWeight: "900" }}>
              {booking.estimatedTime || "15 min"}
            </Text>
            <Text style={{ color: C.text2, fontSize: 8 }}>Estimated</Text>
          </View>
          <View style={{ width: 1, backgroundColor: C.border }} />
          <View style={{ alignItems: "center" }}>
            <Text style={{ color: C.dark, fontSize: 14, fontWeight: "900" }}>
              {booking.distance || "2.5 km"}
            </Text>
            <Text style={{ color: C.text2, fontSize: 8 }}>Distance</Text>
          </View>
        </View>
      </View>

      <View
        style={{
          flex: 1,
          backgroundColor: C.white,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          padding: 20,
          paddingBottom: insets.bottom + 16,
          marginTop: -10,
          shadowColor: "#000",
          shadowOpacity: 0.06,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: -4 },
          elevation: 10,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            marginBottom: 16,
            backgroundColor: C.bg,
            padding: 14,
            borderRadius: 14,
          }}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: C.orange + '15',
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MapPin size={18} color={C.orange} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.dark, fontSize: 14, fontWeight: "800" }}>
              {shortAddress}
            </Text>
            <Text
              style={{ color: C.text2, fontSize: 11, marginTop: 1 }}
              numberOfLines={1}
            >
              {address}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
          <TouchableOpacity
            onPress={openGoogleMaps}
            style={{
              flex: 2,
              height: 48,
              borderRadius: 14,
              backgroundColor: C.orange,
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
            <Navigation size={18} color={C.white} />
            <Text style={{ color: C.white, fontSize: 14, fontWeight: "800" }}>
              Open Maps
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => Linking.openURL(`tel:${customer.mobile || ""}`)}
            style={{
              flex: 1,
              height: 48,
              borderRadius: 14,
              backgroundColor: C.bg,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 6,
              borderWidth: 1,
              borderColor: C.border,
            }}
          >
            <Phone size={18} color={C.dark} />
            <Text
              style={{
                color: C.dark,
                fontSize: 12,
                fontWeight: "700",
              }}
            >
              Call
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => router.push("/job/arrived")}
          style={{
            backgroundColor: C.dark,
            height: 50,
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
          <LocateFixed size={18} color={C.white} />
          <Text style={{ color: C.white, fontSize: 15, fontWeight: "800" }}>
            I've Reached the Location
          </Text>
          <ChevronRight size={18} color={C.orange} strokeWidth={2.5} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
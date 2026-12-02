import { useRef, useEffect } from "react";
import { 
  View, 
  Text, 
  TouchableOpacity, 
  Animated, 
  ImageBackground, 
  StatusBar,
  Dimensions,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight, User } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import workerService from "@/services/workerService";
import authService from "@/services/authService";

const { width, height } = Dimensions.get("window");
const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  card: "#FFFFFF",
  text2: "#6B7280",
  border: "#E5E7EB",
  green: "#10B981",
};

export default function WorkerTypeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, setUser, setLoading, setError } = useAppStore();

  const handleExisting = async () => {
    try {
      setLoading(true);
      // Fetch worker profile
      const workerProfile = await workerService.getMyProfile();
      
      // Fetch user profile
      const userProfile = await authService.getProfile();
      
      // Combine data
      const combinedUser = {
        ...userProfile.user,
        worker: workerProfile,
        category: workerProfile?.profession || "General",
        subcategory: workerProfile?.subcategory || "",
        rating: workerProfile?.rating || 0,
        totalJobs: workerProfile?.totalJobs || 0,
        isVerified: workerProfile?.isVerified || false,
        experience: workerProfile?.experience || 0,
      };
      
      setUser(combinedUser);
      
      router.replace("/(tabs)/home");
    } catch (error) {
      console.error("Error fetching existing worker:", error);
      Alert.alert("Error", "Failed to load worker profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleNew = () => {
    // Navigate to registration
    router.push("/register/category");
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.navy }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Full Screen Background Image */}
      <ImageBackground
        source={require("../../../assets/images/loginbg2.png")}
        style={{
          flex: 1,
          width: width,
          height: height,
        }}
        resizeMode="cover"
      >
        {/* Dark Overlay */}
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(13, 27, 42, 0.6)',
        }} />

        {/* Content Container */}
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            paddingHorizontal: 24,
            paddingTop: insets.top + 20,
          }}
        >
          {/* Welcome Text */}
          <Text
            style={{
              color: C.white,
              fontSize: 28,
              fontWeight: "700",
              marginBottom: 4,
            }}
          >
            Welcome!
          </Text>
          <Text
            style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: 15,
              marginBottom: 32,
              fontWeight: "400",
            }}
          >
            Please select your status to continue
          </Text>

          {/* Options Card */}
          <View
            style={{
              backgroundColor: 'rgba(255,255,255,0.95)',
              borderRadius: 24,
              padding: 8,
              shadowColor: "#000",
              shadowOpacity: 0.15,
              shadowRadius: 30,
              shadowOffset: { width: 0, height: 10 },
              elevation: 20,
            }}
          >
            {/* Existing Worker - Green Profile */}
            <TouchableOpacity
              onPress={handleExisting}
              style={{
                paddingVertical: 16,
                paddingHorizontal: 16,
                borderBottomWidth: 1,
                borderBottomColor: C.border,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                {/* Profile Image - Green with White Person */}
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: C.green,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <User size={22} color={C.white} strokeWidth={2.5} />
                </View>
                <View>
                  <Text style={{
                    color: C.navy,
                    fontSize: 16,
                    fontWeight: "700",
                  }}>
                    Existing Worker
                  </Text>
                  <Text style={{
                    color: C.text2,
                    fontSize: 12,
                    marginTop: 2,
                    fontWeight: "400",
                  }}>
                    Access your dashboard
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ color: C.orange, fontSize: 12, fontWeight: "600" }}>
                  Go
                </Text>
                <ChevronRight size={18} color={C.orange} strokeWidth={2.5} />
              </View>
            </TouchableOpacity>

            {/* New Worker - Orange Profile */}
            <TouchableOpacity
              onPress={handleNew}
              style={{
                paddingVertical: 16,
                paddingHorizontal: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                {/* Profile Image - Orange with White Person */}
                <View style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: C.orange,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <User size={22} color={C.white} strokeWidth={2.5} />
                </View>
                <View>
                  <Text style={{
                    color: C.navy,
                    fontSize: 16,
                    fontWeight: "700",
                  }}>
                    New Worker
                  </Text>
                  <Text style={{
                    color: C.text2,
                    fontSize: 12,
                    marginTop: 2,
                    fontWeight: "400",
                  }}>
                    Start your registration process
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ color: C.orange, fontSize: 12, fontWeight: "600" }}>
                  Go
                </Text>
                <ChevronRight size={18} color={C.orange} strokeWidth={2.5} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={{
            alignItems: 'center',
            marginTop: 40,
          }}>
            <Text style={{
              color: 'rgba(255,255,255,0.08)',
              fontSize: 12,
              letterSpacing: 2,
              fontWeight: "300",
            }}>
              COOLIE
            </Text>
          </View>
        </View>
      </ImageBackground>
    </View>
  );
}
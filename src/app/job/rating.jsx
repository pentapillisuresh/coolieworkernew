import { useState, useRef, useEffect } from "react";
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
  Star, 
  ChevronRight, 
  Home, 
  Award, 
  TrendingUp, 
  Briefcase, 
  User,
  MessageCircle,
  ThumbsUp,
  Sparkles,
  Clock,
  CheckCircle,
  ArrowRight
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

const LABELS = ["", "Poor", "Fair", "Good", "Great", "Excellent"];

export default function RatingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeJobId, clearActiveJob } = useAppStore();
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [workerRating, setWorkerRating] = useState(0);
  const [customerReview, setCustomerReview] = useState("");
  const starAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadJob();
    
    Animated.parallel([
      Animated.spring(starAnim, {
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
    ]).start();
  }, [activeJobId]);

  const loadJob = async () => {
    setIsLoading(true);
    try {
      if (activeJobId) {
        const data = await jobService.getJobById(activeJobId);
        setJob(data);
        // Get rating from job
        if (data.rating) {
          setWorkerRating(data.rating);
        }
        if (data.feedback) {
          setCustomerReview(data.feedback);
        }
      }
    } catch (error) {
      console.error("Load job error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const goToDashboard = () => {
    clearActiveJob();
    router.replace("/(tabs)/home");
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.warning} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading...</Text>
      </View>
    );
  }

  const booking = job?.Booking || {};
  const customer = booking.User || {};
  const displayRating = workerRating || 4.8;
  const displayReview = customerReview || "Very professional, did clean work. Arrived on time!";

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.warning} />
      
      <View
        style={{
          backgroundColor: C.warning,
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 24,
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
          alignItems: "center",
        }}
      >
        <Animated.View
          style={{
            alignItems: "center",
            transform: [{ scale: starAnim }],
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
              borderWidth: 3,
              borderColor: "rgba(255,255,255,0.3)",
            }}
          >
            <Award size={36} color={C.white} />
          </View>
          <Text style={{ color: C.white, fontSize: 24, fontWeight: "900" }}>
            Customer Rating
          </Text>
          <Text
            style={{
              color: "rgba(255,255,255,0.85)",
              fontSize: 13,
              marginTop: 2,
              textAlign: "center",
            }}
          >
            Here's what {customer.name || "John"} said about your work
          </Text>
        </Animated.View>
      </View>

      <View
        style={{
          flex: 1,
          paddingHorizontal: 16,
          paddingTop: 12,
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
            padding: 14,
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
              contentContainerStyle={{ paddingBottom: 8 }}
            >
              <View
                style={{
                  backgroundColor: "#FFFBEB",
                  borderRadius: 16,
                  padding: 16,
                  marginBottom: 12,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: "#FDE68A",
                }}
              >
                <Text style={{ color: C.dark, fontSize: 48, fontWeight: "900" }}>
                  {displayRating}
                </Text>
                <View style={{ flexDirection: "row", gap: 4, marginVertical: 8 }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={28}
                      color="#F59E0B"
                      fill={
                        s <= Math.round(displayRating) ? "#F59E0B" : "transparent"
                      }
                    />
                  ))}
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={{ color: "#92400E", fontSize: 16, fontWeight: "800" }}>
                    {LABELS[Math.round(displayRating)]}
                  </Text>
                  <View
                    style={{
                      backgroundColor: C.success + '20',
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 12,
                    }}
                  >
                    <Text style={{ color: C.success, fontSize: 9, fontWeight: "700" }}>
                      TOP RATED
                    </Text>
                  </View>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 12,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <MessageCircle size={14} color={C.orange} />
                  <Text
                    style={{
                      color: C.dark,
                      fontSize: 13,
                      fontWeight: "800",
                    }}
                  >
                    Customer Review
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: C.white,
                    borderRadius: 10,
                    padding: 12,
                    borderLeftWidth: 3,
                    borderLeftColor: C.orange,
                  }}
                >
                  <Text
                    style={{
                      color: C.dark,
                      fontSize: 12,
                      lineHeight: 18,
                      fontStyle: "italic",
                    }}
                  >
                    "{displayReview}"
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                      marginTop: 6,
                    }}
                  >
                    <User size={12} color={C.text2} />
                    <Text
                      style={{
                        color: C.text2,
                        fontSize: 11,
                        fontWeight: "600",
                      }}
                    >
                      — {customer.name || "Customer"}
                    </Text>
                    <View
                      style={{
                        backgroundColor: C.warning + '15',
                        paddingHorizontal: 6,
                        paddingVertical: 1,
                        borderRadius: 8,
                        marginLeft: 4,
                      }}
                    >
                      <Text style={{ color: C.warning, fontSize: 8, fontWeight: "700" }}>
                        Verified
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 12,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <TrendingUp size={14} color={C.orange} />
                  <Text
                    style={{
                      color: C.dark,
                      fontSize: 13,
                      fontWeight: "800",
                    }}
                  >
                    Profile Stats
                  </Text>
                </View>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  {[
                    {
                      icon: Star,
                      label: "Rating",
                      value: "4.7",
                      change: "+0.1",
                    },
                    {
                      icon: Briefcase,
                      label: "Jobs",
                      value: "129",
                      change: "+1",
                    },
                    {
                      icon: TrendingUp,
                      label: "Earnings",
                      value: "₹19.7k",
                      change: "+₹450",
                    },
                  ].map((s) => (
                    <View
                      key={s.label}
                      style={{
                        flex: 1,
                        backgroundColor: C.white,
                        borderRadius: 10,
                        padding: 8,
                        alignItems: "center",
                      }}
                    >
                      <s.icon size={14} color={C.orange} />
                      <Text
                        style={{ color: C.dark, fontSize: 14, fontWeight: "900", marginTop: 2 }}
                      >
                        {s.value}
                      </Text>
                      <Text
                        style={{
                          color: C.success,
                          fontSize: 9,
                          fontWeight: "700",
                        }}
                      >
                        {s.change}
                      </Text>
                      <Text style={{ color: C.text2, fontSize: 8, marginTop: 1 }}>
                        {s.label}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <View
                style={{
                  backgroundColor: "#F0FDF4",
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 12,
                  borderWidth: 1,
                  borderColor: "#BBF7D0",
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
                    backgroundColor: C.success + '20',
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Sparkles size={18} color={C.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#166534", fontSize: 13, fontWeight: "800" }}>
                    Great Achievement!
                  </Text>
                  <Text style={{ color: "#15803D", fontSize: 11 }}>
                    You've completed 5 jobs this week
                  </Text>
                </View>
                <TouchableOpacity>
                  <ChevronRight size={16} color="#166534" />
                </TouchableOpacity>
              </View>

              <View
                style={{
                  backgroundColor: "#EFF6FF",
                  borderRadius: 12,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: "#BFDBFE",
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <Sparkles size={14} color="#3B82F6" />
                  <Text
                    style={{
                      color: "#1E40AF",
                      fontSize: 12,
                      fontWeight: "800",
                    }}
                  >
                    Pro Tips to Earn More
                  </Text>
                </View>
                {[
                  { icon: Clock, text: "Always arrive on time or early" },
                  { icon: MessageCircle, text: "Communicate clearly with customers" },
                  { icon: CheckCircle, text: "Clean up after completing work" },
                  { icon: Star, text: "Ask happy customers for 5-star reviews!" },
                ].map((item, index) => (
                  <View
                    key={index}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                      marginBottom: 4,
                    }}
                  >
                    <item.icon size={10} color="#3B82F6" />
                    <Text
                      style={{ color: "#1E40AF", fontSize: 11 }}
                    >
                      {item.text}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </Animated.View>
        </View>

        <View
          style={{
            paddingVertical: 10,
            paddingHorizontal: 0,
          }}
        >
          <TouchableOpacity
            onPress={goToDashboard}
            style={{
              backgroundColor: C.orange,
              height: 48,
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
            <Home size={18} color={C.white} />
            <Text style={{ color: C.white, fontSize: 15, fontWeight: "800" }}>
              Back to Dashboard
            </Text>
            <ArrowRight size={16} color={C.white} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
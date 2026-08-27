import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  Dimensions,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Phone,
  MessageSquare,
  Navigation,
  MapPin,
  Clock,
  Calendar,
  Star,
  ChevronRight,
  User,
  FileText,
  IndianRupee,
  Zap,
  X,
  CheckCircle,
} from "lucide-react-native";
import jobService from "@/services/jobService";
import useAppStore from "@/store/useAppStore";

const { width, height } = Dimensions.get("window");
const C = {
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  error: "#EF4444",
  dark: "#1A1A2E",
  warning: "#F59E0B",
};

export default function JobDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setActiveJob, user } = useAppStore();
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);

  useEffect(() => {
    loadJob();
  }, [id]);

  const loadJob = async () => {
    setIsLoading(true);
    try {
      const data = await jobService.getJobById(id);
      setJob(data);
    } catch (error) {
      console.error("Load job error:", error);
      Alert.alert("Error", "Failed to load job details.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccept = async () => {
    setIsAccepting(true);
    try {
      await jobService.acceptJob(id);
      setActiveJob(id);
      router.push("/job/waiting");
    } catch (error) {
      console.error("Accept job error:", error);
      Alert.alert("Error", "Failed to accept job. Please try again.");
    } finally {
      setIsAccepting(false);
    }
  };

  const handleReject = () => {
    Alert.alert(
      "Decline Job?",
      "Are you sure you want to decline this job request?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Decline", 
          style: "destructive", 
          onPress: () => router.back() 
        },
      ],
    );
  };

  const formatCurrency = (amount) => {
    return `₹${amount?.toLocaleString('en-IN') || 0}`;
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading job details...</Text>
      </View>
    );
  }

  if (!job) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: C.dark, fontSize: 16 }}>Job not found</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 12 }}>
          <Text style={{ color: C.orange }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const booking = job.Booking || {};
  const customer = booking.User || {};
  const service = booking.Service || {};
  const category = service.Category || {};

  // Build job display data
  const jobData = {
    customer: {
      name: customer.name || "Customer",
      phone: customer.mobile || "",
      avatar: customer.name?.charAt(0) || "C",
      rating: customer.rating || 4.5,
      totalJobs: customer.totalJobs || 0,
    },
    category: category.name || "Service",
    subcategory: service.name || "",
    status: job.status || "assigned",
    location: {
      address: booking.address || "Location",
      shortAddress: booking.address?.split(',')[0] || "Location",
      lat: booking.latitude || 0,
      lng: booking.longitude || 0,
    },
    distance: booking.distance || "2.5 km",
    estimatedTime: "15 min",
    price: booking.totalAmount || 0,
    date: booking.scheduledDate || "Today",
    time: booking.scheduledTime || "10:30 AM",
    duration: service.duration || "2 hrs",
    instructions: booking.specialInstructions || "",
    items: booking.details?.items || ["Service work"],
    postedAt: job.assignedAt ? new Date(job.assignedAt).toLocaleTimeString() : "Just now",
  };

  const platformFee = Math.round(jobData.price * 0.1);
  const workerEarnings = jobData.price - platformFee;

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
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: "rgba(255,255,255,0.2)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ArrowLeft size={20} color={C.white} />
          </TouchableOpacity>
          <Text style={{ color: C.white, fontSize: 17, fontWeight: "800" }}>
            Job Request
          </Text>
          <View
            style={{
              backgroundColor: "rgba(255,255,255,0.2)",
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: 16,
            }}
          >
            <Text style={{ color: C.white, fontSize: 11, fontWeight: "800" }}>
              {job.status?.toUpperCase() || "NEW"}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 18,
              backgroundColor: "rgba(255,255,255,0.2)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: C.white, fontSize: 22, fontWeight: "900" }}>
              {jobData.customer.avatar}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>
              {jobData.customer.name}
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                marginTop: 2,
              }}
            >
              <Star size={12} color="#FDE047" fill="#FDE047" />
              <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 12 }}>
                {jobData.customer.rating} rating • {jobData.customer.totalJobs} jobs done
              </Text>
            </View>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ color: C.white, fontSize: 24, fontWeight: "900" }}>
              {formatCurrency(jobData.price)}
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 11 }}>
              Fixed Price
            </Text>
          </View>
        </View>
      </View>

      <View
        style={{
          flex: 1,
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 0,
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
            overflow: 'hidden',
          }}
        >
          <ScrollView
            contentContainerStyle={{
              padding: 16,
              paddingBottom: 120,
            }}
            showsVerticalScrollIndicator={false}
          >
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
              {[
                {
                  icon: Phone,
                  label: "Call",
                  onPress: () => Linking.openURL(`tel:${jobData.customer.phone}`),
                  color: C.dark,
                },
                { 
                  icon: MessageSquare, 
                  label: "Chat", 
                  onPress: () => {},
                  color: C.dark,
                },
                {
                  icon: Navigation,
                  label: "Navigate",
                  onPress: () => router.push("/job/map"),
                  color: C.orange,
                  primary: true,
                },
              ].map(({ icon: Icon, label, onPress, color, primary }) => (
                <TouchableOpacity
                  key={label}
                  onPress={onPress}
                  style={{
                    flex: 1,
                    height: 48,
                    borderRadius: 14,
                    backgroundColor: primary ? C.orange : C.bg,
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "row",
                    gap: 6,
                    borderWidth: primary ? 0 : 1,
                    borderColor: C.border,
                    shadowColor: primary ? C.orange : "#000",
                    shadowOpacity: primary ? 0.2 : 0,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: primary ? 4 : 0,
                  }}
                >
                  <Icon size={18} color={primary ? C.white : color} />
                  <Text
                    style={{
                      color: primary ? C.white : C.dark,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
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
                Job Details
              </Text>
              <View style={{ gap: 10 }}>
                {[
                  {
                    icon: FileText,
                    label: "Service",
                    value: `${jobData.category} – ${jobData.subcategory}`,
                  },
                  {
                    icon: MapPin,
                    label: "Location",
                    value: jobData.location.address,
                  },
                  {
                    icon: Calendar,
                    label: "Date",
                    value: `${jobData.date}, ${jobData.time}`,
                  },
                  { icon: Clock, label: "Duration", value: jobData.duration },
                  {
                    icon: Navigation,
                    label: "Distance",
                    value: `${jobData.distance} (${jobData.estimatedTime})`,
                  },
                ].map(({ icon: Icon, label, value }) => (
                  <View key={label} style={{ flexDirection: "row", gap: 10 }}>
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 8,
                        backgroundColor: C.white,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={14} color={C.orange} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          color: C.text2,
                          fontSize: 11,
                          fontWeight: "600",
                        }}
                      >
                        {label}
                      </Text>
                      <Text
                        style={{
                          color: C.dark,
                          fontSize: 13,
                          fontWeight: "700",
                          marginTop: 1,
                        }}
                      >
                        {value}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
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
                  marginBottom: 10,
                }}
              >
                Work Items
              </Text>
              {(jobData.items || ["Service work"]).map((item, i) => (
                <View
                  key={i}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 6,
                  }}
                >
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 6,
                      backgroundColor: C.orange + '15',
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{ color: C.orange, fontSize: 10, fontWeight: "900" }}
                    >
                      {i + 1}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: C.dark,
                      fontSize: 13,
                      fontWeight: "600",
                      flex: 1,
                    }}
                  >
                    {item}
                  </Text>
                </View>
              ))}
            </View>

            {jobData.instructions && (
              <View
                style={{
                  backgroundColor: "#FFFBEB",
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 12,
                  borderWidth: 1,
                  borderColor: "#FDE68A",
                }}
              >
                <Text
                  style={{
                    color: "#92400E",
                    fontSize: 12,
                    fontWeight: "800",
                    marginBottom: 4,
                  }}
                >
                  📝 Customer Instructions
                </Text>
                <Text style={{ color: "#78350F", fontSize: 12, lineHeight: 18 }}>
                  {jobData.instructions}
                </Text>
              </View>
            )}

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
                  marginBottom: 12,
                }}
              >
                Earnings Breakdown
              </Text>
              {[
                { label: "Job Price", value: formatCurrency(jobData.price), bold: false },
                {
                  label: "Platform Fee (10%)",
                  value: `-${formatCurrency(platformFee)}`,
                  bold: false,
                  red: true,
                },
                {
                  label: "You Receive",
                  value: formatCurrency(workerEarnings),
                  bold: true,
                },
              ].map((row) => (
                <View
                  key={row.label}
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    marginBottom: row.bold ? 0 : 8,
                    paddingTop: row.bold ? 10 : 0,
                    borderTopWidth: row.bold ? 1 : 0,
                    borderTopColor: C.border,
                  }}
                >
                  <Text
                    style={{
                      color: row.bold ? C.dark : C.text2,
                      fontSize: 13,
                      fontWeight: row.bold ? "800" : "600",
                    }}
                  >
                    {row.label}
                  </Text>
                  <Text
                    style={{
                      color: row.red ? C.error : row.bold ? C.success : C.dark,
                      fontSize: row.bold ? 17 : 13,
                      fontWeight: row.bold ? "900" : "600",
                    }}
                  >
                    {row.value}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>

        <View
          style={{
            paddingTop: 12,
            paddingHorizontal: 16,
            paddingBottom: insets.bottom + 12,
            backgroundColor: "#FFFFFF",
            borderTopWidth: 1,
            borderTopColor: "#E5E7EB",
            flexDirection: "row",
            gap: 10,
          }}
        >
          <TouchableOpacity
            onPress={handleReject}
            disabled={isAccepting}
            style={{
              flex: 1,
              height: 48,
              borderRadius: 14,
              borderWidth: 2,
              borderColor: C.border,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 6,
            }}
          >
            <X size={18} color={C.text2} />
            <Text style={{ color: C.text2, fontSize: 14, fontWeight: "700" }}>
              Decline
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleAccept}
            disabled={isAccepting}
            style={{
              flex: 2,
              height: 48,
              borderRadius: 14,
              backgroundColor: isAccepting ? "#D1D5DB" : C.orange,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: isAccepting ? 0 : 0.3,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: isAccepting ? 0 : 6,
            }}
          >
            {isAccepting ? (
              <ActivityIndicator color={C.white} size="small" />
            ) : (
              <>
                <Zap size={18} color={C.white} />
                <Text style={{ color: C.white, fontSize: 15, fontWeight: "800" }}>
                  Accept Job
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
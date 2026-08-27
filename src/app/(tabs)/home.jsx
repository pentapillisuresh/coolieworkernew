import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Dimensions,
  Image,
  StatusBar,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  MapPin,
  Star,
  Zap,
  ChevronRight,
  Shield,
  Users,
  Clock,
  TrendingUp,
  Briefcase,
  Calendar,
  Award,
  CheckCircle,
  X,
  Wallet,
  GraduationCap,
  Headphones,
  Wifi,
  WifiOff,
  CircleUser,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import useAppStore from "@/store/useAppStore";
import jobService from "@/services/jobService";
import workerService from "@/services/workerService";
import earningsService from "@/services/earningsService";
import notificationService from "@/services/notificationService";
import { useSocket } from "@/hooks/useSocket";

const { width, height } = Dimensions.get("window");
const C = {
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  warning: "#F59E0B",
  dark: "#1A1A2E",
};

function StatCard({ label, value, sub, color, icon: Icon }) {
  return (
    <View
      style={{
        width: (width - 56) / 2,
        backgroundColor: C.white,
        borderRadius: 16,
        padding: 14,
        borderWidth: 1,
        borderColor: C.border,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
      }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          backgroundColor: color + '15',
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 6,
        }}
      >
        <Icon size={16} color={color || C.dark} />
      </View>
      <Text
        style={{
          color: color || C.dark,
          fontSize: 20,
          fontWeight: "900",
        }}
      >
        {value}
      </Text>
      <Text
        style={{ color: C.dark, fontSize: 12, fontWeight: "700", marginTop: 2 }}
      >
        {label}
      </Text>
      {sub && (
        <Text style={{ color: C.text2, fontSize: 10, marginTop: 1 }}>
          {sub}
        </Text>
      )}
    </View>
  );
}

function QuickAction({ icon: Icon, label, sub, onPress, color, primary }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        flex: 1,
        alignItems: "center",
        backgroundColor: primary ? C.orange : C.white,
        borderRadius: 14,
        paddingVertical: 14,
        paddingHorizontal: 8,
        borderWidth: primary ? 0 : 1,
        borderColor: C.border,
        shadowColor: "#000",
        shadowOpacity: primary ? 0.2 : 0.02,
        shadowRadius: primary ? 12 : 4,
        shadowOffset: { width: 0, height: primary ? 6 : 2 },
        elevation: primary ? 8 : 1,
        minHeight: 70,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: primary ? "rgba(255,255,255,0.2)" : color + '15',
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 4,
        }}
      >
        <Icon size={20} color={primary ? C.white : color} />
      </View>
      <Text
        style={{
          color: primary ? C.white : C.dark,
          fontSize: 12,
          fontWeight: "700",
        }}
      >
        {label}
      </Text>
      {sub && (
        <Text
          style={{
            color: primary ? "rgba(255,255,255,0.7)" : C.text2,
            fontSize: 9,
            fontWeight: "400",
            textAlign: "center",
            marginTop: 1,
          }}
        >
          {sub}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { 
    user, 
    worker, 
    isOnline, 
    toggleOnline, 
    unreadNotifications,
    fetchUnreadCount,
    updateWallet,
    setActiveJob,
  } = useAppStore();
  const { isConnected, joinBookingRoom } = useSocket();
  
  const [pendingJobs, setPendingJobs] = useState([]);
  const [acceptedJobs, setAcceptedJobs] = useState([]);
  const [rejectedJobs, setRejectedJobs] = useState([]);
  const [stats, setStats] = useState({
    totalEarned: 0,
    totalJobs: 0,
    rating: 0,
    todayJobs: 0,
    todayEarnings: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
    fetchUnreadCount();
    
    // Set up interval to refresh data
    const interval = setInterval(() => {
      if (isOnline) {
        loadPendingJobs();
      }
    }, 30000); // Every 30 seconds
    
    return () => clearInterval(interval);
  }, [isOnline]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      await Promise.all([
        loadPendingJobs(),
        loadStats(),
      ]);
    } catch (error) {
      console.error("Load data error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPendingJobs = async () => {
    try {
      if (!isOnline) {
        setPendingJobs([]);
        return;
      }
      
      const result = await jobService.getMyJobs({ 
        status: 'assigned',
        limit: 20,
      });
      
      // Filter out accepted and rejected jobs
      const filtered = (result?.items || []).filter(
        job => !acceptedJobs.includes(job.id) && !rejectedJobs.includes(job.id)
      );
      
      setPendingJobs(filtered);
    } catch (error) {
      console.error("Load pending jobs error:", error);
    }
  };

  const loadStats = async () => {
    try {
      // Get worker stats
      const statsData = await workerService.getStats();
      setStats({
        totalEarned: statsData?.totalEarned || 0,
        totalJobs: statsData?.totalJobs || 0,
        rating: statsData?.rating || 0,
        todayJobs: statsData?.todayJobs || 0,
        todayEarnings: statsData?.todayEarnings || 0,
      });
    } catch (error) {
      console.error("Load stats error:", error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const handleToggleOnline = async () => {
    try {
      await toggleOnline();
      if (!isOnline) {
        // If going online, refresh jobs
        await loadPendingJobs();
      }
    } catch (error) {
      Alert.alert("Error", "Failed to toggle online status. Please try again.");
    }
  };

  const handleAccept = async (jobId) => {
    try {
      await jobService.acceptJob(jobId);
      setAcceptedJobs(prev => [...prev, jobId]);
      setActiveJob(jobId);
      
      // Join booking room for real-time updates
      const job = pendingJobs.find(j => j.id === jobId);
      if (job?.bookingId) {
        joinBookingRoom(job.bookingId);
      }
      
      router.push('/job/waiting');
    } catch (error) {
      console.error("Accept job error:", error);
      Alert.alert("Error", "Failed to accept job. Please try again.");
    }
  };

  const handleReject = (jobId) => {
    setRejectedJobs(prev => [...prev, jobId]);
    // Remove from pending list
    setPendingJobs(prev => prev.filter(job => job.id !== jobId));
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good Morning";
    if (h < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const formatCurrency = (amount) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  // Map API job to UI format
  const mapJobToUI = (job) => {
    return {
      id: job.id,
      customer: {
        name: job.Booking?.User?.name || "Customer",
        phone: job.Booking?.User?.mobile || "",
        avatar: job.Booking?.User?.name?.charAt(0) || "C",
        rating: job.Booking?.User?.rating || 4.5,
        totalJobs: job.Booking?.User?.totalJobs || 0,
      },
      category: job.Booking?.Service?.Category?.name || "Service",
      subcategory: job.Booking?.Service?.name || "",
      status: job.status || "pending",
      location: {
        address: job.Booking?.address || "",
        shortAddress: job.Booking?.address?.split(',')[0] || "Location",
        lat: job.Booking?.latitude || 0,
        lng: job.Booking?.longitude || 0,
      },
      distance: job.distance || "2.5 km",
      estimatedTime: job.estimatedTime || "15 min",
      price: job.Booking?.totalAmount || 0,
      date: job.Booking?.scheduledDate || "Today",
      time: job.Booking?.scheduledTime || "10:30 AM",
      duration: job.Booking?.Service?.duration || "2 hrs",
      instructions: job.Booking?.specialInstructions || "",
      items: job.Booking?.details?.items || [],
      postedAt: job.assignedAt ? new Date(job.assignedAt).toLocaleTimeString() : "Just now",
      bookingId: job.bookingId,
    };
  };

  const pendingJobsUI = pendingJobs.map(mapJobToUI);
  const newJobs = pendingJobsUI.filter(
    j => !acceptedJobs.includes(j.id) && !rejectedJobs.includes(j.id)
  );

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />
      
      {/* Header */}
      <View style={{ backgroundColor: C.white, paddingTop: insets.top }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            paddingHorizontal: 20,
            paddingBottom: 12,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <TouchableOpacity onPress={() => router.push("/(tabs)/profile")}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: C.orange,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2,
                  borderColor: C.orange + '30',
                }}
              >
                {user?.profilePhoto ? (
                  <Image
                    source={{ uri: user.profilePhoto }}
                    style={{ width: 44, height: 44, borderRadius: 22 }}
                  />
                ) : (
                  <Text style={{ fontSize: 20, color: C.white }}>
                    {user?.fullName?.charAt(0) || user?.name?.charAt(0) || "K"}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
            <View>
              <Text style={{ color: C.text2, fontSize: 12, fontWeight: "500" }}>
                {greeting()},
              </Text>
              <Text
                style={{
                  color: C.dark,
                  fontSize: 18,
                  fontWeight: "900",
                  marginTop: 1,
                }}
                numberOfLines={1}
              >
                {user?.fullName || user?.name || "Kooli Worker"}
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  marginTop: 2,
                }}
              >
                <View
                  style={{
                    backgroundColor: C.orange + "22",
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 16,
                  }}
                >
                  <Text
                    style={{
                      color: C.orange,
                      fontSize: 10,
                      fontWeight: "700",
                    }}
                  >
                    {worker?.profession || "Worker"}
                  </Text>
                </View>
                {worker?.isSupervisor && (
                  <View
                    style={{
                      backgroundColor: "rgba(59,130,246,0.15)",
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 16,
                    }}
                  >
                    <Text
                      style={{
                        color: "#3B82F6",
                        fontSize: 10,
                        fontWeight: "700",
                      }}
                    >
                      Supervisor
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
          
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <TouchableOpacity
              onPress={handleToggleOnline}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                backgroundColor: isOnline ? C.success + '15' : '#F3F4F6',
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: isOnline ? C.success : '#E5E7EB',
              }}
            >
              {isOnline ? (
                <Wifi size={14} color={C.success} />
              ) : (
                <WifiOff size={14} color="#9CA3AF" />
              )}
              <Text
                style={{
                  color: isOnline ? C.success : "#9CA3AF",
                  fontSize: 10,
                  fontWeight: "700",
                }}
              >
                {isOnline ? "Online" : "Offline"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push("/(tabs)/notifications")}
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: C.bg,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Bell size={22} color={C.dark} />
              {unreadNotifications > 0 && (
                <View
                  style={{
                    position: "absolute",
                    top: 4,
                    right: 4,
                    minWidth: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: C.orange,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 2,
                    borderColor: C.white,
                    paddingHorizontal: 4,
                  }}
                >
                  <Text style={{ color: C.white, fontSize: 10, fontWeight: "800" }}>
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
          <Image
            source={require("../../../assets/images/homebanner.png")}
            style={{
              width: width - 40,
              height: 120,
              borderRadius: 16,
            }}
            resizeMode="cover"
          />
        </View>
      </View>

      {/* Content */}
      <View
        style={{
          flex: 1,
          backgroundColor: C.bg,
          paddingTop: 4,
        }}
      >
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <View
            style={{
              flexDirection: "row",
              gap: 8,
              marginTop: 12,
            }}
          >
            <QuickAction
              icon={isOnline ? Wifi : WifiOff}
              label={isOnline ? "Go Online" : "Go Offline"}
              sub={isOnline ? "Start getting jobs" : "Stop getting jobs"}
              onPress={handleToggleOnline}
              color={isOnline ? C.success : C.text2}
              primary={isOnline}
            />
            <QuickAction
              icon={Wallet}
              label="Withdraw"
              sub="Transfer earnings"
              onPress={() => router.push("/(tabs)/earnings")}
              color={C.success}
            />
            <QuickAction
              icon={GraduationCap}
              label="Training"
              sub="Learn & grow"
              onPress={() => router.push("/training")}
              color={C.orange}
            />
            <QuickAction
              icon={Headphones}
              label="Support"
              sub="Help & support"
              onPress={() => router.push("/support")}
              color="#3B82F6"
            />
          </View>

          <TouchableOpacity
            style={{
              marginTop: 14,
              backgroundColor: C.dark,
              borderRadius: 16,
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <CircleUser size={16} color={C.orange} />
                <Text style={{ color: C.orange, fontSize: 11, fontWeight: "800" }}>
                  COMPLETE YOUR PROFILE
                </Text>
              </View>
              <Text style={{ color: C.white, fontSize: 14, fontWeight: "700", marginTop: 2 }}>
                Get more jobs & earn more!
              </Text>
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  borderWidth: 3,
                  borderColor: C.orange,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: C.white, fontSize: 14, fontWeight: "900" }}>
                  80%
                </Text>
              </View>
              <ChevronRight size={16} color={C.orange} />
            </View>
          </TouchableOpacity>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 10,
              marginVertical: 14,
            }}
          >
            <StatCard
              icon={Briefcase}
              label="Today's Jobs"
              value={stats.todayJobs?.toString() || "0"}
              sub="Accepted today"
              color={C.dark}
            />
            <StatCard
              icon={Calendar}
              label="Upcoming"
              value="3"
              sub="Next 7 days"
              color="#3B82F6"
            />
            <StatCard
              icon={Clock}
              label="Active Now"
              value={pendingJobs.filter(j => j.status === 'in-progress').length.toString()}
              sub="In progress"
              color={C.orange}
            />
            <StatCard
              icon={TrendingUp}
              label="Today's Earn"
              value={formatCurrency(stats.todayEarnings || 0)}
              sub={`+${formatCurrency(stats.totalEarned || 0)} total`}
              color={C.success}
            />
          </View>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <Text style={{ color: C.dark, fontSize: 16, fontWeight: "900" }}>
              This Month
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/earnings")}
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Text style={{ color: C.orange, fontSize: 12, fontWeight: "700" }}>
                View All
              </Text>
              <ChevronRight size={14} color={C.orange} />
            </TouchableOpacity>
          </View>

          {worker?.isSupervisor && (
            <TouchableOpacity
              onPress={() => router.push("/supervisor/team")}
              style={{
                backgroundColor: "#EFF6FF",
                borderRadius: 16,
                padding: 14,
                marginBottom: 16,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                borderWidth: 1,
                borderColor: "#BFDBFE",
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: "#DBEAFE",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Users size={22} color="#3B82F6" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{ color: "#1E40AF", fontSize: 14, fontWeight: "800" }}
                >
                  Manage My Team
                </Text>
                <Text style={{ color: "#3B82F6", fontSize: 12, marginTop: 2 }}>
                  {worker?.teamCount || 0} workers online • View projects & attendance
                </Text>
              </View>
              <ChevronRight size={18} color="#3B82F6" />
            </TouchableOpacity>
          )}

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 14,
            }}
          >
            <Text style={{ color: C.dark, fontSize: 17, fontWeight: "900" }}>
              New Requests
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/jobs")}
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Text
                style={{ color: C.orange, fontSize: 12, fontWeight: "700" }}
              >
                View All
              </Text>
              <ChevronRight size={14} color={C.orange} />
            </TouchableOpacity>
          </View>

          {isOnline ? (
            newJobs.length > 0 ? (
              newJobs.map((job) => (
                <View
                  key={job.id}
                  style={{
                    backgroundColor: C.white,
                    borderRadius: 18,
                    padding: 16,
                    marginBottom: 12,
                    borderWidth: 1,
                    borderColor: C.border,
                    shadowColor: "#000",
                    shadowOpacity: 0.04,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: 2,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      marginBottom: 10,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <View
                        style={{
                          flexDirection: "row",
                          gap: 4,
                          marginBottom: 6,
                        }}
                      >
                        <View
                          style={{
                            backgroundColor: "#DBEAFE",
                            paddingHorizontal: 8,
                            paddingVertical: 2,
                            borderRadius: 16,
                          }}
                        >
                          <Text
                            style={{
                              color: "#1E40AF",
                              fontSize: 10,
                              fontWeight: "800",
                            }}
                          >
                            {job.category}
                          </Text>
                        </View>
                        <View
                          style={{
                            backgroundColor: "#FEF3C7",
                            paddingHorizontal: 8,
                            paddingVertical: 2,
                            borderRadius: 16,
                          }}
                        >
                          <Text
                            style={{
                              color: "#92400E",
                              fontSize: 10,
                              fontWeight: "700",
                            }}
                          >
                            {job.time}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={{
                          color: C.dark,
                          fontSize: 17,
                          fontWeight: "900",
                        }}
                      >
                        {job.customer.name}
                      </Text>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 4,
                          marginTop: 2,
                        }}
                      >
                        <Star size={12} color="#F59E0B" fill="#F59E0B" />
                        <Text
                          style={{
                            color: C.text2,
                            fontSize: 11,
                            fontWeight: "600",
                          }}
                        >
                          {job.customer.rating} • {job.customer.totalJobs} jobs
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={{
                          color: C.success,
                          fontSize: 20,
                          fontWeight: "900",
                        }}
                      >
                        ₹{job.price}
                      </Text>
                      <Text style={{ color: C.text2, fontSize: 11 }}>
                        {job.duration}
                      </Text>
                      <Text
                        style={{ color: "#9CA3AF", fontSize: 10, marginTop: 1 }}
                      >
                        {job.postedAt}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: "#F4F6FA",
                      borderRadius: 10,
                      padding: 8,
                      marginBottom: 12,
                    }}
                  >
                    <MapPin size={14} color={C.orange} />
                    <Text
                      style={{
                        color: C.dark,
                        fontSize: 12,
                        fontWeight: "600",
                        flex: 1,
                        marginLeft: 6,
                      }}
                    >
                      {job.location.shortAddress}
                    </Text>
                    <View
                      style={{
                        backgroundColor: C.white,
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: C.border,
                      }}
                    >
                      <Text
                        style={{
                          color: C.dark,
                          fontSize: 11,
                          fontWeight: "700",
                        }}
                      >
                        📍 {job.distance}
                      </Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <TouchableOpacity
                      onPress={() => handleReject(job.id)}
                      style={{
                        flex: 1,
                        height: 42,
                        borderRadius: 12,
                        borderWidth: 2,
                        borderColor: C.border,
                        alignItems: "center",
                        justifyContent: "center",
                        flexDirection: "row",
                        gap: 4,
                      }}
                    >
                      <X size={16} color={C.text2} />
                      <Text
                        style={{
                          color: C.text2,
                          fontSize: 13,
                          fontWeight: "700",
                        }}
                      >
                        Decline
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleAccept(job.id)}
                      style={{
                        flex: 2,
                        height: 42,
                        borderRadius: 12,
                        backgroundColor: C.orange,
                        alignItems: "center",
                        justifyContent: "center",
                        flexDirection: "row",
                        gap: 6,
                        shadowColor: C.orange,
                        shadowOpacity: 0.3,
                        shadowRadius: 8,
                        shadowOffset: { width: 0, height: 4 },
                        elevation: 4,
                      }}
                    >
                      <Zap size={16} color={C.white} />
                      <Text
                        style={{
                          color: C.white,
                          fontSize: 14,
                          fontWeight: "800",
                        }}
                      >
                        Accept Job
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            ) : (
              <View
                style={{
                  backgroundColor: C.white,
                  borderRadius: 18,
                  padding: 28,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: C.border,
                }}
              >
                <View
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 30,
                    backgroundColor: "#DCFCE7",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 12,
                  }}
                >
                  <CheckCircle size={30} color={C.success} />
                </View>
                <Text
                  style={{
                    color: C.dark,
                    fontSize: 17,
                    fontWeight: "800",
                    textAlign: "center",
                  }}
                >
                  All caught up!
                </Text>
                <Text
                  style={{
                    color: C.text2,
                    fontSize: 13,
                    textAlign: "center",
                    marginTop: 6,
                  }}
                >
                  No pending requests right now. Stay online for new jobs!
                </Text>
              </View>
            )
          ) : (
            <View
              style={{
                backgroundColor: C.white,
                borderRadius: 18,
                padding: 28,
                alignItems: "center",
                borderStyle: "dashed",
                borderWidth: 2,
                borderColor: C.border,
              }}
            >
              <Zap size={40} color="#D1D5DB" />
              <Text
                style={{
                  color: C.dark,
                  fontSize: 17,
                  fontWeight: "800",
                  textAlign: "center",
                  marginTop: 12,
                }}
              >
                You're Offline
              </Text>
              <Text
                style={{
                  color: C.text2,
                  fontSize: 13,
                  textAlign: "center",
                  marginTop: 6,
                  lineHeight: 18,
                }}
              >
                Switch Online to start receiving job requests in your area.
              </Text>
              <TouchableOpacity
                onPress={handleToggleOnline}
                style={{
                  backgroundColor: C.orange,
                  paddingHorizontal: 24,
                  paddingVertical: 10,
                  borderRadius: 12,
                  marginTop: 16,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Zap size={16} color={C.white} />
                <Text
                  style={{ color: C.white, fontSize: 14, fontWeight: "800" }}
                >
                  Go Online Now
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View
            style={{
              marginTop: 16,
              backgroundColor: C.dark,
              borderRadius: 18,
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Award size={14} color={C.orange} />
                <Text
                  style={{
                    color: C.orange,
                    fontSize: 10,
                    fontWeight: "800",
                    letterSpacing: 1,
                  }}
                >
                  COOLIE CERTIFIED
                </Text>
              </View>
              <Text
                style={{
                  color: C.white,
                  fontSize: 15,
                  fontWeight: "900",
                  marginTop: 4,
                }}
              >
                {worker?.isVerified ? "Profile Verified!" : "Verification Pending"}
              </Text>
              <Text style={{ color: "#9CA3AF", fontSize: 11, marginTop: 2 }}>
                {worker?.isVerified 
                  ? `Complete ${Math.max(0, 5 - (worker.totalJobs || 0))} more jobs for Gold status → higher pay!`
                  : "Complete verification to start earning"}
              </Text>
            </View>
            
            <Image
              source={require("../../../assets/images/coolieverified.png")}
              style={{
                width: 100,
                height: 100,
              }}
              resizeMode="contain"
            />
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {View,Text,ScrollView,TouchableOpacity,FlatList,Dimensions,StatusBar,RefreshControl,ActivityIndicator} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {MapPin,Clock,Calendar,ChevronRight,Star,ClipboardList,Bell,CheckCircle,Zap,Navigation,XCircle,Truck,UserCheck} from "lucide-react-native";
import { useRouter,useFocusEffect } from "expo-router";
import jobService from "@/services/jobService";

const { width, height } = Dimensions.get("window");

const C = {
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  warning: "#F59E0B",
  error: "#EF4444",
  dark: "#1A1A2E",
  purple: "#8B5CF6",
  blue: "#2563EB",
};

// ─── Tabs (one per status + cancelled) ─────────────────────────
const TABS = [
  { id: "assigned", label: "New", icon: Bell },
  { id: "accepted", label: "Accepted", icon: UserCheck },
  { id: "on-the-way", label: "On Way", icon: Navigation },
  { id: "arrived", label: "Arrived", icon: MapPin },
  { id: "in-progress", label: "Working", icon: Zap },
  { id: "completed", label: "Done", icon: CheckCircle },
  { id: "cancelled", label: "Cancelled", icon: XCircle },
];

// ─── Status Config (matches backend enum) ──────────────────────
const STATUS_CONFIG = {
  pending: {
    color: "#6B7280",
    bg: "#F3F4F6",
    label: "Pending",
    border: "#D1D5DB",
  },
  assigned: {
    color: C.warning,
    bg: "#FEF3C7",
    label: "New Request",
    border: "#FDE68A",
  },
  accepted: {
    color: C.blue,
    bg: "#DBEAFE",
    label: "Accepted",
    border: "#93C5FD",
  },
  "on-the-way": {
    color: C.purple,
    bg: "#EDE9FE",
    label: "On the Way",
    border: "#C4B5FD",
  },
  arrived: {
    color: C.warning,
    bg: "#FEF3C7",
    label: "Arrived",
    border: "#FDE68A",
  },
  "in-progress": {
    color: C.orange,
    bg: "#FFF7F4",
    label: "In Progress",
    border: "#FFD0BE",
  },
  completed: {
    color: C.success,
    bg: "#DCFCE7",
    label: "Completed",
    border: "#86EFAC",
  },
  cancelled: {
    color: C.error,
    bg: "#FEE2E2",
    label: "Cancelled",
    border: "#FCA5A5",
  },
};

// ─── JobCard ───────────────────────────────────────────────────
function JobCard({ job, onPress }) {
  const sc = STATUS_CONFIG[job.status] || STATUS_CONFIG.assigned;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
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
      {/* Header row */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 10,
        }}
      >
        <View style={{ flex: 1 }}>
          <View
            style={{
              flexDirection: "row",
              gap: 4,
              marginBottom: 4,
              flexWrap: "wrap",
            }}
          >
            <View
              style={{
                backgroundColor: sc.bg,
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: sc.border,
              }}
            >
              <Text
                style={{
                  color: sc.color,
                  fontSize: 10,
                  fontWeight: "800",
                  textTransform: "uppercase",
                }}
              >
                {sc.label}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: "#F4F6FA",
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 16,
              }}
            >
              <Text
                style={{
                  color: C.text2,
                  fontSize: 10,
                  fontWeight: "700",
                }}
              >
                {job.category}
              </Text>
            </View>
          </View>
          <Text
            style={{ color: C.dark, fontSize: 16, fontWeight: "900" }}
          >
            {job.customerName || "Customer"}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              marginTop: 2,
            }}
          >
            <Star size={11} color={C.warning} fill={C.warning} />
            <Text style={{ color: C.text2, fontSize: 11 }}>
              {job.rating || 4.5} •{" "}
              {job.subcategory || job.serviceName || "Service"}
            </Text>
          </View>
        </View>

        <View style={{ alignItems: "flex-end" }}>
          <Text
            style={{ color: C.success, fontSize: 18, fontWeight: "900" }}
          >
            ₹{job.price || 0}
          </Text>
          <Text style={{ color: C.text2, fontSize: 11 }}>
            {job.duration || "2 hrs"}
          </Text>
        </View>
      </View>

      {/* Location + meta */}
      <View
        style={{
          backgroundColor: "#F4F6FA",
          borderRadius: 10,
          padding: 8,
          gap: 4,
        }}
      >
        <View
          style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
        >
          <MapPin size={13} color={C.orange} />
          <Text
            style={{
              color: C.dark,
              fontSize: 12,
              fontWeight: "600",
              flex: 1,
            }}
            numberOfLines={1}
          >
            {job.address || "Location"}
          </Text>
          <Text style={{ color: C.text2, fontSize: 11 }}>
            📍 {job.distance || "2.5 km"}
          </Text>
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View
            style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
          >
            <Calendar size={12} color={C.text2} />
            <Text
              style={{
                color: C.text2,
                fontSize: 11,
                fontWeight: "600",
              }}
            >
              {job.scheduledDate || "Today"}
            </Text>
          </View>
          <View
            style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
          >
            <Clock size={12} color={C.text2} />
            <Text
              style={{
                color: C.text2,
                fontSize: 11,
                fontWeight: "600",
              }}
            >
              {job.scheduledTime || "10:30 AM"}
            </Text>
          </View>
        </View>
      </View>

      {/* Footer for completed/cancelled */}
      {(job.completedAt || job.cancelledAt) && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            marginTop: 8,
          }}
        >
          <Text style={{ color: C.text2, fontSize: 11 }}>
            {job.completedAt
              ? `Completed at ${job.completedAt}`
              : `Cancelled at ${job.cancelledAt}`}
          </Text>
          {job.workerRating && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 3,
                backgroundColor: "#FEF3C7",
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 16,
                marginLeft: "auto",
              }}
            >
              <Star size={10} color={C.warning} fill={C.warning} />
              <Text
                style={{
                  color: "#92400E",
                  fontSize: 11,
                  fontWeight: "700",
                }}
              >
                {job.workerRating}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* CTA */}
      <TouchableOpacity
        onPress={onPress}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 4,
          marginTop: 8,
        }}
      >
        <Text
          style={{ color: C.orange, fontSize: 12, fontWeight: "700" }}
        >
          View Details
        </Text>
        <ChevronRight size={14} color={C.orange} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// ─── Main Screen ───────────────────────────────────────────────
export default function JobsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("assigned");
  const [allJobs, setAllJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ─── Fetch all jobs once ──────────────────────────────
  const loadJobs = useCallback(async () => {
    try {
      const result = await jobService.getMyJobs({ limit: 200 });
      const jobsData =
        result?.items ||
        result?.data?.items ||
        (Array.isArray(result) ? result : []);
      setAllJobs(Array.isArray(jobsData) ? jobsData : []);
    } catch (error) {
      console.error("Load jobs error:", error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const run = async () => {
        if (!active) return;
        await loadJobs();
      };
      run();

      return () => {
        active = false;
      };
    }, [loadJobs]),
  );
  
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadJobs();
  }, [loadJobs]);

  const handleJobPress = (jobId) => {
    router.push(`/job/${jobId}`);
  };

  // ─── Map API job → UI ─────────────────────────────────
  const mapJobToUI = useCallback((job) => {
    return {
      id: job.id,
      customerName: job.Booking?.User?.name || "Customer",
      category: job.Booking?.Service?.Category?.name || "Service",
      subcategory: job.Booking?.Service?.name || "",
      serviceName: job.Booking?.Service?.name || "",
      status: job.status || "pending",
      address: job.Booking?.address || "Location",
      distance: job.distance || null,
      price: parseFloat(job.Booking?.totalAmount || 0).toFixed(0),
      scheduledDate: job.Booking?.scheduledDate || "Today",
      scheduledTime: job.Booking?.scheduledTime?.slice(0, 5) || "10:30",
      duration: job.Booking?.Service?.duration
        ? `${job.Booking.Service.duration} min`
        : "60 min",
      rating: job.Booking?.User?.rating || 4.5,
      workerRating: job.rating || null,
      completedAt: job.completedAt
        ? new Date(job.completedAt).toLocaleDateString()
        : null,
      cancelledAt: job.cancelledAt
        ? new Date(job.cancelledAt).toLocaleDateString()
        : null,
      bookingId: job.bookingId,
    };
  }, []);

  // ─── Derive counts + filtered jobs ────────────────────
  const { jobsByStatus, counts } = useMemo(() => {
    const grouped = {};
    const countMap = {};

    TABS.forEach((tab) => {
      grouped[tab.id] = [];
      countMap[tab.id] = 0;
    });

    allJobs.forEach((job) => {
      const status = job.status || "pending";
      const uiJob = mapJobToUI(job);

      // Only group by recognized statuses
      if (grouped[status]) {
        grouped[status].push(uiJob);
        countMap[status]++;
      }
    });

    return { jobsByStatus: grouped, counts: countMap };
  }, [allJobs, mapJobToUI]);

  const filteredJobs = jobsByStatus[activeTab] || [];

  // ─── Initial loading state ────────────────────────────
  if (isLoading && !refreshing) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: C.bg,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>
          Loading jobs...
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />

      {/* Header */}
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
        <View style={{ marginBottom: 12 }}>
          <Text
            style={{
              color: "rgba(255,255,255,0.8)",
              fontSize: 11,
              fontWeight: "600",
              letterSpacing: 1,
            }}
          >
            WORK HISTORY
          </Text>
          <Text
            style={{
              color: C.white,
              fontSize: 24,
              fontWeight: "900",
              marginTop: 2,
            }}
          >
            My Jobs
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          style={{ flexGrow: 0 }}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            const count = counts[tab.id] || 0;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 20,
                  backgroundColor: isActive
                    ? C.white
                    : "rgba(255,255,255,0.2)",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  borderWidth: 1,
                  borderColor: isActive ? C.white : "transparent",
                }}
              >
                <Icon
                  size={14}
                  color={isActive ? C.orange : C.white}
                />
                <Text
                  style={{
                    color: isActive ? C.orange : C.white,
                    fontSize: 13,
                    fontWeight: "700",
                  }}
                >
                  {tab.label}
                </Text>
                {count > 0 && (
                  <View
                    style={{
                      backgroundColor: isActive
                        ? C.orange
                        : "rgba(255,255,255,0.25)",
                      borderRadius: 10,
                      minWidth: 18,
                      height: 18,
                      alignItems: "center",
                      justifyContent: "center",
                      paddingHorizontal: 4,
                    }}
                  >
                    <Text
                      style={{
                        color: C.white,
                        fontSize: 10,
                        fontWeight: "900",
                      }}
                    >
                      {count > 99 ? "99+" : count}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Content */}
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
            overflow: "hidden",
          }}
        >
          {filteredJobs.length === 0 ? (
            <View
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                padding: 40,
              }}
            >
              <View
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 30,
                  backgroundColor: "#F4F6FA",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                }}
              >
                <ClipboardList size={28} color="#D1D5DB" />
              </View>
              <Text
                style={{
                  color: C.dark,
                  fontSize: 18,
                  fontWeight: "800",
                  textAlign: "center",
                }}
              >
                No {TABS.find((t) => t.id === activeTab)?.label} Jobs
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
                {getEmptyMessage(activeTab)}
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredJobs}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={{
                padding: 14,
                paddingBottom: 20,
                flexGrow: 1,
              }}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                />
              }
              renderItem={({ item }) => (
                <JobCard
                  job={item}
                  onPress={() => handleJobPress(item.id)}
                />
              )}
            />
          )}
        </View>
      </View>
    </View>
  );
}

// ─── Empty-state messages per tab ─────────────────────────────
function getEmptyMessage(status) {
  switch (status) {
    case "assigned":
      return "Stay online to receive new job requests!";
    case "accepted":
      return "Jobs you've accepted but haven't started yet will appear here.";
    case "on-the-way":
      return "Jobs where you're traveling to the customer.";
    case "arrived":
      return "Jobs where you've reached the location.";
    case "in-progress":
      return "Jobs you're currently working on.";
    case "completed":
      return "Your completed jobs will appear here.";
    case "cancelled":
      return "Cancelled or declined jobs will appear here.";
    default:
      return "No jobs in this category.";
  }
}
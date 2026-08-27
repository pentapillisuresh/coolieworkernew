import { View, Text, ScrollView, TouchableOpacity, Dimensions, StatusBar, ActivityIndicator, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { useState, useEffect } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  MapPin,
  Users,
  Calendar,
  ChevronRight,
  Plus,
  Briefcase,
  TrendingUp,
  Clock,
} from "lucide-react-native";
import bookingService from "@/services/bookingService";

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

const STATUS_CONFIG = {
  active: { color: C.success, bg: "#DCFCE7", label: "Active" },
  upcoming: { color: "#3B82F6", bg: "#DBEAFE", label: "Upcoming" },
  completed: { color: C.text2, bg: "#F3F4F6", label: "Completed" },
  pending: { color: C.warning, bg: "#FEF3C7", label: "Pending" },
  "in-progress": { color: C.orange, bg: "#FFF7F4", label: "In Progress" },
};

function ProjectCard({ project, onPress }) {
  const sc = STATUS_CONFIG[project.status] || STATUS_CONFIG.pending;
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        backgroundColor: C.white,
        borderRadius: 14,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: C.border,
        shadowColor: "#000",
        shadowOpacity: 0.02,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 10,
        }}
      >
        <View style={{ flex: 1 }}>
          <View
            style={{
              backgroundColor: sc.bg,
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 16,
              alignSelf: "flex-start",
              marginBottom: 4,
            }}
          >
            <Text style={{ color: sc.color, fontSize: 9, fontWeight: "800" }}>
              {sc.label}
            </Text>
          </View>
          <Text style={{ color: C.dark, fontSize: 15, fontWeight: "900" }}>
            {project.serviceName || "Project"}
          </Text>
          <Text style={{ color: C.text2, fontSize: 12, marginTop: 1 }}>
            {project.customerName || "Customer"}
          </Text>
        </View>
        <Text style={{ color: C.success, fontSize: 14, fontWeight: "800" }}>
          ₹{project.totalAmount || 0}
        </Text>
      </View>

      <View style={{ gap: 6, marginBottom: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <MapPin size={12} color={C.orange} />
          <Text style={{ color: C.dark, fontSize: 12, fontWeight: "500" }}>
            {project.address || "Location"}
          </Text>
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Calendar size={11} color={C.text2} />
            <Text style={{ color: C.text2, fontSize: 11 }}>
              {project.scheduledDate || "N/A"}
            </Text>
          </View>
        </View>
      </View>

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
        <Text style={{ color: C.orange, fontSize: 12, fontWeight: "700" }}>
          View Details
        </Text>
        <ChevronRight size={14} color={C.orange} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

export default function ProjectsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    active: 0,
    upcoming: 0,
    totalValue: 0,
  });

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setIsLoading(true);
    try {
      // Get all bookings with status
      const result = await bookingService.getAllBookings({ limit: 50 });
      const items = result?.items || [];
      setProjects(items);

      // Calculate stats
      const active = items.filter(b => b.status === 'in-progress' || b.status === 'accepted').length;
      const upcoming = items.filter(b => b.status === 'pending').length;
      const totalValue = items.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

      setStats({ active, upcoming, totalValue });
    } catch (error) {
      console.error("Load projects error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProjects();
    setRefreshing(false);
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading projects...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />
      
      <View
        style={{
          backgroundColor: C.orange,
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 16,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: "rgba(255,255,255,0.15)",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 6,
          }}
        >
          <ArrowLeft size={18} color={C.white} />
        </TouchableOpacity>

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: "rgba(255,255,255,0.15)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Briefcase size={20} color={C.white} />
            </View>
            <View>
              <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 10, fontWeight: "600" }}>
                SUPERVISOR
              </Text>
              <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>
                Projects
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: "rgba(255,255,255,0.15)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Plus size={18} color={C.white} />
          </TouchableOpacity>
        </View>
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
            flex: 1,
            backgroundColor: C.white,
            borderRadius: 20,
            shadowColor: "#000",
            shadowOpacity: 0.06,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 4 },
            elevation: 8,
            padding: 14,
            overflow: 'hidden',
          }}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          >
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
              {[
                { label: "Active", value: stats.active.toString(), color: C.success, icon: TrendingUp },
                { label: "Upcoming", value: stats.upcoming.toString(), color: "#3B82F6", icon: Clock },
                { label: "Total Value", value: `₹${stats.totalValue.toLocaleString()}`, color: C.orange, icon: Briefcase },
              ].map((s) => (
                <View
                  key={s.label}
                  style={{
                    flex: 1,
                    backgroundColor: C.bg,
                    borderRadius: 12,
                    padding: 10,
                    alignItems: "center",
                  }}
                >
                  <s.icon size={14} color={s.color} />
                  <Text
                    style={{ color: s.color, fontSize: 16, fontWeight: "900", marginTop: 2 }}
                  >
                    {s.value}
                  </Text>
                  <Text
                    style={{
                      color: C.text2,
                      fontSize: 9,
                      fontWeight: "600",
                      marginTop: 1,
                    }}
                  >
                    {s.label}
                  </Text>
                </View>
              ))}
            </View>

            {projects.length === 0 ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: C.text2 }}>No projects yet</Text>
              </View>
            ) : (
              projects.map((p) => (
                <ProjectCard
                  key={p.id}
                  project={p}
                  onPress={() => router.push(`/job/${p.id}`)}
                />
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </View>
  );
}
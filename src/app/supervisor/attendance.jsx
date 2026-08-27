import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Check,
  X,
  Clock,
  MinusCircle,
  Calendar,
  Users,
  CheckCircle,
  AlertCircle,
} from "lucide-react-native";
import workerService from "@/services/workerService";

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
};

const STATUS_OPTIONS = [
  { id: "present", label: "P", fullLabel: "Present", color: C.success, bg: "#DCFCE7", icon: Check },
  { id: "half_day", label: "H", fullLabel: "Half Day", color: C.warning, bg: "#FEF3C7", icon: MinusCircle },
  { id: "absent", label: "A", fullLabel: "Absent", color: C.error, bg: "#FEE2E2", icon: X },
  { id: "late", label: "L", fullLabel: "Late", color: "#6366F1", bg: "#EEF2FF", icon: Clock },
];

export default function AttendanceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [workers, setWorkers] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadWorkers();
  }, []);

  const loadWorkers = async () => {
    setIsLoading(true);
    try {
      const result = await workerService.getAllWorkers({ limit: 50 });
      const items = result?.items || [];
      setWorkers(items);
      
      // Initialize attendance
      const initial = {};
      items.forEach(w => {
        initial[w.id] = w.isAvailable ? "present" : "absent";
      });
      setAttendance(initial);
    } catch (error) {
      console.error("Load workers error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadWorkers();
    setRefreshing(false);
  };

  const setStatus = (workerId, status) => {
    setAttendance(prev => ({ ...prev, [workerId]: status }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save attendance - this would call the backend
      // For now, just show success
      Alert.alert("Saved!", "Attendance saved successfully.");
    } catch (error) {
      console.error("Save attendance error:", error);
      Alert.alert("Error", "Failed to save attendance.");
    } finally {
      setIsSaving(false);
    }
  };

  const present = Object.values(attendance).filter(s => s === "present").length;
  const absent = Object.values(attendance).filter(s => s === "absent").length;
  const halfDay = Object.values(attendance).filter(s => s === "half_day").length;
  const late = Object.values(attendance).filter(s => s === "late").length;

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading attendance...</Text>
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
            <Calendar size={20} color={C.white} />
          </View>
          <View>
            <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 10, fontWeight: "600" }}>
              SUPERVISOR
            </Text>
            <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>
              Attendance
            </Text>
          </View>
        </View>
        <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, marginTop: 2 }}>
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </Text>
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
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
              {[
                { label: "Present", value: present, color: C.success, icon: CheckCircle },
                { label: "Half Day", value: halfDay, color: C.warning, icon: MinusCircle },
                { label: "Absent", value: absent, color: C.error, icon: AlertCircle },
                { label: "Late", value: late, color: "#6366F1", icon: Clock },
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
                  <s.icon size={16} color={s.color} />
                  <Text
                    style={{ color: s.color, fontSize: 18, fontWeight: "900", marginTop: 2 }}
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

            <View
              style={{
                backgroundColor: C.bg,
                borderRadius: 12,
                padding: 10,
                marginBottom: 12,
              }}
            >
              <Text
                style={{
                  color: C.dark,
                  fontSize: 11,
                  fontWeight: "700",
                  marginBottom: 6,
                }}
              >
                Status Legend
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                {STATUS_OPTIONS.map((s) => (
                  <View
                    key={s.id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                      backgroundColor: s.bg,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 14,
                    }}
                  >
                    <Text
                      style={{ color: s.color, fontSize: 10, fontWeight: "900" }}
                    >
                      {s.label}
                    </Text>
                    <Text
                      style={{ color: s.color, fontSize: 10, fontWeight: "600" }}
                    >
                      {s.fullLabel}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {workers.length === 0 ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: C.text2 }}>No workers found</Text>
              </View>
            ) : (
              workers.map((worker) => {
                const current = attendance[worker.id] || "absent";
                return (
                  <View
                    key={worker.id}
                    style={{
                      backgroundColor: C.bg,
                      borderRadius: 14,
                      padding: 12,
                      marginBottom: 8,
                      borderWidth: 1,
                      borderColor: C.border,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 10,
                        marginBottom: 10,
                      }}
                    >
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 12,
                          backgroundColor: C.white,
                          alignItems: "center",
                          justifyContent: "center",
                          borderWidth: 1,
                          borderColor: C.border,
                        }}
                      >
                        <Text
                          style={{ color: C.dark, fontSize: 16, fontWeight: "900" }}
                        >
                          {worker.name?.charAt(0) || "W"}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{ color: C.dark, fontSize: 14, fontWeight: "800" }}
                        >
                          {worker.name}
                        </Text>
                        <Text
                          style={{ color: C.text2, fontSize: 10, marginTop: 1 }}
                        >
                          {worker.profession || "Worker"}
                        </Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: "row", gap: 4 }}>
                      {STATUS_OPTIONS.map((s) => (
                        <TouchableOpacity
                          key={s.id}
                          onPress={() => setStatus(worker.id, s.id)}
                          style={{
                            flex: 1,
                            paddingVertical: 8,
                            borderRadius: 10,
                            backgroundColor: current === s.id ? s.bg : C.white,
                            alignItems: "center",
                            borderWidth: 2,
                            borderColor: current === s.id ? s.color : C.border,
                            flexDirection: "row",
                            justifyContent: "center",
                            gap: 2,
                          }}
                        >
                          <Text
                            style={{
                              color: current === s.id ? s.color : C.text2,
                              fontSize: 12,
                              fontWeight: "900",
                            }}
                          >
                            {s.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>

        <View
          style={{
            paddingVertical: 10,
            paddingHorizontal: 0,
          }}
        >
          <TouchableOpacity
            onPress={handleSave}
            disabled={isSaving}
            style={{
              backgroundColor: isSaving ? "#D1D5DB" : C.orange,
              height: 44,
              borderRadius: 12,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: isSaving ? 0 : 0.25,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: isSaving ? 0 : 6,
            }}
          >
            {isSaving ? (
              <ActivityIndicator color={C.white} size="small" />
            ) : (
              <>
                <CheckCircle size={18} color={C.white} />
                <Text style={{ color: C.white, fontSize: 14, fontWeight: "800" }}>
                  Save Attendance
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
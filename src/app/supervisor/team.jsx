import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  StatusBar,
  Modal,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  UserPlus,
  Phone,
  Star,
  ChevronRight,
  Trash2,
  Users,
  UserCheck,
  Calendar,
  Wallet,
  Briefcase,
  Mail,
  X,
  User,
  Briefcase as BriefcaseIcon,
} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import workerService from "@/services/workerService";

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

function WorkerCard({ worker, onRemove }) {
  return (
    <View
      style={{
        backgroundColor: C.white,
        borderRadius: 14,
        padding: 12,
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
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 14,
            backgroundColor: worker.isAvailable ? "#DCFCE7" : "#F3F4F6",
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 2,
            borderColor: worker.isAvailable ? C.success : "#E5E7EB",
          }}
        >
          <Text style={{ color: C.dark, fontSize: 16, fontWeight: "900" }}>
            {worker.name?.charAt(0) || "W"}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={{ color: C.dark, fontSize: 14, fontWeight: "800" }}>
              {worker.name}
            </Text>
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: worker.isAvailable ? C.success : "#9CA3AF",
              }}
            />
            <Text
              style={{
                color: worker.isAvailable ? C.success : "#9CA3AF",
                fontSize: 9,
                fontWeight: "700",
                textTransform: "capitalize",
              }}
            >
              {worker.isAvailable ? "Online" : "Offline"}
            </Text>
          </View>
          <Text style={{ color: C.text2, fontSize: 11, marginTop: 1 }}>
            {worker.profession || "Worker"}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              marginTop: 2,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 2 }}
            >
              <Star size={10} color="#F59E0B" fill="#F59E0B" />
              <Text style={{ color: C.text2, fontSize: 10, fontWeight: "600" }}>
                {worker.rating || 4.5}
              </Text>
            </View>
            {worker.totalJobs > 0 && (
              <View
                style={{
                  backgroundColor: C.orange + '15',
                  paddingHorizontal: 6,
                  paddingVertical: 1,
                  borderRadius: 12,
                }}
              >
                <Text
                  style={{ color: C.orange, fontSize: 9, fontWeight: "700" }}
                >
                  {worker.totalJobs} jobs
                </Text>
              </View>
            )}
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 4 }}>
          <TouchableOpacity
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              backgroundColor: "#EFF6FF",
              alignItems: "center",
              justifyContent: "center",
            }}
            onPress={() => Alert.alert("Call", `Calling ${worker.name}...`)}
          >
            <Phone size={14} color="#3B82F6" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onRemove?.(worker.id)}
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              backgroundColor: "#FEE2E2",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Trash2 size={14} color={C.error} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default function TeamScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [team, setTeam] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newWorker, setNewWorker] = useState({
    name: "",
    phone: "",
    profession: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadTeam();
  }, []);

  const loadTeam = async () => {
    setIsLoading(true);
    try {
      // Get team members - this would be from the backend
      // For now, we'll use the worker service to get available workers
      const workers = await workerService.getAllWorkers({ limit: 50 });
      setTeam(workers?.items || []);
    } catch (error) {
      console.error("Load team error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTeam();
    setRefreshing(false);
  };

  const onlineCount = team.filter(w => w.isAvailable).length;

  const handleAddWorker = async () => {
    if (!newWorker.name.trim() || !newWorker.phone.trim() || !newWorker.profession.trim()) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    if (newWorker.phone.length < 10) {
      Alert.alert("Error", "Please enter a valid 10-digit phone number");
      return;
    }

    setIsSubmitting(true);
    try {
      // This would create a worker or add to team
      // For demo, we'll just add to local state
      const newMember = {
        id: `w${Date.now()}`,
        name: newWorker.name,
        phone: newWorker.phone,
        profession: newWorker.profession,
        isAvailable: true,
        rating: 4.0,
        totalJobs: 0,
      };

      setTeam([newMember, ...team]);
      setNewWorker({ name: "", phone: "", profession: "" });
      setShowAddModal(false);
      Alert.alert("Success", `${newWorker.name} has been added to your team!`);
    } catch (error) {
      console.error("Add worker error:", error);
      Alert.alert("Error", "Failed to add worker. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading team...</Text>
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
            <Users size={20} color={C.white} />
          </View>
          <View>
            <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 10, fontWeight: "600" }}>
              SUPERVISOR
            </Text>
            <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>
              My Team
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
          <View
            style={{
              backgroundColor: "rgba(255,255,255,0.15)",
              paddingHorizontal: 10,
              paddingVertical: 3,
              borderRadius: 14,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
            }}
          >
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: C.success,
              }}
            />
            <Text style={{ color: C.white, fontSize: 11, fontWeight: "700" }}>
              {onlineCount} Online
            </Text>
          </View>
          <View
            style={{
              backgroundColor: "rgba(255,255,255,0.1)",
              paddingHorizontal: 10,
              paddingVertical: 3,
              borderRadius: 14,
            }}
          >
            <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, fontWeight: "700" }}>
              {team.length} Total
            </Text>
          </View>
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
              <TouchableOpacity
                onPress={() => setShowAddModal(true)}
                style={{
                  flex: 1,
                  backgroundColor: C.orange,
                  height: 40,
                  borderRadius: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  shadowColor: C.orange,
                  shadowOpacity: 0.2,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 3 },
                  elevation: 4,
                }}
              >
                <UserPlus size={16} color={C.white} />
                <Text style={{ color: C.white, fontSize: 12, fontWeight: "800" }}>
                  Add Worker
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  flex: 1,
                  backgroundColor: C.bg,
                  height: 40,
                  borderRadius: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  borderWidth: 1,
                  borderColor: C.border,
                }}
              >
                <Mail size={16} color={C.dark} />
                <Text style={{ color: C.dark, fontSize: 12, fontWeight: "700" }}>
                  Invite
                </Text>
              </TouchableOpacity>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <Text style={{ color: C.dark, fontSize: 13, fontWeight: "800" }}>
                Team Members
              </Text>
              <TouchableOpacity
                onPress={() => router.push("/supervisor/attendance")}
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <Text
                  style={{ color: C.orange, fontSize: 11, fontWeight: "700" }}
                >
                  Attendance
                </Text>
                <ChevronRight size={14} color={C.orange} />
              </TouchableOpacity>
            </View>

            {team.length === 0 ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: C.text2 }}>No team members yet</Text>
                <TouchableOpacity
                  onPress={() => setShowAddModal(true)}
                  style={{ marginTop: 12 }}
                >
                  <Text style={{ color: C.orange, fontWeight: "700" }}>Add your first member</Text>
                </TouchableOpacity>
              </View>
            ) : (
              team.map((worker) => (
                <WorkerCard
                  key={worker.id}
                  worker={worker}
                  onRemove={() => {
                    Alert.alert(
                      "Remove Worker?",
                      "Remove this worker from your team?",
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Remove",
                          style: "destructive",
                          onPress: () => setTeam(p => p.filter(w => w.id !== worker.id)),
                        },
                      ],
                    );
                  }}
                />
              ))
            )}

            <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
              <TouchableOpacity
                onPress={() => router.push("/supervisor/attendance")}
                style={{
                  flex: 1,
                  backgroundColor: C.bg,
                  borderRadius: 12,
                  padding: 12,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: C.border,
                }}
              >
                <Calendar size={20} color={C.orange} />
                <Text style={{ color: C.dark, fontSize: 11, fontWeight: "700", marginTop: 2 }}>
                  Attendance
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push("/supervisor/wages")}
                style={{
                  flex: 1,
                  backgroundColor: C.bg,
                  borderRadius: 12,
                  padding: 12,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: C.border,
                }}
              >
                <Wallet size={20} color={C.orange} />
                <Text style={{ color: C.dark, fontSize: 11, fontWeight: "700", marginTop: 2 }}>
                  Wages
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push("/supervisor/projects")}
                style={{
                  flex: 1,
                  backgroundColor: C.bg,
                  borderRadius: 12,
                  padding: 12,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: C.border,
                }}
              >
                <Briefcase size={20} color={C.orange} />
                <Text style={{ color: C.dark, fontSize: 11, fontWeight: "700", marginTop: 2 }}>
                  Projects
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>

      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: C.white,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              padding: 24,
              paddingBottom: insets.bottom + 24,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
              }}
            >
              <Text style={{ color: C.dark, fontSize: 20, fontWeight: "900" }}>
                Add Worker
              </Text>
              <TouchableOpacity
                onPress={() => setShowAddModal(false)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: C.bg,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={20} color={C.dark} />
              </TouchableOpacity>
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ color: C.dark, fontSize: 13, fontWeight: "700", marginBottom: 6 }}>
                Full Name *
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: C.bg,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: C.border,
                  paddingHorizontal: 12,
                }}
              >
                <User size={18} color={C.text2} />
                <TextInput
                  placeholder="Enter worker's full name"
                  value={newWorker.name}
                  onChangeText={(text) => setNewWorker({ ...newWorker, name: text })}
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: C.dark,
                    paddingVertical: 12,
                    paddingHorizontal: 10,
                  }}
                  placeholderTextColor="#B0B7C3"
                />
              </View>
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ color: C.dark, fontSize: 13, fontWeight: "700", marginBottom: 6 }}>
                Phone Number *
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: C.bg,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: C.border,
                  paddingHorizontal: 12,
                }}
              >
                <Phone size={18} color={C.text2} />
                <TextInput
                  placeholder="Enter 10-digit phone number"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={newWorker.phone}
                  onChangeText={(text) => setNewWorker({ ...newWorker, phone: text })}
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: C.dark,
                    paddingVertical: 12,
                    paddingHorizontal: 10,
                  }}
                  placeholderTextColor="#B0B7C3"
                />
              </View>
            </View>

            <View style={{ marginBottom: 20 }}>
              <Text style={{ color: C.dark, fontSize: 13, fontWeight: "700", marginBottom: 6 }}>
                Skill / Service *
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: C.bg,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: C.border,
                  paddingHorizontal: 12,
                }}
              >
                <BriefcaseIcon size={18} color={C.text2} />
                <TextInput
                  placeholder="Enter skill (e.g., Mason, Electrician)"
                  value={newWorker.profession}
                  onChangeText={(text) => setNewWorker({ ...newWorker, profession: text })}
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: C.dark,
                    paddingVertical: 12,
                    paddingHorizontal: 10,
                  }}
                  placeholderTextColor="#B0B7C3"
                />
              </View>
            </View>

            <TouchableOpacity
              onPress={handleAddWorker}
              disabled={isSubmitting}
              style={{
                backgroundColor: isSubmitting ? "#D1D5DB" : C.orange,
                height: 50,
                borderRadius: 14,
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
                gap: 8,
                shadowColor: C.orange,
                shadowOpacity: isSubmitting ? 0 : 0.25,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
                elevation: isSubmitting ? 0 : 6,
              }}
            >
              {isSubmitting ? (
                <ActivityIndicator color={C.white} size="small" />
              ) : (
                <>
                  <UserPlus size={20} color={C.white} />
                  <Text style={{ color: C.white, fontSize: 16, fontWeight: "800" }}>
                    Add to Team
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
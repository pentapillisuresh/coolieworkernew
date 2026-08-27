import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Check, ChevronRight, Users, Briefcase, User, Clock } from "lucide-react-native";
import { MOCK_TEAM, MOCK_PROJECTS } from "@/data/mockData";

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

export default function AssignWorkersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedProject, setSelectedProject] = useState(MOCK_PROJECTS[0].id);
  const [selectedWorkers, setSelectedWorkers] = useState([]);

  const toggleWorker = (id) =>
    setSelectedWorkers((p) =>
      p.includes(id) ? p.filter((w) => w !== id) : [...p, id],
    );

  const handleAssign = () => {
    Alert.alert(
      "Workers Assigned",
      `${selectedWorkers.length} worker(s) assigned to ${MOCK_PROJECTS.find((p) => p.id === selectedProject)?.name}`,
    );
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />
      
      {/* Orange Top Cover */}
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
              Assign Workers
            </Text>
          </View>
        </View>
        <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, marginTop: 2 }}>
          Assign workers to projects
        </Text>
      </View>

      {/* Main Content */}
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
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Select Project */}
            <Text
              style={{
                color: C.dark,
                fontSize: 13,
                fontWeight: "800",
                marginBottom: 10,
              }}
            >
              Select Project
            </Text>
            {MOCK_PROJECTS.filter((p) => p.status !== "completed").map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => setSelectedProject(p.id)}
                style={{
                  backgroundColor: selectedProject === p.id ? C.orange : C.bg,
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 8,
                  borderWidth: selectedProject === p.id ? 0 : 1,
                  borderColor: C.border,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  shadowColor: "#000",
                  shadowOpacity: selectedProject === p.id ? 0.08 : 0,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: selectedProject === p.id ? 4 : 0,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: selectedProject === p.id ? "rgba(255,255,255,0.2)" : "#EFF6FF",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Briefcase size={16} color={selectedProject === p.id ? C.white : "#3B82F6"} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: selectedProject === p.id ? C.white : C.dark,
                      fontSize: 13,
                      fontWeight: "700",
                    }}
                  >
                    {p.name}
                  </Text>
                  <Text
                    style={{
                      color: selectedProject === p.id ? "rgba(255,255,255,0.7)" : C.text2,
                      fontSize: 11,
                      marginTop: 1,
                    }}
                  >
                    {p.location}
                  </Text>
                </View>
                {selectedProject === p.id && (
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 10,
                      backgroundColor: C.white,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Check size={12} color={C.orange} strokeWidth={3} />
                  </View>
                )}
              </TouchableOpacity>
            ))}

            {/* Select Workers */}
            <Text
              style={{
                color: C.dark,
                fontSize: 13,
                fontWeight: "800",
                marginTop: 12,
                marginBottom: 10,
              }}
            >
              Select Workers ({selectedWorkers.length})
            </Text>
            {MOCK_TEAM.map((w) => {
              const isSel = selectedWorkers.includes(w.id);
              return (
                <TouchableOpacity
                  key={w.id}
                  onPress={() => toggleWorker(w.id)}
                  style={{
                    backgroundColor: isSel ? C.orange : C.bg,
                    borderRadius: 12,
                    padding: 10,
                    marginBottom: 6,
                    borderWidth: isSel ? 0 : 1,
                    borderColor: C.border,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    shadowColor: "#000",
                    shadowOpacity: isSel ? 0.08 : 0,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: isSel ? 4 : 0,
                  }}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      backgroundColor: isSel ? "rgba(255,255,255,0.2)" : "#F4F6FA",
                      alignItems: "center",
                      justifyContent: "center",
                      borderWidth: 1,
                      borderColor: isSel ? "rgba(255,255,255,0.3)" : C.border,
                    }}
                  >
                    <Text
                      style={{
                        color: isSel ? C.white : C.dark,
                        fontSize: 14,
                        fontWeight: "900",
                      }}
                    >
                      {w.avatar}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: isSel ? C.white : C.dark,
                        fontSize: 13,
                        fontWeight: "700",
                      }}
                    >
                      {w.name}
                    </Text>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        marginTop: 1,
                      }}
                    >
                      <Text
                        style={{
                          color: isSel ? "rgba(255,255,255,0.7)" : C.text2,
                          fontSize: 10,
                        }}
                      >
                        {w.skill}
                      </Text>
                      <View
                        style={{
                          width: 4,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: isSel ? "rgba(255,255,255,0.4)" : "#9CA3AF",
                        }}
                      />
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 3,
                        }}
                      >
                        <View
                          style={{
                            width: 5,
                            height: 5,
                            borderRadius: 3,
                            backgroundColor: w.status === "online" ? C.success : "#9CA3AF",
                          }}
                        />
                        <Text
                          style={{
                            color: isSel ? "rgba(255,255,255,0.7)" : C.text2,
                            fontSize: 9,
                            fontWeight: "600",
                          }}
                        >
                          {w.status === "online" ? "Online" : "Offline"}
                        </Text>
                      </View>
                    </View>
                  </View>
                  {isSel && (
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 10,
                        backgroundColor: C.white,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Check size={12} color={C.orange} strokeWidth={3} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Assign Button */}
        <View
          style={{
            paddingVertical: 10,
            paddingHorizontal: 0,
          }}
        >
          <TouchableOpacity
            onPress={handleAssign}
            disabled={selectedWorkers.length === 0}
            style={{
              backgroundColor: selectedWorkers.length > 0 ? C.orange : "#D1D5DB",
              height: 44,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: selectedWorkers.length > 0 ? 0.25 : 0,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: selectedWorkers.length > 0 ? 6 : 0,
            }}
          >
            <Text style={{ color: C.white, fontSize: 14, fontWeight: "700" }}>
              Assign{" "}
              {selectedWorkers.length > 0
                ? `${selectedWorkers.length} Worker${selectedWorkers.length > 1 ? "s" : ""}`
                : "Workers"}
            </Text>
            <ChevronRight size={16} color={C.white} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
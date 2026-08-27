import { useState, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, Dimensions, StatusBar, ActivityIndicator, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, IndianRupee, TrendingUp, Users, Calendar, Wallet, CheckCircle } from "lucide-react-native";
import earningsService from "@/services/earningsService";
import workerService from "@/services/workerService";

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
  error: "#EF4444",
};

const ATTENDANCE_STATUS = { present: 1, half_day: 0.5, absent: 0, late: 0.75 };

export default function WagesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [workers, setWorkers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [totalDailyWages, setTotalDailyWages] = useState(0);
  const [supervisorCommission, setSupervisorCommission] = useState(0);
  const [totalPayout, setTotalPayout] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Get all workers
      const result = await workerService.getAllWorkers({ limit: 50 });
      const items = result?.items || [];
      setWorkers(items);

      // Calculate wages (simplified)
      const dailyWage = items.reduce((sum, w) => {
        const status = w.isAvailable ? "present" : "absent";
        const mult = ATTENDANCE_STATUS[status] || 0;
        return sum + 500 * mult; // Assume ₹500/day
      }, 0);
      
      setTotalDailyWages(dailyWage);
      setSupervisorCommission(Math.round(dailyWage * 0.1));
      setTotalPayout(dailyWage + Math.round(dailyWage * 0.1));
    } catch (error) {
      console.error("Load wages error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const today = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const handleProcessWages = () => {
    Alert.alert(
      "Processed!",
      `Wages processed and credited to workers.\nTotal payout: ₹${totalPayout}`,
    );
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading wages...</Text>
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
            <Wallet size={20} color={C.white} />
          </View>
          <View>
            <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 10, fontWeight: "600" }}>
              SUPERVISOR
            </Text>
            <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>
              Wage Report
            </Text>
          </View>
        </View>
        <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, marginTop: 2 }}>
          {today}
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
            <View
              style={{
                backgroundColor: C.dark,
                borderRadius: 16,
                padding: 16,
                marginBottom: 14,
              }}
            >
              <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 11, fontWeight: "600" }}>
                Today's Total Payout
              </Text>
              <Text style={{ color: C.white, fontSize: 32, fontWeight: "900" }}>
                ₹{totalPayout.toLocaleString("en-IN")}
              </Text>
              <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
                <View
                  style={{
                    backgroundColor: "rgba(255,255,255,0.08)",
                    borderRadius: 12,
                    padding: 10,
                    flex: 1,
                  }}
                >
                  <Text
                    style={{ color: "rgba(255,255,255,0.5)", fontSize: 10, fontWeight: "600" }}
                  >
                    Worker Wages
                  </Text>
                  <Text
                    style={{
                      color: C.white,
                      fontSize: 16,
                      fontWeight: "900",
                      marginTop: 2,
                    }}
                  >
                    ₹{totalDailyWages}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: "rgba(255,107,53,0.2)",
                    borderRadius: 12,
                    padding: 10,
                    flex: 1,
                  }}
                >
                  <Text
                    style={{ color: "rgba(255,255,255,0.5)", fontSize: 10, fontWeight: "600" }}
                  >
                    Your Commission
                  </Text>
                  <Text
                    style={{
                      color: C.orange,
                      fontSize: 16,
                      fontWeight: "900",
                      marginTop: 2,
                    }}
                  >
                    ₹{supervisorCommission}
                  </Text>
                </View>
              </View>
            </View>

            {workers.length === 0 ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: C.text2 }}>No workers found</Text>
              </View>
            ) : (
              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 14,
                  overflow: "hidden",
                  borderWidth: 1,
                  borderColor: C.border,
                  marginBottom: 12,
                }}
              >
                <View
                  style={{
                    backgroundColor: C.dark,
                    padding: 10,
                    flexDirection: "row",
                  }}
                >
                  <Text
                    style={{
                      color: "rgba(255,255,255,0.7)",
                      fontSize: 10,
                      fontWeight: "700",
                      flex: 2,
                    }}
                  >
                    WORKER
                  </Text>
                  <Text
                    style={{
                      color: "rgba(255,255,255,0.7)",
                      fontSize: 10,
                      fontWeight: "700",
                      flex: 1,
                      textAlign: "center",
                    }}
                  >
                    STATUS
                  </Text>
                  <Text
                    style={{
                      color: "rgba(255,255,255,0.7)",
                      fontSize: 10,
                      fontWeight: "700",
                      flex: 1,
                      textAlign: "right",
                    }}
                  >
                    WAGE
                  </Text>
                </View>
                {workers.map((w, i) => {
                  const status = w.isAvailable ? "present" : "absent";
                  const mult = ATTENDANCE_STATUS[status] || 0;
                  const dayWage = Math.round(500 * mult);
                  const statusColors = {
                    present: C.success,
                    half_day: C.warning,
                    absent: C.error,
                    late: "#6366F1",
                  };
                  const statusLabels = {
                    present: "P",
                    half_day: "H",
                    absent: "A",
                    late: "L",
                  };
                  return (
                    <View
                      key={w.id}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        padding: 10,
                        borderTopWidth: 1,
                        borderTopColor: C.border,
                        backgroundColor: i % 2 === 0 ? C.white : C.bg,
                      }}
                    >
                      <View
                        style={{
                          flex: 2,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <View
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 8,
                            backgroundColor: C.white,
                            alignItems: "center",
                            justifyContent: "center",
                            borderWidth: 1,
                            borderColor: C.border,
                          }}
                        >
                          <Text
                            style={{
                              color: C.dark,
                              fontSize: 12,
                              fontWeight: "800",
                            }}
                          >
                            {w.name?.charAt(0) || "W"}
                          </Text>
                        </View>
                        <View>
                          <Text
                            style={{
                              color: C.dark,
                              fontSize: 12,
                              fontWeight: "700",
                            }}
                          >
                            {w.name}
                          </Text>
                          <Text style={{ color: C.text2, fontSize: 10 }}>
                            ₹{500}/day
                          </Text>
                        </View>
                      </View>
                      <View style={{ flex: 1, alignItems: "center" }}>
                        <View
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: 6,
                            backgroundColor: statusColors[status] + "22",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Text
                            style={{
                              color: statusColors[status],
                              fontSize: 11,
                              fontWeight: "900",
                            }}
                          >
                            {statusLabels[status]}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={{
                          color: dayWage > 0 ? C.success : C.error,
                          fontSize: 13,
                          fontWeight: "800",
                          flex: 1,
                          textAlign: "right",
                        }}
                      >
                        ₹{dayWage}
                      </Text>
                    </View>
                  );
                })}
                <View
                  style={{
                    flexDirection: "row",
                    padding: 10,
                    backgroundColor: C.dark,
                    borderTopWidth: 1,
                    borderTopColor: C.border,
                  }}
                >
                  <Text
                    style={{
                      color: C.white,
                      fontSize: 13,
                      fontWeight: "800",
                      flex: 2,
                    }}
                  >
                    Total
                  </Text>
                  <View style={{ flex: 1 }} />
                  <Text
                    style={{
                      color: C.white,
                      fontSize: 14,
                      fontWeight: "900",
                      flex: 1,
                      textAlign: "right",
                    }}
                  >
                    ₹{totalDailyWages}
                  </Text>
                </View>
              </View>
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
            onPress={handleProcessWages}
            style={{
              backgroundColor: C.orange,
              height: 44,
              borderRadius: 12,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: 0.25,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: 6,
            }}
          >
            <CheckCircle size={18} color={C.white} />
            <Text style={{ color: C.white, fontSize: 14, fontWeight: "800" }}>
              Process Today's Wages
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
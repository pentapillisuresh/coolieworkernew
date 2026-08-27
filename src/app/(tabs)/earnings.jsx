import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Modal,
  TextInput,
  Alert,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  X,
  IndianRupee,
  Wallet,
  Calendar,
  Briefcase,
  Clock,
  CheckCircle,
} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import earningsService from "@/services/earningsService";

const { width } = Dimensions.get("window");
const C = {
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  error: "#EF4444",
  dark: "#1A1A2E",
};

const TABS = ["Today", "Weekly", "Monthly"];

export default function EarningsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();
  const [period, setPeriod] = useState("Weekly");
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [amount, setAmount] = useState("");
  const [earnings, setEarnings] = useState({
    totalEarned: 0,
    pendingPayment: 0,
    completedJobs: 0,
    totalJobs: 0,
  });
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const summary = await earningsService.getSummary();
      if (summary) {
        setEarnings({
          totalEarned: summary.totalEarned || 0,
          pendingPayment: summary.pendingPayment || 0,
          completedJobs: summary.completedJobs || 0,
          totalJobs: summary.totalJobs || 0,
        });
      }

      const history = await earningsService.getHistory({ limit: 20 });
      if (history?.items) {
        setTransactions(history.items);
      }
    } catch (error) {
      console.error("Load earnings error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const handleWithdraw = () => {
    const amt = parseInt(amount);
    if (!amt || amt < 100) {
      Alert.alert("Minimum ₹100", "Minimum withdrawal amount is ₹100");
      return;
    }
    if (amt > (user?.wallet || 0)) {
      Alert.alert(
        "Insufficient Balance",
        "Amount exceeds your wallet balance.",
      );
      return;
    }
    setWithdrawModal(false);
    setAmount("");
    Alert.alert(
      "Withdrawal Initiated",
      `₹${amt} will be transferred to your bank within 24 hours.`,
    );
  };

  const totalEarnings = {
    Today: earnings.todayEarnings || 0,
    Weekly: earnings.weeklyEarnings || 0,
    Monthly: earnings.totalEarned || 0,
  };

  const periodJobs = {
    Today: earnings.todayJobs || 0,
    Weekly: earnings.weeklyJobs || 0,
    Monthly: earnings.completedJobs || 0,
  };

  const avgPerJob = periodJobs[period] > 0 
    ? Math.round(totalEarnings[period] / periodJobs[period]) 
    : 0;

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading earnings...</Text>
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
          paddingBottom: 20,
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor: "rgba(255,255,255,0.15)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Wallet size={22} color={C.white} />
          </View>
          <View>
            <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 12, fontWeight: "600" }}>
              MY EARNINGS
            </Text>
            <Text style={{ color: C.white, fontSize: 22, fontWeight: "900" }}>
              Earnings Overview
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
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <View
            style={{
              backgroundColor: C.dark,
              borderRadius: 20,
              padding: 18,
              marginBottom: 14,
              shadowColor: C.dark,
              shadowOpacity: 0.2,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 6 },
              elevation: 10,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <View>
                <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 12 }}>
                  Wallet Balance
                </Text>
                <Text
                  style={{
                    color: C.white,
                    fontSize: 34,
                    fontWeight: "900",
                    marginTop: 2,
                  }}
                >
                  ₹{(user?.wallet || 0).toLocaleString("en-IN")}
                </Text>
                <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 11, marginTop: 2 }}>
                  Available for withdrawal
                </Text>
              </View>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  backgroundColor: "rgba(255,107,53,0.2)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <IndianRupee size={22} color={C.orange} />
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                onPress={() => setWithdrawModal(true)}
                style={{
                  flex: 1,
                  backgroundColor: C.orange,
                  height: 44,
                  borderRadius: 12,
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: C.orange,
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 6,
                }}
              >
                <Text style={{ color: C.white, fontSize: 14, fontWeight: "800" }}>
                  Withdraw
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  flex: 1,
                  backgroundColor: "rgba(255,255,255,0.08)",
                  height: 44,
                  borderRadius: 12,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.1)",
                }}
              >
                <Text style={{ color: C.white, fontSize: 14, fontWeight: "700" }}>
                  History
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View
            style={{
              flexDirection: "row",
              backgroundColor: C.white,
              borderRadius: 14,
              padding: 4,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: C.border,
              shadowColor: "#000",
              shadowOpacity: 0.04,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 2 },
              elevation: 2,
            }}
          >
            {TABS.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setPeriod(t)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: period === t ? C.orange : "transparent",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color: period === t ? C.white : C.text2,
                    fontSize: 13,
                    fontWeight: "700",
                  }}
                >
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View
            style={{
              flexDirection: "row",
              gap: 8,
              marginBottom: 14,
            }}
          >
            {[
              {
                label: "Earnings",
                value: `₹${totalEarnings[period]?.toLocaleString("en-IN") || 0}`,
                color: C.success,
                icon: TrendingUp,
              },
              {
                label: "Jobs Done",
                value: periodJobs[period]?.toString() || "0",
                color: C.orange,
                icon: Briefcase,
              },
              {
                label: "Avg/Job",
                value: `₹${avgPerJob}`,
                color: "#3B82F6",
                icon: Clock,
              },
            ].map((s) => (
              <View
                key={s.label}
                style={{
                  flex: 1,
                  backgroundColor: C.white,
                  borderRadius: 14,
                  padding: 12,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: C.border,
                  shadowColor: "#000",
                  shadowOpacity: 0.02,
                  shadowRadius: 4,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 1,
                }}
              >
                <s.icon size={16} color={s.color} />
                <Text
                  style={{ color: s.color, fontSize: 16, fontWeight: "900", marginTop: 4 }}
                >
                  {s.value}
                </Text>
                <Text
                  style={{
                    color: C.text2,
                    fontSize: 10,
                    fontWeight: "600",
                    marginTop: 2,
                  }}
                >
                  {s.label}
                </Text>
              </View>
            ))}
          </View>

          <View>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <Text style={{ color: C.dark, fontSize: 15, fontWeight: "800" }}>
                Recent Transactions
              </Text>
              <TouchableOpacity
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <Download size={14} color={C.orange} />
                <Text
                  style={{ color: C.orange, fontSize: 12, fontWeight: "700" }}
                >
                  Export
                </Text>
              </TouchableOpacity>
            </View>
            {transactions.length === 0 ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: C.text2 }}>No transactions yet</Text>
              </View>
            ) : (
              transactions.slice(0, 5).map((tx, index) => {
                const isCredit = tx.paymentStatus === 'paid';
                return (
                  <View
                    key={index}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: C.white,
                      padding: 12,
                      borderRadius: 14,
                      marginBottom: 8,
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
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        backgroundColor: isCredit ? "#DCFCE7" : "#FEE2E2",
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: 10,
                      }}
                    >
                      {isCredit ? (
                        <ArrowDownLeft size={20} color={C.success} />
                      ) : (
                        <ArrowUpRight size={20} color={C.error} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{ color: C.dark, fontSize: 13, fontWeight: "700" }}
                        numberOfLines={1}
                      >
                        {tx.serviceName || "Job Payment"}
                      </Text>
                      <Text style={{ color: C.text2, fontSize: 11 }}>
                        {tx.paymentStatus === 'paid' ? 'Completed' : 'Pending'}
                      </Text>
                      <Text style={{ color: C.text2, fontSize: 10, marginTop: 1 }}>
                        {tx.completedAt ? new Date(tx.completedAt).toLocaleDateString() : ''}
                      </Text>
                    </View>
                    <Text
                      style={{
                        color: isCredit ? C.success : C.error,
                        fontSize: 15,
                        fontWeight: "800",
                      }}
                    >
                      {isCredit ? "+" : "-"}₹{tx.amount || 0}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>

        <Modal visible={withdrawModal} transparent animationType="slide">
          <View
            style={{
              flex: 1,
              justifyContent: "flex-end",
              backgroundColor: "rgba(0,0,0,0.5)",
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
                  marginBottom: 16,
                }}
              >
                <Text style={{ color: C.dark, fontSize: 18, fontWeight: "900" }}>
                  Withdraw Funds
                </Text>
                <TouchableOpacity
                  onPress={() => setWithdrawModal(false)}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: "#F4F6FA",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <X size={18} color={C.dark} />
                </TouchableOpacity>
              </View>
              <Text style={{ color: C.text2, fontSize: 13, marginBottom: 4 }}>
                Available:{" "}
                <Text style={{ color: C.dark, fontWeight: "800" }}>
                  ₹{(user?.wallet || 0).toLocaleString("en-IN")}
                </Text>
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: "#F4F6FA",
                  borderRadius: 12,
                  height: 50,
                  borderWidth: 2,
                  borderColor: C.orange,
                  paddingHorizontal: 14,
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                <Text style={{ color: C.dark, fontSize: 16, fontWeight: "700" }}>
                  ₹
                </Text>
                <TextInput
                  placeholder="Enter amount"
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="number-pad"
                  style={{
                    flex: 1,
                    fontSize: 18,
                    fontWeight: "800",
                    color: C.dark,
                  }}
                  placeholderTextColor="#B0B7C3"
                />
              </View>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
                {[500, 1000, 2000].map((a) => (
                  <TouchableOpacity
                    key={a}
                    onPress={() => setAmount(String(a))}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      borderRadius: 10,
                      borderWidth: 2,
                      borderColor: amount == a ? C.orange : C.border,
                      backgroundColor: amount == a ? "#FFF7F4" : C.white,
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{
                        color: amount == a ? C.orange : C.dark,
                        fontSize: 13,
                        fontWeight: "700",
                      }}
                    >
                      ₹{a}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                onPress={handleWithdraw}
                style={{
                  backgroundColor: C.orange,
                  height: 48,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: C.orange,
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 6,
                }}
              >
                <Text style={{ color: C.white, fontSize: 15, fontWeight: "800" }}>
                  Confirm Withdrawal
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
}
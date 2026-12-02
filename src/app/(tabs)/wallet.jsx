import { useState, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, Dimensions, StatusBar, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Landmark,
  IndianRupee,
  ChevronRight,
  Zap,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import useAppStore from "@/store/useAppStore";
import earningsService from "@/services/earningsService";

const { width, height } = Dimensions.get("window");
const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  error: "#EF4444",
};

export default function WalletTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);
  const [walletData, setWalletData] = useState({
    balance: 0,
    todayEarnings: 0,
    weeklyEarnings: 0,
    monthlyEarnings: 0,
  });
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const summary = await earningsService.getSummary();
      if (summary) {
        setWalletData({
          balance: user?.wallet || summary.totalEarned || 0,
          todayEarnings: summary.todayEarnings || 0,
          weeklyEarnings: summary.weeklyEarnings || 0,
          monthlyEarnings: summary.totalEarned || 0,
        });
      }

      const history = await earningsService.getHistory({ limit: 20 });
      if (history?.items) {
        setTransactions(history.items);
      }
    } catch (error) {
      console.error("Load wallet error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const wallet = user?.wallet || walletData.balance || 0;

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.navy, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.white, marginTop: 12 }}>Loading wallet...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.navy }}>
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 20,
          paddingBottom: 24,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: "rgba(255,255,255,0.1)",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 16,
          }}
        >
          <ArrowLeft size={20} color={C.white} />
        </TouchableOpacity>
        <Text style={{ color: "#9CA3AF", fontSize: 13, fontWeight: "600" }}>
          PAYMENTS
        </Text>
        <Text
          style={{
            color: C.white,
            fontSize: 28,
            fontWeight: "900",
            marginTop: 2,
          }}
        >
          My Wallet
        </Text>
      </View>

      <View
        style={{
          flex: 1,
          backgroundColor: C.bg,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
        }}
      >
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
          <View
            style={{
              backgroundColor: C.navy,
              borderRadius: 24,
              padding: 22,
              marginBottom: 20,
              shadowColor: C.navy,
              shadowOpacity: 0.3,
              shadowRadius: 20,
              shadowOffset: { width: 0, height: 8 },
              elevation: 12,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <View>
                <Text style={{ color: "#9CA3AF", fontSize: 14 }}>
                  Coolie Wallet Balance
                </Text>
                <Text
                  style={{
                    color: C.white,
                    fontSize: 44,
                    fontWeight: "900",
                    marginTop: 4,
                  }}
                >
                  ₹{wallet.toLocaleString("en-IN")}
                </Text>
              </View>
              <IndianRupee size={28} color={C.orange} />
            </View>
            <View
              style={{
                height: 1,
                backgroundColor: "rgba(255,255,255,0.1)",
                marginVertical: 18,
              }}
            />
            <View style={{ flexDirection: "row", gap: 12 }}>
              <TouchableOpacity
                onPress={() => router.push("/(tabs)/earnings")}
                style={{
                  flex: 1,
                  backgroundColor: C.orange,
                  height: 50,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{ color: C.white, fontSize: 15, fontWeight: "800" }}
                >
                  Withdraw
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View
            style={{
              backgroundColor: C.white,
              borderRadius: 20,
              padding: 18,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: C.border,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
            }}
          >
            <View
              style={{
                width: 50,
                height: 50,
                borderRadius: 16,
                backgroundColor: "#EFF6FF",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Landmark size={24} color="#3B82F6" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.navy, fontSize: 15, fontWeight: "800" }}>
                Linked Bank Account
              </Text>
              <Text style={{ color: C.text2, fontSize: 13, marginTop: 2 }}>
                {user?.bank?.bankName || "HDFC Bank"} ••••
                {user?.bank?.accountNumber?.slice(-4) || "4521"}
              </Text>
              <Text style={{ color: C.text2, fontSize: 12, marginTop: 1 }}>
                IFSC: {user?.bank?.ifscCode || "HDFC0001234"}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: "#DCFCE7",
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 20,
              }}
            >
              <Text
                style={{ color: "#166534", fontSize: 11, fontWeight: "700" }}
              >
                ✓ VERIFIED
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
            {[
              { label: "Today", value: `₹${walletData.todayEarnings || 0}`, color: C.success },
              { label: "This Week", value: `₹${walletData.weeklyEarnings || 0}`, color: C.orange },
              { label: "This Month", value: `₹${walletData.monthlyEarnings || 0}`, color: "#3B82F6" },
            ].map((s) => (
              <View
                key={s.label}
                style={{
                  flex: 1,
                  backgroundColor: C.white,
                  borderRadius: 16,
                  padding: 14,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: C.border,
                }}
              >
                <Text
                  style={{ color: s.color, fontSize: 16, fontWeight: "900" }}
                >
                  {s.value}
                </Text>
                <Text
                  style={{
                    color: C.text2,
                    fontSize: 11,
                    fontWeight: "600",
                    marginTop: 3,
                  }}
                >
                  {s.label}
                </Text>
              </View>
            ))}
          </View>

          <Text
            style={{
              color: C.navy,
              fontSize: 16,
              fontWeight: "800",
              marginBottom: 14,
            }}
          >
            Payment History
          </Text>
          {transactions.length === 0 ? (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <Text style={{ color: C.text2 }}>No transactions yet</Text>
            </View>
          ) : (
            transactions.slice(0, 4).map((tx, index) => {
              const isCredit = tx.paymentStatus === 'paid';
              return (
                <View
                  key={index}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: C.white,
                    padding: 14,
                    borderRadius: 16,
                    marginBottom: 10,
                    borderWidth: 1,
                    borderColor: C.border,
                  }}
                >
                  <View
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 14,
                      backgroundColor: isCredit ? "#DCFCE7" : "#FEE2E2",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 12,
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
                      style={{ color: C.navy, fontSize: 14, fontWeight: "700" }}
                      numberOfLines={1}
                    >
                      {tx.serviceName || "Job Payment"}
                    </Text>
                    <Text style={{ color: C.text2, fontSize: 12, marginTop: 1 }}>
                      {tx.paymentStatus === 'paid' ? 'Completed' : 'Pending'}
                    </Text>
                    <Text style={{ color: "#B0B7C3", fontSize: 11, marginTop: 1 }}>
                      {tx.completedAt ? new Date(tx.completedAt).toLocaleDateString() : ''}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: isCredit ? C.success : C.error,
                      fontSize: 16,
                      fontWeight: "800",
                    }}
                  >
                    {isCredit ? "+" : "-"}₹{tx.amount || 0}
                  </Text>
                </View>
              );
            })
          )}
        </ScrollView>
      </View>
    </View>
  );
}
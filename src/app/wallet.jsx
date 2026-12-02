import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  X,
  Landmark,
  ArrowDownLeft,
  ArrowUpRight,
  IndianRupee,
  ChevronRight,
} from "lucide-react-native";
import { MOCK_TRANSACTIONS } from "@/data/mockData";
import useAppStore from "@/store/useAppStore";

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

export default function WalletScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();
  const wallet = user?.wallet || 4200;
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [amount, setAmount] = useState("");

  const handleWithdraw = () => {
    const amt = parseInt(amount);
    if (!amt || amt < 100) {
      Alert.alert("Minimum ₹100");
      return;
    }
    if (amt > wallet) {
      Alert.alert("Insufficient Balance");
      return;
    }
    setWithdrawModal(false);
    setAmount("");
    Alert.alert(
      "Withdrawal Initiated",
      `₹${amt} will be transferred within 24 hours.`,
    );
  };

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
          {/* Balance */}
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
                onPress={() => setWithdrawModal(true)}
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

          {/* Bank Account */}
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

          {/* Stats */}
          <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
            {[
              { label: "Total Earned", value: "₹1.4L+", color: C.success },
              { label: "Withdrawn", value: "₹1.36L", color: "#3B82F6" },
              { label: "Pending", value: "₹450", color: C.warning },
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
                    marginTop: 2,
                    textAlign: "center",
                  }}
                >
                  {s.label}
                </Text>
              </View>
            ))}
          </View>

          {/* Transactions */}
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
          {MOCK_TRANSACTIONS.map((tx) => (
            <View
              key={tx.id}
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
                  backgroundColor: tx.type === "credit" ? "#DCFCE7" : "#FEE2E2",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 12,
                }}
              >
                {tx.type === "credit" ? (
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
                  {tx.title}
                </Text>
                <Text style={{ color: C.text2, fontSize: 12, marginTop: 1 }}>
                  {tx.subtitle}
                </Text>
                <Text style={{ color: "#B0B7C3", fontSize: 11, marginTop: 1 }}>
                  {tx.date}
                </Text>
              </View>
              <Text
                style={{
                  color: tx.type === "credit" ? C.success : C.error,
                  fontSize: 16,
                  fontWeight: "800",
                }}
              >
                {tx.type === "credit" ? "+" : "-"}₹{tx.amount}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>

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
                marginBottom: 20,
              }}
            >
              <Text style={{ color: C.navy, fontSize: 20, fontWeight: "900" }}>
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
                <X size={18} color={C.navy} />
              </TouchableOpacity>
            </View>
            <Text style={{ color: C.text2, fontSize: 14, marginBottom: 6 }}>
              Balance:{" "}
              <Text style={{ color: C.navy, fontWeight: "800" }}>
                ₹{wallet.toLocaleString("en-IN")}
              </Text>
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#F4F6FA",
                borderRadius: 14,
                height: 56,
                borderWidth: 2,
                borderColor: C.orange,
                paddingHorizontal: 16,
                gap: 8,
                marginBottom: 16,
              }}
            >
              <Text style={{ color: C.navy, fontSize: 20, fontWeight: "700" }}>
                ₹
              </Text>
              <TextInput
                placeholder="Enter amount"
                value={amount}
                onChangeText={setAmount}
                keyboardType="number-pad"
                style={{
                  flex: 1,
                  fontSize: 22,
                  fontWeight: "800",
                  color: C.navy,
                }}
                placeholderTextColor="#B0B7C3"
              />
            </View>
            <View style={{ flexDirection: "row", gap: 10, marginBottom: 18 }}>
              {[500, 1000, 2000].map((a) => (
                <TouchableOpacity
                  key={a}
                  onPress={() => setAmount(String(a))}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 12,
                    borderWidth: 2,
                    borderColor: amount == a ? C.orange : C.border,
                    backgroundColor: amount == a ? "#FFF7F4" : C.white,
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      color: amount == a ? C.orange : C.navy,
                      fontSize: 14,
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
                height: 54,
                borderRadius: 16,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: C.white, fontSize: 17, fontWeight: "800" }}>
                Confirm Withdrawal
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

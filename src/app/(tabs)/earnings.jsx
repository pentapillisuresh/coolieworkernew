import { useState, useEffect, useCallback, useRef } from "react";
import { View, Text, ScrollView, TouchableOpacity, Dimensions, Modal,
  Keyboard, Platform, TextInput, Alert, StatusBar, RefreshControl, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TrendingUp, ArrowDownLeft, ArrowUpRight, Download, X, IndianRupee,
  Wallet, Briefcase, Clock } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import earningsService from "@/services/earningsService";
import withdrawalService from "@/services/withdrawalService";

const { width } = Dimensions.get("window");
const C = {
  orange: "#FF6B35", white: "#FFFFFF", bg: "#F4F6FA", text2: "#6B7280",
  border: "#E5E7EB", success: "#10B981", error: "#EF4444", dark: "#1A1A2E",
};

const TABS = ["Today", "Weekly", "Monthly"];
// Tabs → periods key on the new backend payload
const TAB_TO_PERIOD = { Today: "day", Weekly: "week", Monthly: "month" };

// The modal has its own native window. Measure its visible bounds so a
// resize already performed by Android is not applied a second time.
function WithdrawalSheet({ children, insets }) {
  const root = useRef(null);
  const scroll = useRef(null);
  const fields = useRef({ amount: 0, upiId: 0 });
  const active = useRef("amount");
  const viewport = useRef(0);
  const contentHeight = useRef(0);
  const keyboardTop = useRef(null);
  const measurement = useRef(0);
  const [overlap, setOverlap] = useState(0);
  const [open, setOpen] = useState(false);

  // Show the button and shortcuts when they fit. In landscape, keep
  // the focused field visible first and allow scrolling to the button.
  const align = useCallback(() => {
    if (!scroll.current || !viewport.current || !contentHeight.current) return;
    const maxScroll = Math.max(0, contentHeight.current - viewport.current);
    const fieldLimit = Math.max(0, fields.current[active.current] - 8);
    const y = open || keyboardTop.current !== null
      ? Math.min(maxScroll, fieldLimit)
      : 0;
    scroll.current.scrollTo({ y, animated: false });
  }, [open]);

  useEffect(() => {
    const frame = requestAnimationFrame(align);
    return () => cancelAnimationFrame(frame);
  }, [align, overlap]);

  const measure = useCallback(() => {
    const top = keyboardTop.current;
    const request = ++measurement.current;

    if (top === null) {
      setOverlap(0);
      return;
    }

    root.current?.measureInWindow((x, y, width, height) => {
      if (request !== measurement.current) return;
      setOverlap(Math.max(0, Math.round(y + height - top)));
    });
  }, []);

  useEffect(() => {
    const show = (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      setOpen(true);
      measure();
    };

    const hide = () => {
      keyboardTop.current = null;
      setOpen(false);
      measure();
    };

    const subscriptions = [
      Keyboard.addListener("keyboardDidShow", show),
      Keyboard.addListener("keyboardDidHide", hide),
    ];

    if (Platform.OS === "ios") {
      subscriptions.push(
        Keyboard.addListener("keyboardWillShow", show),
        Keyboard.addListener("keyboardWillHide", hide)
      );
    }

    const current = Keyboard.metrics?.();
    if (current) show({ endCoordinates: current });

    return () => {
      measurement.current += 1;
      subscriptions.forEach((listener) => listener.remove());
    };
  }, [measure]);

  return (
    <View
      ref={root}
      collapsable={false}
      onLayout={measure}
      style={{
        flex: 1,
        justifyContent: "flex-end",
        backgroundColor: "rgba(0,0,0,0.5)",
        paddingTop: insets.top + 8,
        paddingBottom: overlap,
      }}
    >
      <ScrollView
        ref={scroll}
        onLayout={(event) => {
          viewport.current = event.nativeEvent.layout.height;
          align();
        }}
        onContentSizeChange={(width, height) => {
          contentHeight.current = height;
          align();
        }}
        style={{
          flexGrow: 0,
          flexShrink: 1,
          backgroundColor: C.white,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          overflow: "hidden",
        }}
        contentContainerStyle={{
          paddingTop: open ? 16 : 24,
          paddingLeft: insets.left + 24,
          paddingRight: insets.right + 24,
          paddingBottom: open ? 14 : insets.bottom + 24,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        automaticallyAdjustKeyboardInsets={false}
        contentInsetAdjustmentBehavior="never"
        bounces={false}
      >
        {children({
          measureField: (name, event) => {
            fields.current[name] = event.nativeEvent.layout.y;
            if (active.current === name) align();
          },
          focusField: (name) => {
            active.current = name;
            align();
          },
        })}
      </ScrollView>
    </View>
  );
}

export default function EarningsScreen() {
  const insets = useSafeAreaInsets();
  const { user, refreshUser } = useAppStore();
  const [period, setPeriod] = useState("Weekly");

  const [withdrawModal, setWithdrawModal] = useState(false);
  const [historyModal, setHistoryModal]   = useState(false);
  const [amount, setAmount] = useState("");
  const [upiId, setUpiId]   = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Matches the new summary payload exactly
  const [summary, setSummary] = useState({
    periods: {
      day:     { totalEarned: 0, pendingPayment: 0, completedJobs: 0 },
      week:    { totalEarned: 0, pendingPayment: 0, completedJobs: 0 },
      month:   { totalEarned: 0, pendingPayment: 0, completedJobs: 0 },
      allTime: { totalEarned: 0, pendingPayment: 0, completedJobs: 0 },
    },
    totalJobs: 0,
    totalEarned: 0,
    balanceWallet:0,
    pendingPayment: 0,
    completedJobs: 0,
  });

  const [transactions, setTransactions] = useState([]);
  const [withdrawals, setWithdrawals]   = useState([]);
  const [isLoading, setIsLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const s = await earningsService.getSummary();
      if (s) setSummary(s);

      const history = await earningsService.getHistory({ limit: 20 });
      if (history?.items) setTransactions(history.items);
    } catch (error) {
      console.error("Load earnings error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    await refreshUser?.();
    setRefreshing(false);
  }, [refreshUser]);

  // ── Withdraw ────────────────────────────────────────────────────
  const handleWithdraw = async () => {
    const amt = parseInt(amount, 10);
    const wallet = parseFloat(summary.balanceWallet || 0);

    if (!amt || amt < 100) {
      Alert.alert("Minimum ₹1000", "Minimum withdrawal amount is ₹1000");
      return;
    }
    // if (amt > wallet) {
    //   Alert.alert("Insufficient Balance", "Amount exceeds your wallet balance.");
    //   return;
    // }
    // if (!upiId || !upiId.includes("@")) {
    //   Alert.alert("UPI required", "Enter a valid UPI ID (e.g. name@bank).");
    //   return;
    // }

    setIsSubmitting(true);
    try {
      await withdrawalService.create({ amount: amt, upiId });
      setWithdrawModal(false);
      setAmount("");
      setUpiId("");
      await Promise.all([refreshUser?.(), loadData()]);
      Alert.alert(
        "Request Submitted",
        `₹${amt} withdrawal request submitted. It will be processed within 24 hours.`,
      );
    } catch (err) {
      console.log("withdraw error::",err)
      const msg =
        err?.data?.error ||
        err?.error ||
        "Failed to submit withdrawal. Please try again.";
      Alert.alert("Error", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── History modal ───────────────────────────────────────────────
  const openHistory = async () => {
    setHistoryModal(true);
    setHistoryLoading(true);
    try {
      const data = await withdrawalService.list({ limit: 20 });
      setWithdrawals(data?.items || []);
    } catch (err) {
      console.warn("Withdrawal history failed:", err);
      setWithdrawals([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  // ── Derived values for the active tab ───────────────────────────
  const activePeriodKey = TAB_TO_PERIOD[period];
  const bucket          = summary.periods?.[activePeriodKey] || {};
  const totalEarned     = bucket.totalEarned    ?? 0;
  const completedJobs   = bucket.completedJobs  ?? 0;
  const pendingPayment  = bucket.pendingPayment ?? 0;
  const avgPerJob       = completedJobs > 0
    ? Math.round(totalEarned / completedJobs)
    : 0;

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading earnings...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />

      {/* ── Header ─────────────────────────────────────────────── */}
      <View style={{ backgroundColor: C.orange, paddingTop: insets.top + 16,
        paddingHorizontal: 16, paddingBottom: 20,
        borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 14,
            backgroundColor: "rgba(255,255,255,0.15)",
            alignItems: "center", justifyContent: "center" }}>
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

      <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 12 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* ── Wallet card ─────────────────────────────────────── */}
          <View style={{ backgroundColor: C.dark, borderRadius: 20, padding: 18,
            marginBottom: 14 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <View>
                <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 12 }}>
                  Wallet Balance
                </Text>
                <Text style={{ color: C.white, fontSize: 34, fontWeight: "900", marginTop: 2 }}>
                  ₹{(summary?.balanceWallet || 0).toLocaleString("en-IN")}
                </Text>
                <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 11, marginTop: 2 }}>
                  Available for withdrawal
                </Text>
              </View>
              <View style={{ width: 44, height: 44, borderRadius: 14,
                backgroundColor: "rgba(255,107,53,0.2)",
                alignItems: "center", justifyContent: "center" }}>
                <IndianRupee size={22} color={C.orange} />
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                onPress={() => setWithdrawModal(true)}
                style={{ flex: 1, backgroundColor: C.orange, height: 44,
                  borderRadius: 12, alignItems: "center", justifyContent: "center" }}
              >
                <Text style={{ color: C.white, fontSize: 14, fontWeight: "800" }}>
                  Withdraw
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={openHistory}
                style={{ flex: 1, backgroundColor: "rgba(255,255,255,0.08)",
                  height: 44, borderRadius: 12,
                  alignItems: "center", justifyContent: "center",
                  borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" }}
              >
                <Text style={{ color: C.white, fontSize: 14, fontWeight: "700" }}>
                  History
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── Tabs ────────────────────────────────────────────── */}
          <View style={{ flexDirection: "row", backgroundColor: C.white,
            borderRadius: 14, padding: 4, marginBottom: 14,
            borderWidth: 1, borderColor: C.border }}>
            {TABS.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setPeriod(t)}
                style={{ flex: 1, paddingVertical: 8, borderRadius: 10,
                  backgroundColor: period === t ? C.orange : "transparent",
                  alignItems: "center" }}
              >
                <Text style={{ color: period === t ? C.white : C.text2,
                  fontSize: 13, fontWeight: "700" }}>
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Stat cards ──────────────────────────────────────── */}
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
            {[
              { label: "Earnings",  value: `₹${totalEarned.toLocaleString("en-IN")}`,
                color: C.success, icon: TrendingUp },
              { label: "Jobs Done", value: String(completedJobs),
                color: C.orange,  icon: Briefcase },
              { label: "Avg/Job",   value: `₹${avgPerJob}`,
                color: "#3B82F6", icon: Clock },
            ].map((s) => (
              <View key={s.label} style={{ flex: 1, backgroundColor: C.white,
                borderRadius: 14, padding: 12, alignItems: "center",
                borderWidth: 1, borderColor: C.border }}>
                <s.icon size={16} color={s.color} />
                <Text style={{ color: s.color, fontSize: 16, fontWeight: "900", marginTop: 4 }}>
                  {s.value}
                </Text>
                <Text style={{ color: C.text2, fontSize: 10, fontWeight: "600", marginTop: 2 }}>
                  {s.label}
                </Text>
              </View>
            ))}
          </View>

          {/* ── Pending banner ──────────────────────────────────── */}
          {pendingPayment > 0 && (
            <View style={{ backgroundColor: "#FEF3C7", borderRadius: 12,
              padding: 12, marginBottom: 14, flexDirection: "row", gap: 8,
              alignItems: "center" }}>
              <IndianRupee size={16} color="#92400E" />
              <Text style={{ color: "#92400E", fontSize: 12, fontWeight: "600" }}>
                ₹{pendingPayment.toLocaleString("en-IN")} pending payment
              </Text>
            </View>
          )}

          {/* ── Recent payments ─────────────────────────────────── */}
          <View style={{ flexDirection: "row", justifyContent: "space-between",
            alignItems: "center", marginBottom: 10 }}>
            <Text style={{ color: C.dark, fontSize: 15, fontWeight: "800" }}>
              Recent Payments
            </Text>
          </View>

          {transactions.length === 0 ? (
            <View style={{ padding: 20, alignItems: "center" }}>
              <Text style={{ color: C.text2 }}>No payments yet</Text>
            </View>
          ) : (
            transactions.slice(0, 5).map((tx, index) => {
              const isCredit = tx.status === "paid" || tx.status === "success";
              // Bookings payload nests the service under Booking.details
              const serviceName =
                tx?.Booking?.details?.serviceName ||
                tx?.Booking?.Service?.name ||
                "Job Payment";
              const when = tx.paidAt || tx.createdAt;

              return (
                <View key={tx.id || index} style={{ flexDirection: "row",
                  alignItems: "center", backgroundColor: C.white, padding: 12,
                  borderRadius: 14, marginBottom: 8,
                  borderWidth: 1, borderColor: C.border }}>
                  <View style={{ width: 40, height: 40, borderRadius: 12,
                    backgroundColor: isCredit ? "#DCFCE7" : "#FEE2E2",
                    alignItems: "center", justifyContent: "center", marginRight: 10 }}>
                    {isCredit
                      ? <ArrowDownLeft size={20} color={C.success} />
                      : <ArrowUpRight  size={20} color={C.error} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.dark, fontSize: 13, fontWeight: "700" }}
                      numberOfLines={1}>{serviceName}</Text>
                    <Text style={{ color: C.text2, fontSize: 11 }}>
                      {isCredit ? "Paid" : "Pending"}
                    </Text>
                    <Text style={{ color: C.text2, fontSize: 10, marginTop: 1 }}>
                      {when ? new Date(when).toLocaleDateString() : ""}
                    </Text>
                  </View>
                  <Text style={{ color: isCredit ? C.success : C.error,
                    fontSize: 15, fontWeight: "800" }}>
                    {isCredit ? "+" : "-"}₹{parseFloat(tx.amount || 0).toFixed(0)}
                  </Text>
                </View>
              );
            })
          )}
        </ScrollView>

        {/* ── Withdraw modal ────────────────────────────────────── */}
        <Modal visible={withdrawModal} transparent animationType="slide"
          onRequestClose={() => setWithdrawModal(false)}>
          {withdrawModal && (
            <WithdrawalSheet insets={insets}>
              {({ measureField, focusField }) => (
                <>
                  <View style={{ flexDirection: "row", justifyContent: "space-between",
                    alignItems: "center", marginBottom: 16 }}>
                    <Text style={{ color: C.dark, fontSize: 18, fontWeight: "900" }}>
                      Withdraw Funds
                    </Text>
                    <TouchableOpacity onPress={() => setWithdrawModal(false)}
                      style={{ width: 36, height: 36, borderRadius: 18,
                        backgroundColor: "#F4F6FA",
                        alignItems: "center", justifyContent: "center" }}>
                      <X size={18} color={C.dark} />
                    </TouchableOpacity>
                  </View>

                  <Text style={{ color: C.text2, fontSize: 13, marginBottom: 4 }}>
                    Available:{" "}
                    <Text style={{ color: C.dark, fontWeight: "800" }}>
                      ₹{(summary.balanceWallet || 0).toLocaleString("en-IN")}
                    </Text>
                  </Text>

                  <View
                    onLayout={event => measureField("amount", event)}
                    style={{ flexDirection: "row", alignItems: "center",
                    backgroundColor: "#F4F6FA", borderRadius: 12, height: 50,
                    borderWidth: 2, borderColor: C.orange,
                    paddingHorizontal: 14, gap: 8, marginBottom: 12 }}>
                    <Text style={{ color: C.dark, fontSize: 16, fontWeight: "700" }}>₹</Text>
                    <TextInput
                      placeholder="Enter amount"
                      value={amount}
                      onFocus={() => focusField("amount")}
                      onChangeText={setAmount}
                      keyboardType="number-pad"
                      style={{ flex: 1, fontSize: 18, fontWeight: "800", color: C.dark }}
                      placeholderTextColor="#B0B7C3"
                    />
                  </View>

                  <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
                    {[500, 1000, 2000].map((a) => (
                      <TouchableOpacity key={a} onPress={() => setAmount(String(a))}
                        style={{ flex: 1, paddingVertical: 8, borderRadius: 10,
                          borderWidth: 2,
                          borderColor: amount === String(a) ? C.orange : C.border,
                          backgroundColor: amount === String(a) ? "#FFF7F4" : C.white,
                          alignItems: "center" }}>
                        <Text style={{ color: amount === String(a) ? C.orange : C.dark,
                          fontSize: 13, fontWeight: "700" }}>₹{a}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <View
                    onLayout={event => measureField("upiId", event)}
                    style={{ flexDirection: "row", alignItems: "center",
                    backgroundColor: "#F4F6FA", borderRadius: 12, height: 50,
                    borderWidth: 2, borderColor: C.orange,
                    paddingHorizontal: 14, gap: 8, marginBottom: 16 }}>
                    <TextInput
                      placeholder="UPI ID (name@bank)"
                      value={upiId}
                      onFocus={() => focusField("upiId")}
                      onChangeText={setUpiId}
                      autoCapitalize="none"
                      style={{ flex: 1, fontSize: 15, fontWeight: "700", color: C.dark }}
                      placeholderTextColor="#B0B7C3"
                    />
                  </View>

                  <TouchableOpacity
                    onPress={handleWithdraw}
                    disabled={isSubmitting}
                    style={{ backgroundColor: C.orange, height: 48, borderRadius: 14,
                      alignItems: "center", justifyContent: "center",
                      opacity: isSubmitting ? 0.7 : 1 }}
                  >
                    {isSubmitting
                      ? <ActivityIndicator color={C.white} />
                      : <Text style={{ color: C.white, fontSize: 15, fontWeight: "800" }}>
                          Confirm Withdrawal
                        </Text>}
                  </TouchableOpacity>
                </>
              )}
            </WithdrawalSheet>
          )}
        </Modal>

        {/* ── Withdrawal history modal ──────────────────────────── */}
        <Modal visible={historyModal} transparent animationType="slide"
          onRequestClose={() => setHistoryModal(false)}>
          <View style={{ flex: 1, justifyContent: "flex-end",
            backgroundColor: "rgba(0,0,0,0.5)" }}>
            <View style={{ backgroundColor: C.white,
              borderTopLeftRadius: 28, borderTopRightRadius: 28,
              padding: 20, paddingBottom: insets.bottom + 20,
              maxHeight: "80%" }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between",
                alignItems: "center", marginBottom: 16 }}>
                <Text style={{ color: C.dark, fontSize: 18, fontWeight: "900" }}>
                  Withdrawal History
                </Text>
                <TouchableOpacity onPress={() => setHistoryModal(false)}
                  style={{ width: 36, height: 36, borderRadius: 18,
                    backgroundColor: "#F4F6FA",
                    alignItems: "center", justifyContent: "center" }}>
                  <X size={18} color={C.dark} />
                </TouchableOpacity>
              </View>

              {historyLoading ? (
                <ActivityIndicator color={C.orange} style={{ marginVertical: 30 }} />
              ) : withdrawals.length === 0 ? (
                <View style={{ padding: 24, alignItems: "center" }}>
                  <Text style={{ color: C.text2 }}>No withdrawal requests yet</Text>
                </View>
              ) : (
                <ScrollView showsVerticalScrollIndicator={false}>
                  {withdrawals.map((w) => {
                    const colorByStatus = {
                      pending:   "#F59E0B",
                      approved:  "#3B82F6",
                      completed: C.success,
                      rejected:  C.error,
                    };
                    const statusColor = colorByStatus[w.status] || C.text2;
                    return (
                      <View key={w.id} style={{ flexDirection: "row",
                        alignItems: "center", backgroundColor: C.white,
                        padding: 12, borderRadius: 14, marginBottom: 8,
                        borderWidth: 1, borderColor: C.border }}>
                        <View style={{ width: 40, height: 40, borderRadius: 12,
                          backgroundColor: "#F4F6FA",
                          alignItems: "center", justifyContent: "center",
                          marginRight: 10 }}>
                          <IndianRupee size={18} color={C.dark} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: C.dark, fontSize: 14, fontWeight: "800" }}>
                            ₹{parseFloat(w.amount || 0).toFixed(0)}
                          </Text>
                          <Text style={{ color: statusColor, fontSize: 11,
                            fontWeight: "700", textTransform: "capitalize" }}>
                            {w.status}
                          </Text>
                          <Text style={{ color: C.text2, fontSize: 10, marginTop: 1 }}>
                            {w.createdAt ? new Date(w.createdAt).toLocaleString() : ""}
                          </Text>
                          {w.rejectionReason ? (
                            <Text style={{ color: C.error, fontSize: 10, marginTop: 2 }}>
                              {w.rejectionReason}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
}
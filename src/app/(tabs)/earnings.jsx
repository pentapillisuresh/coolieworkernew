<<<<<<< HEAD
import { useState, useEffect, useCallback, useRef } from "react";
import { View, Text, ScrollView, TouchableOpacity, Dimensions, Modal,
  Keyboard, Platform, TextInput, Alert, StatusBar, RefreshControl, ActivityIndicator } from "react-native";
=======
import { useState, useEffect, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, Dimensions, Modal, TextInput, Alert, StatusBar, RefreshControl, ActivityIndicator, KeyboardAvoidingView, Platform, Keyboard } from "react-native";
>>>>>>> 7f6d343 (rrr)
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TrendingUp, ArrowDownLeft, ArrowUpRight, X, IndianRupee, Wallet, Briefcase, Clock, CheckCircle, XCircle, Hourglass, ChevronRight } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import earningsService from "@/services/earningsService";
import withdrawalService from "@/services/withdrawalService";

const { width } = Dimensions.get("window");
const C = {
  orange: "#FF6B35", white: "#FFFFFF", bg: "#F4F6FA", text2: "#6B7280",
  border: "#E5E7EB", success: "#10B981", error: "#EF4444", dark: "#1A1A2E",
  warning: "#F59E0B", blue: "#3B82F6",
};

const TABS = ["Today", "Weekly", "Monthly"];
const TAB_TO_PERIOD = { Today: "day", Weekly: "week", Monthly: "month" };
const MIN_WITHDRAW = 100;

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
  const [historyModal, setHistoryModal] = useState(false);
  const [historyFilter, setHistoryFilter] = useState("all");   // all | pending | approved | completed | rejected
  const [amount, setAmount] = useState("");
  const [upiId, setUpiId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [summary, setSummary] = useState({
    periods: {
      day: { totalEarned: 0, pendingPayment: 0, completedJobs: 0 },
      week: { totalEarned: 0, pendingPayment: 0, completedJobs: 0 },
      month: { totalEarned: 0, pendingPayment: 0, completedJobs: 0 },
      allTime: { totalEarned: 0, pendingPayment: 0, completedJobs: 0 },
    },
    totalJobs: 0,
    totalEarned: 0,
    walletBalance: 0,
    pendingWithdraw: 0,
    availableBalance: 0,
    pendingPayment: 0,
    completedJobs: 0,
  });

  const [transactions, setTransactions] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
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

      // Pre-load withdrawal history for the counts on the wallet card
      try {
        const w = await withdrawalService.list({ limit: 100 });
        setWithdrawals(w?.items || []);
      } catch { /* non-fatal */ }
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

  // ─── Derived wallet values ─────────────────────────────────────
  const walletBalance = parseFloat(
    summary.walletBalance ?? summary.balanceWallet ?? 0,
  );
  const pendingWithdraw = parseFloat(summary.pendingWithdraw ?? 0);
  const availableBalance = parseFloat(
    summary.availableBalance ?? Math.max(0, walletBalance - pendingWithdraw),
  );

  // ─── Withdrawal status counts (from loaded list) ───────────────
  const withdrawalCounts = withdrawals.reduce(
    (acc, w) => {
      acc.all += 1;
      if (w.status === "pending") acc.pending += 1;
      if (w.status === "approved") acc.approved += 1;
      if (w.status === "completed") acc.completed += 1;
      if (w.status === "rejected") acc.rejected += 1;
      return acc;
    },
    { all: 0, pending: 0, approved: 0, completed: 0, rejected: 0 },
  );
  const cancelPending = async () => {
    const pending = withdrawals.find((w) => w.status === "pending");
    if (!pending) return;
    try {
      await withdrawalService.cancel(pending.id);
      await loadData();
      Alert.alert("Cancelled", "Your withdrawal request has been cancelled.");
    } catch (err) {
      Alert.alert("Error", err.error || "Could not cancel");
    }
  };

  // ─── Open withdraw sheet ───────────────────────────────────────
  const openWithdraw = async () => {
    // Optional — refresh available balance right before opening
    try {
      const b = await withdrawalService.getBalance();
      setSummary((prev) => ({
        ...prev,
        walletBalance: b.walletBalance,
        pendingWithdraw: b.pendingWithdraw,
        availableBalance: b.availableBalance,
      }));
    } catch { /* silent — use cached */ }

    if (availableBalance < MIN_WITHDRAW) {
      Alert.alert(
        "Minimum Balance",
        `You need at least ₹${MIN_WITHDRAW} available to withdraw. Current available: ₹${availableBalance.toFixed(0)}`,
      );
      return;
    }
    setAmount("");
    setUpiId("");
    setWithdrawModal(true);
  };

  // ─── Submit withdrawal ─────────────────────────────────────────
  const handleWithdraw = async () => {
    const amt = parseInt(amount, 10);

    if (!amt || amt < MIN_WITHDRAW) {
      Alert.alert("Minimum ₹" + MIN_WITHDRAW, `Minimum withdrawal is ₹${MIN_WITHDRAW}`);
      return;
    }

    if (amt > availableBalance) {
      Alert.alert(
        "Insufficient Balance",
        `You can withdraw up to ₹${availableBalance.toFixed(0)}`,
      );
      return;
    }

    if (!upiId || !upiId.includes("@")) {
      Alert.alert("UPI Required", "Enter a valid UPI ID (e.g. name@bank)");
      return;
    }

    setIsSubmitting(true);
    try {
      await withdrawalService.create({ amount: amt, upiId: upiId.trim() });

      Keyboard.dismiss();
      setWithdrawModal(false);
      setAmount("");
      setUpiId("");

      // Re-fetch wallet + withdrawal list
      await Promise.all([refreshUser?.(), loadData()]);

      Alert.alert(
        "Request Submitted",
        `₹${amt} withdrawal request submitted.\n\nIt will be processed within 24 hours.`,
      );
    } catch (err) {
      console.log("withdraw error::", err);
      const msg =
        err?.response?.data?.error ||
        err?.data?.error ||
        err?.error ||
        "Failed to submit withdrawal. Please try again.";
      Alert.alert("Error", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ─── History modal ─────────────────────────────────────────────
  const openHistory = async () => {
    setHistoryModal(true);
    setHistoryLoading(true);
    setHistoryFilter("all");
    try {
      const data = await withdrawalService.list({ limit: 100 });
      setWithdrawals(data?.items || []);
    } catch (err) {
      console.warn("Withdrawal history failed:", err);
      setWithdrawals([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  // ─── Filtered history list ─────────────────────────────────────
  const filteredWithdrawals = withdrawals.filter((w) => {
    if (historyFilter === "all") return true;
    return w.status === historyFilter;
  });

  // ─── Period stats ──────────────────────────────────────────────
  const activePeriodKey = TAB_TO_PERIOD[period];
  const bucket = summary.periods?.[activePeriodKey] || {};
  const totalEarned = bucket.totalEarned ?? 0;
  const completedJobs = bucket.completedJobs ?? 0;
  const pendingPayment = bucket.pendingPayment ?? 0;
  const avgPerJob = completedJobs > 0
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
      <View style={{
        backgroundColor: C.orange, paddingTop: insets.top + 16,
        paddingHorizontal: 16, paddingBottom: 20,
        borderBottomLeftRadius: 32, borderBottomRightRadius: 32,
      }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{
            width: 44, height: 44, borderRadius: 14,
            backgroundColor: "rgba(255,255,255,0.15)",
            alignItems: "center", justifyContent: "center",
          }}>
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
          <View style={{ backgroundColor: C.dark, borderRadius: 20, padding: 18, marginBottom: 14 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 12 }}>
                  Available Balance
                </Text>
                <Text style={{ color: C.white, fontSize: 34, fontWeight: "900", marginTop: 2 }}>
                  ₹{availableBalance.toLocaleString("en-IN")}
                </Text>
                <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 11, marginTop: 2 }}>
                  {pendingWithdraw > 0
                    ? `₹${pendingWithdraw.toLocaleString("en-IN")} held for pending requests`
                    : "Ready for withdrawal"}
                </Text>
              </View>
              <View style={{
                width: 44, height: 44, borderRadius: 14,
                backgroundColor: "rgba(255,107,53,0.2)",
                alignItems: "center", justifyContent: "center",
              }}>
                <IndianRupee size={22} color={C.orange} />
              </View>
            </View>

            {/* Wallet + pending breakdown */}
            <View style={{
              flexDirection: "row",
              backgroundColor: "rgba(255,255,255,0.05)",
              borderRadius: 10,
              padding: 10,
              marginTop: 12,
              gap: 10,
            }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 10 }}>Wallet</Text>
                <Text style={{ color: C.white, fontSize: 14, fontWeight: "800" }}>
                  ₹{walletBalance.toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={{ width: 1, backgroundColor: "rgba(255,255,255,0.1)" }} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 10 }}>Pending</Text>
                <Text style={{ color: C.warning, fontSize: 14, fontWeight: "800" }}>
                  ₹{pendingWithdraw.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                onPress={openWithdraw}
                disabled={availableBalance < MIN_WITHDRAW}
                style={{
                  flex: 1,
                  backgroundColor: availableBalance < MIN_WITHDRAW ? "#4B5563" : C.orange,
                  height: 44,
                  borderRadius: 12,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: C.white, fontSize: 14, fontWeight: "800" }}>
                  Withdraw
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={openHistory}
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
                  History{withdrawalCounts.all > 0 ? ` (${withdrawalCounts.all})` : ""}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── Withdrawal counts summary ───────────────────────── */}
          <View style={{
            backgroundColor: C.white, borderRadius: 14, padding: 12,
            marginBottom: 14, borderWidth: 1, borderColor: C.border,
            flexDirection: "row", gap: 8,
          }}>
            {[
              { label: "Pending", count: withdrawalCounts.pending, color: C.warning, icon: Hourglass },
              { label: "Approved", count: withdrawalCounts.approved, color: C.blue, icon: CheckCircle },
              { label: "Completed", count: withdrawalCounts.completed, color: C.success, icon: CheckCircle },
              { label: "Rejected", count: withdrawalCounts.rejected, color: C.error, icon: XCircle },
            ].map((s) => (
              <TouchableOpacity
                key={s.label}
                onPress={() => { openHistory(); setHistoryFilter(s.label.toLowerCase()); }}
                style={{ flex: 1, alignItems: "center", paddingVertical: 4 }}
              >
                <s.icon size={14} color={s.color} />
                <Text style={{ color: s.color, fontSize: 15, fontWeight: "900", marginTop: 3 }}>
                  {s.count}
                </Text>
                <Text style={{ color: C.text2, fontSize: 9, fontWeight: "600", marginTop: 1 }}>
                  {s.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Tabs ────────────────────────────────────────────── */}
          <View style={{
            flexDirection: "row", backgroundColor: C.white,
            borderRadius: 14, padding: 4, marginBottom: 14,
            borderWidth: 1, borderColor: C.border,
          }}>
            {TABS.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setPeriod(t)}
                style={{
                  flex: 1, paddingVertical: 8, borderRadius: 10,
                  backgroundColor: period === t ? C.orange : "transparent",
                  alignItems: "center",
                }}
              >
                <Text style={{
                  color: period === t ? C.white : C.text2,
                  fontSize: 13, fontWeight: "700",
                }}>
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Stat cards ──────────────────────────────────────── */}
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
            {[
              { label: "Your Earnings", value: `₹${totalEarned.toLocaleString("en-IN")}`, color: C.success, icon: TrendingUp },
              { label: "Jobs Done", value: String(completedJobs), color: C.orange, icon: Briefcase },
              { label: "Avg/Job", value: `₹${avgPerJob}`, color: C.blue, icon: Clock },
            ].map((s) => (
              <View key={s.label} style={{
                flex: 1, backgroundColor: C.white,
                borderRadius: 14, padding: 12, alignItems: "center",
                borderWidth: 1, borderColor: C.border,
              }}>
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
            <View style={{
              backgroundColor: "#FEF3C7", borderRadius: 12,
              padding: 12, marginBottom: 14, flexDirection: "row",
              gap: 8, alignItems: "center",
            }}>
              <IndianRupee size={16} color="#92400E" />
              <Text style={{ color: "#92400E", fontSize: 12, fontWeight: "600" }}>
                ₹{pendingPayment.toLocaleString("en-IN")} pending payment
              </Text>
            </View>
          )}

          {/* ── Recent payments ─────────────────────────────────── */}
          <View style={{
            flexDirection: "row", justifyContent: "space-between",
            alignItems: "center", marginBottom: 10,
          }}>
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
              const workerEarning =
                parseFloat(tx.workerEarning) ||
                (tx.servicePrice || tx.totalAmount
                  ? parseFloat(tx.servicePrice || tx.totalAmount) * 0.85
                  : 0);
              const serviceName =
                tx?.Booking?.details?.serviceName ||
                tx?.Booking?.Service?.name ||
                "Job Payment";
              const when = tx.paidAt || tx.completedAt || tx.createdAt;

              return (
                <View key={tx.id || index} style={{
                  flexDirection: "row", alignItems: "center",
                  backgroundColor: C.white, padding: 12,
                  borderRadius: 14, marginBottom: 8,
                  borderWidth: 1, borderColor: C.border,
                }}>
                  <View style={{
                    width: 40, height: 40, borderRadius: 12,
                    backgroundColor: isCredit ? "#DCFCE7" : "#FEE2E2",
                    alignItems: "center", justifyContent: "center",
                    marginRight: 10,
                  }}>
                    {isCredit
                      ? <ArrowDownLeft size={20} color={C.success} />
                      : <ArrowUpRight size={20} color={C.error} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.dark, fontSize: 13, fontWeight: "700" }} numberOfLines={1}>
                      {serviceName}
                    </Text>
                    <Text style={{ color: C.text2, fontSize: 11 }}>
                      {isCredit ? "Paid · 85% commission" : "Pending payment"}
                    </Text>
                    <Text style={{ color: C.text2, fontSize: 10, marginTop: 1 }}>
                      {when ? new Date(when).toLocaleDateString() : ""}
                    </Text>
                  </View>
                  <Text style={{
                    color: isCredit ? C.success : C.error,
                    fontSize: 15, fontWeight: "800",
                  }}>
                    {isCredit ? "+" : "−"}₹{Math.round(workerEarning)}
                  </Text>
                </View>
              );
            })
          )}
        </ScrollView>
      </View>

      {/* ═══════════════════════════════════════════════════════════
          WITHDRAW MODAL (bottom sheet)
      ═══════════════════════════════════════════════════════════ */}
      <Modal
        visible={withdrawModal}
        transparent
        animationType="slide"
        onRequestClose={() => !isSubmitting && setWithdrawModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={Keyboard.dismiss}
            style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" }}
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => { }}
              style={{
                backgroundColor: C.white,
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                padding: 24,
                paddingBottom: insets.bottom + 24,
                maxHeight: "90%",
              }}
            >
              {/* Handle bar */}
              <View style={{
                width: 40, height: 4, borderRadius: 2,
                backgroundColor: "#E5E7EB",
                alignSelf: "center", marginBottom: 16,
              }} />

              {/* Header */}
              <View style={{
                flexDirection: "row", justifyContent: "space-between",
                alignItems: "center", marginBottom: 20,
              }}>
                <View>
                  <Text style={{ color: C.dark, fontSize: 18, fontWeight: "900" }}>
                    Withdraw Funds
                  </Text>
                  <Text style={{ color: C.text2, fontSize: 12, marginTop: 2 }}>
                    Transfer to your UPI
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => !isSubmitting && setWithdrawModal(false)}
                  disabled={isSubmitting}
                  style={{
                    width: 36, height: 36, borderRadius: 18,
                    backgroundColor: "#F4F6FA",
                    alignItems: "center", justifyContent: "center",
                  }}
                >
                  <X size={18} color={C.dark} />
                </TouchableOpacity>
              </View>

              {/* Available balance summary */}
              <View style={{
                backgroundColor: "#F4F6FA", borderRadius: 14,
                padding: 14, marginBottom: 16,
              }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                  <Text style={{ color: C.text2, fontSize: 12 }}>Available balance</Text>
                  <Text style={{ color: C.dark, fontSize: 13, fontWeight: "800" }}>
                    ₹{availableBalance.toLocaleString("en-IN")}
                  </Text>
                </View>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
                  <Text style={{ color: C.text2, fontSize: 12 }}>Wallet</Text>
                  <Text style={{ color: C.dark, fontSize: 13, fontWeight: "700" }}>
                    ₹{walletBalance.toLocaleString("en-IN")}
                  </Text>
                </View>
                {pendingWithdraw > 0 && (
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={{ color: C.warning, fontSize: 12 }}>Already pending</Text>
                    <Text style={{ color: C.warning, fontSize: 13, fontWeight: "700" }}>
                      −₹{pendingWithdraw.toLocaleString("en-IN")}
                    </Text>
                  </View>
                )}
              </View>

              {/* Amount input */}
              <Text style={{
                color: C.dark, fontSize: 12, fontWeight: "700",
                marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5,
              }}>
                Amount to withdraw
              </Text>
              <View style={{
                flexDirection: "row", alignItems: "center",
                backgroundColor: "#F4F6FA", borderRadius: 12, height: 56,
                borderWidth: 2, borderColor: C.orange,
                paddingHorizontal: 16, gap: 8, marginBottom: 8,
              }}>
                <Text style={{ color: C.dark, fontSize: 20, fontWeight: "700" }}>₹</Text>
                <TextInput
                  placeholder="0"
                  value={amount}
                  onChangeText={(t) =>
                    setAmount(t.replace(/\D/g, "").slice(0, 8))
                  }
                  keyboardType="number-pad"
                  editable={!isSubmitting}
                  style={{
                    flex: 1, fontSize: 24, fontWeight: "800",
                    color: C.dark,
                  }}
                  placeholderTextColor="#B0B7C3"
                />
                <TouchableOpacity
                  onPress={() => setAmount(String(Math.floor(availableBalance)))}
                  disabled={isSubmitting}
                  style={{
                    backgroundColor: C.orange + "20",
                    paddingHorizontal: 10, paddingVertical: 6,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ color: C.orange, fontSize: 11, fontWeight: "800" }}>
                    MAX
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Inline validation error */}
              {amount && parseInt(amount, 10) > availableBalance && (
                <Text style={{ color: C.error, fontSize: 11, marginBottom: 8 }}>
                  Amount exceeds available balance of ₹{availableBalance.toFixed(0)}
                </Text>
              )}
              {amount && parseInt(amount, 10) < MIN_WITHDRAW && parseInt(amount, 10) > 0 && (
                <Text style={{ color: C.error, fontSize: 11, marginBottom: 8 }}>
                  Minimum withdrawal is ₹{MIN_WITHDRAW}
                </Text>
              )}

              {/* Quick-select chips */}
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
                {[500, 1000, 2000].map((a) => {
                  const disabled = a > availableBalance;
                  const selected = amount === String(a);
                  return (
                    <TouchableOpacity
                      key={a}
                      onPress={() => !disabled && setAmount(String(a))}
                      disabled={disabled || isSubmitting}
                      style={{
                        flex: 1, paddingVertical: 10, borderRadius: 10,
                        borderWidth: 2,
                        borderColor: selected ? C.orange : C.border,
                        backgroundColor: selected ? "#FFF7F4" : C.white,
                        alignItems: "center",
                        opacity: disabled ? 0.4 : 1,
                      }}
                    >
                      <Text style={{
                        color: selected ? C.orange : C.dark,
                        fontSize: 13, fontWeight: "700",
                      }}>
                        ₹{a}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* UPI ID input */}
              <Text style={{
                color: C.dark, fontSize: 12, fontWeight: "700",
                marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5,
              }}>
                UPI ID
              </Text>
              <View style={{
                flexDirection: "row", alignItems: "center",
                backgroundColor: "#F4F6FA", borderRadius: 12, height: 52,
                borderWidth: 2, borderColor: C.orange,
                paddingHorizontal: 16, marginBottom: 20,
              }}>
                <TextInput
                  placeholder="name@bank"
                  value={upiId}
                  onChangeText={setUpiId}
                  autoCapitalize="none"
                  editable={!isSubmitting}
                  style={{ flex: 1, fontSize: 15, fontWeight: "700", color: C.dark }}
                  placeholderTextColor="#B0B7C3"
                />
              </View>

              {/* Submit button */}
              <TouchableOpacity
                onPress={handleWithdraw}
                disabled={
                  isSubmitting ||
                  !amount ||
                  parseInt(amount, 10) < MIN_WITHDRAW ||
                  parseInt(amount, 10) > availableBalance ||
                  !upiId ||
                  !upiId.includes("@")
                }
                style={{
                  backgroundColor:
                    isSubmitting ||
                      !amount ||
                      parseInt(amount, 10) < MIN_WITHDRAW ||
                      parseInt(amount, 10) > availableBalance ||
                      !upiId ||
                      !upiId.includes("@")
                      ? "#9CA3AF"
                      : C.orange,
                  height: 52, borderRadius: 14,
                  alignItems: "center", justifyContent: "center",
                  flexDirection: "row", gap: 8,
                }}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={C.white} />
                ) : (
                  <>
                    <Wallet size={18} color={C.white} />
                    <Text style={{ color: C.white, fontSize: 15, fontWeight: "800" }}>
                      Submit Withdrawal Request
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <Text style={{
                color: C.text2, fontSize: 11, textAlign: "center",
                marginTop: 12, lineHeight: 16,
              }}>
                Requests are processed within 24 hours.{"\n"}
                You cannot submit another request while one is pending.
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>

      {/* ═══════════════════════════════════════════════════════════
          WITHDRAWAL HISTORY MODAL (with status filters)
      ═══════════════════════════════════════════════════════════ */}
      <Modal
        visible={historyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setHistoryModal(false)}
      >
        <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" }}>
          <View style={{
            backgroundColor: C.white,
            borderTopLeftRadius: 28, borderTopRightRadius: 28,
            padding: 20, paddingBottom: insets.bottom + 20,
            maxHeight: "85%",
          }}>
            {/* Handle */}
            <View style={{
              width: 40, height: 4, borderRadius: 2,
              backgroundColor: "#E5E7EB",
              alignSelf: "center", marginBottom: 12,
            }} />

            {/* Header */}
            <View style={{
              flexDirection: "row", justifyContent: "space-between",
              alignItems: "center", marginBottom: 16,
            }}>
              <View>
                <Text style={{ color: C.dark, fontSize: 18, fontWeight: "900" }}>
                  Withdrawal History
                </Text>
                <Text style={{ color: C.text2, fontSize: 12, marginTop: 2 }}>
                  {withdrawalCounts.all} total requests
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setHistoryModal(false)}
                style={{
                  width: 36, height: 36, borderRadius: 18,
                  backgroundColor: "#F4F6FA",
                  alignItems: "center", justifyContent: "center",
                }}
              >
                <X size={18} color={C.dark} />
              </TouchableOpacity>
            </View>

            {/* Status filter chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 12, flexGrow: 0 }}
              contentContainerStyle={{ gap: 8 }}
            >
              {[
                { id: "all", label: "All", count: withdrawalCounts.all },
                { id: "pending", label: "Pending", count: withdrawalCounts.pending, color: C.warning },
                { id: "approved", label: "Approved", count: withdrawalCounts.approved, color: C.blue },
                { id: "completed", label: "Completed", count: withdrawalCounts.completed, color: C.success },
                { id: "rejected", label: "Rejected", count: withdrawalCounts.rejected, color: C.error },
              ].map((f) => {
                const active = historyFilter === f.id;
                return (
                  <TouchableOpacity
                    key={f.id}
                    onPress={() => setHistoryFilter(f.id)}
                    style={{
                      paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
                      backgroundColor: active
                        ? (f.color || C.orange) + "20"
                        : "#F4F6FA",
                      borderWidth: 1,
                      borderColor: active
                        ? (f.color || C.orange)
                        : C.border,
                      flexDirection: "row", alignItems: "center", gap: 6,
                    }}
                  >
                    <Text style={{
                      color: active ? (f.color || C.orange) : C.text2,
                      fontSize: 12, fontWeight: "700",
                    }}>
                      {f.label}
                    </Text>
                    <View style={{
                      backgroundColor: active ? (f.color || C.orange) : "#E5E7EB",
                      borderRadius: 8, minWidth: 16, height: 16,
                      alignItems: "center", justifyContent: "center",
                      paddingHorizontal: 4,
                    }}>
                      <Text style={{
                        color: active ? C.white : C.text2,
                        fontSize: 9, fontWeight: "900",
                      }}>
                        {f.count}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* List */}
            {historyLoading ? (
              <ActivityIndicator color={C.orange} style={{ marginVertical: 40 }} />
            ) : filteredWithdrawals.length === 0 ? (
              <View style={{ padding: 32, alignItems: "center" }}>
                <Hourglass size={32} color="#D1D5DB" />
                <Text style={{ color: C.text2, marginTop: 12, textAlign: "center" }}>
                  {historyFilter === "all"
                    ? "No withdrawal requests yet"
                    : `No ${historyFilter} requests`}
                </Text>
              </View>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 8 }}
              >
                {filteredWithdrawals.map((w) => {
                  const colorByStatus = {
                    pending: C.warning,
                    approved: C.blue,
                    completed: C.success,
                    rejected: C.error,
                  };
                  const iconByStatus = {
                    pending: Hourglass,
                    approved: CheckCircle,
                    completed: CheckCircle,
                    rejected: XCircle,
                  };
                  const statusColor = colorByStatus[w.status] || C.text2;
                  const StatusIcon = iconByStatus[w.status] || Hourglass;

                  return (
                    <View key={w.id} style={{
                      flexDirection: "row", alignItems: "center",
                      backgroundColor: C.white, padding: 12,
                      borderRadius: 14, marginBottom: 8,
                      borderWidth: 1, borderColor: C.border,
                    }}>
                      <View style={{
                        width: 42, height: 42, borderRadius: 12,
                        backgroundColor: statusColor + "15",
                        alignItems: "center", justifyContent: "center",
                        marginRight: 12,
                      }}>
                        <StatusIcon size={18} color={statusColor} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: C.dark, fontSize: 15, fontWeight: "800" }}>
                          ₹{parseFloat(w.amount || 0).toFixed(0)}
                        </Text>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}>
                          <View style={{
                            width: 6, height: 6, borderRadius: 3,
                            backgroundColor: statusColor,
                          }} />
                          <Text style={{
                            color: statusColor, fontSize: 11,
                            fontWeight: "700", textTransform: "capitalize",
                          }}>
                            {w.status}
                          </Text>
                        </View>
                        <Text style={{ color: C.text2, fontSize: 10, marginTop: 2 }}>
                          {w.createdAt ? new Date(w.createdAt).toLocaleString() : ""}
                        </Text>
                        {w.upiId && (
                          <Text style={{ color: C.text2, fontSize: 10, marginTop: 1 }}>
                            UPI: {w.upiId}
                          </Text>
                        )}
                        {w.rejectionReason && (
                          <Text style={{ color: C.error, fontSize: 10, marginTop: 2 }}>
                            {w.rejectionReason}
                          </Text>
                        )}
                      </View>
                      <Text style={{
                        color: statusColor, fontSize: 12, fontWeight: "800",
                        textTransform: "capitalize",
                      }}>
                        {w.status}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
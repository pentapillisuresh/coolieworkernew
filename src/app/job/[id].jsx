import React, { useState, useEffect, useCallback, useRef } from "react";
import { View, Text, ScrollView, TouchableOpacity, Linking, Alert, StatusBar, ActivityIndicator,FlatList, TextInput, Dimensions,Modal,KeyboardAvoidingView,Platform } from "react-native";
import { useLocalSearchParams, useRouter,useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft,Send, Phone, MessageSquare, Navigation, MapPin, Clock, Calendar, Star, FileText, X, CheckCircle, Camera } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import jobService from "@/services/jobService";
import useAppStore from "@/store/useAppStore";
import { useWorkerJob } from "@/hooks/useWorkerJob";
import { useWorkerLocation } from "../../hooks/useWorkerTracking";
import { socketService } from "@/services/websocket/socket";
import SignedImage from "@/components/SignedImage";
import api from '../../services/api';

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
  warning: "#F59E0B",
  purple: "#8B5CF6",
};

// ─── Status config (underscore keys — matches backend ENUM) ─────
const STATUS_CONFIG = {
  pending: { label: "PENDING", color: "#6B7280", bg: "#F3F4F6" },
  assigned: { label: "ASSIGNED", color: "#2563EB", bg: "#DBEAFE" },
  accepted: { label: "ACCEPTED", color: "#10B981", bg: "#DCFCE7" },
  on_the_way: { label: "ON THE WAY", color: "#8B5CF6", bg: "#EDE9FE" },
  arrived: { label: "ARRIVED", color: "#F59E0B", bg: "#FEF3C7" },
  in_progress: { label: "IN PROGRESS", color: "#8B5CF6", bg: "#EDE9FE" },
  completed: { label: "COMPLETED", color: "#10B981", bg: "#DCFCE7" },
  cancelled: { label: "CANCELLED", color: "#EF4444", bg: "#FEE2E2" },
};

const PROGRESS_STEPS = [
  { key: "assigned", label: "Assigned" },
  { key: "accepted", label: "Accepted" },
  { key: "on_the_way", label: "On the Way" },
  { key: "arrived", label: "Arrived" },
  { key: "in_progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
];

const getProgressIndex = (status) => {
  const idx = PROGRESS_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
};

// Normalize any status to underscore form
const normalize = (s) => String(s || "pending").trim().replace(/-/g, "_");

export default function JobDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setActiveJob } = useAppStore();
  const currentUserId = useAppStore((s) => s.user?.id);
  const jobId = Array.isArray(id) ? id[0] : id;

  // ─── Local state ───
  const [job, setJob] = useState(null);
  const [bookingId, setBookingId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [otp, setOtp] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [beforePhotos, setBeforePhotos] = useState([]);
  const [afterPhotos, setAfterPhotos] = useState([]);

// ─── Chat state ───
const [showChat, setShowChat] = useState(false);
const [messages, setMessages] = useState([]);
const [messageText, setMessageText] = useState("");
const [chatLoading, setChatLoading] = useState(false);
const [unreadCount, setUnreadCount] = useState(0);
const [sending, setSending] = useState(false);

const mountedRef = useRef(true);
const flatListRef = useRef(null);

  // ─── Load job from REST (source of truth for static data) ───
  const loadJob = useCallback(async () => {
    if (!jobId) return;
    try {
      const res = await jobService.getJobById(jobId);
      const data = res?.data || res;
      if (!mountedRef.current || !data) return;

      setJob(data);
      setBookingId(Number(data.bookingId) || null);
      setBeforePhotos(data.beforePhotos || []);
      setAfterPhotos(data.afterPhotos || []);
    } catch (err) {
      console.error("Load job error:", err);
      if (mountedRef.current) {
        Alert.alert("Error", "Failed to load job details.");
      }
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  }, [jobId]);

  useFocusEffect(
    useCallback(() => {
      if (!jobId) return;
  
      loadJob();
  
      return () => {
        // Optional cleanup
      };
    }, [jobId, loadJob])
  );
  // ─── Socket hook — live status updates ───
  const { jobStatus, isConnected, updateJobStatus } = useWorkerJob(bookingId);

  // Merge socket status over REST status
  const currentStatus = normalize(
    jobStatus || job?.status || "pending"
  );

  // ─── Location hook — starts when on-the-way, stops otherwise ───
  useWorkerLocation(bookingId, currentStatus);

  // Sync socket status into local `job` object (for UI that reads job.status)

  useEffect(() => {
    if (!jobStatus) return;
  
    const normalizedStatus = normalize(jobStatus);
  
    setJob((prev) => {
      if (!prev || normalize(prev.status) === normalizedStatus) {
        return prev;
      }
  
      return {
        ...prev,
        status: normalizedStatus,
      };
    });
  }, [jobStatus]);
  // ─── Chat: load history when modal opens ───
  const loadChatHistory = useCallback(async () => {
    if (!bookingId) return;
    setChatLoading(true);
    try {
      const res = await api.get(`/chat/${bookingId}/messages?page=1&limit=100`);
      const items = res?.data?.data?.items || [];
      setMessages(items);

      // Mark all as read
      await api.post(`/chat/${bookingId}/read`).catch(() => {});
      setUnreadCount(0);
    } catch (err) {
      console.warn("Failed to load chat history:", err?.message);
    } finally {
      setChatLoading(false);
    }
  }, [bookingId]);

  // ─── Chat: unread counter on mount ───
  useEffect(() => {
    if (!bookingId || !currentUserId) return;
    const loadUnread = async () => {
      try {
        const res = await api.get(`/chat/${bookingId}/messages?page=1&limit=100`);
        const items = res?.data?.data?.items || [];
        const unread = items.filter(
          (m) => m.senderId !== currentUserId && !m.readAt,
        ).length;
        setUnreadCount(unread);
      } catch { /* silent */ }
    };
    loadUnread();
  }, [bookingId, currentUserId]);

  // ─── Chat: real-time incoming ───
  useEffect(() => {
    if (!bookingId) return;
    const unsub = socketService.on("chat-message", async (data) => {
      if (Number(data.bookingId) !== Number(bookingId)) return;

      // Deduplicate
      setMessages((prev) => {
        if (prev.some((m) => m.id && m.id === data.id)) return prev;
        return [...prev, data];
      });

      // Increment unread if modal closed and not my message
      if (!showChat && data.senderId !== currentUserId) {
        setUnreadCount((n) => n + 1);
      }

      // Mark read if modal open
      if (showChat && data.senderId !== currentUserId) {
        await api.post(`/chat/${bookingId}/read`).catch(() => {});
      }
    });
    return unsub;
  }, [bookingId, showChat, currentUserId]);

  // ─── Chat: auto-scroll ───
  useEffect(() => {
    if (showChat && messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages, showChat]);

  const openChat = async () => {
    setShowChat(true);
    await loadChatHistory();
  };

  const handleSendMessage = async () => {
    const message = messageText.trim();
    if (!message) return;
    if (!isConnected) return Alert.alert("Connection", "Waiting for connection...");

    setSending(true);
    try {
      await socketService.sendChatMessage(Number(bookingId), message);
      setMessageText("");
    } finally {
      setSending(false);
    }
  };

  // ─── Actions ───
  const handleAccept = useCallback(async () => {
    if (isProcessing || !bookingId) return;
    setIsProcessing(true);
    try {
      const ok = await updateJobStatus("accepted");
      if (!ok) throw new Error("Unable to accept job.");
      setActiveJob(jobId);
      Alert.alert("Job Accepted", "You can now start navigation.");
    } catch (e) {
      Alert.alert("Error", e?.message || "Failed to accept job.");
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing, bookingId, updateJobStatus, setActiveJob, jobId]);

  const handleReject = useCallback(() => {
    Alert.alert("Decline Job?", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Decline", style: "destructive",
        onPress: async () => {
          if (isProcessing || !bookingId) return;
          setIsProcessing(true);
          try {
            const ok = await updateJobStatus("rejected");
            if (!ok) throw new Error("Unable to decline.");
            router.back();
          } catch (e) {
            Alert.alert("Error", e?.message || "Failed to decline.");
          } finally {
            setIsProcessing(false);
          }
        },
      },
    ]);
  }, [isProcessing, bookingId, updateJobStatus, router]);

  const handleStartJourney = useCallback(async () => {
    if (isProcessing || !bookingId) return;
    setIsProcessing(true);
    try {
      const ok = await updateJobStatus("on-the-way");
      if (!ok) throw new Error("Unable to start journey.");
      // useWorkerLocation will auto-start when status becomes on-the-way
    } catch (e) {
      Alert.alert("Error", e?.message || "Failed to start journey.");
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing, bookingId, updateJobStatus]);

  const handleArrived = useCallback(async () => {
    if (isProcessing || !bookingId) return;
    setIsProcessing(true);
    try {
      const ok = await updateJobStatus("arrived");
      if (!ok) throw new Error("Unable to mark arrived.");
    } catch (e) {
      Alert.alert("Error", e?.message || "Failed to mark arrived.");
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing, bookingId, updateJobStatus]);

  const handleVerifyOTP = useCallback(async () => {
    if (!otp || otp.length !== 6) {
      return Alert.alert("Invalid OTP", "Enter the 6-digit OTP.");
    }
    if (isProcessing || !bookingId) return;
    setIsProcessing(true);
    try {
      const ok = await updateJobStatus("started", otp);
      if (!ok) throw new Error("OTP verification failed.");
      setOtp("");
      Alert.alert("Verified", "Work started successfully!");
    } catch (e) {
      Alert.alert("Invalid OTP", e?.message || "OTP is incorrect or expired.");
    } finally {
      setIsProcessing(false);
    }
  }, [otp, isProcessing, bookingId, updateJobStatus]);

  const handleCompleteJob = () => {
    router.push({ pathname: "./otp", params: { id: jobId } });
  };

  const pickPhoto = async (type) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== "granted") {
      return Alert.alert("Permission Denied", "We need photo permissions.");
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
      selectionLimit: 1,
    });

    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    const file = {
      uri: asset.uri,
      type: asset.mimeType || "image/jpeg",
      name: asset.fileName || `job_${type}_${Date.now()}.jpg`,
    };

    setIsProcessing(true);
    try {
      const res = await jobService.uploadJobPhotos(jobId, [file], type);
      if (type === "before") setBeforePhotos(res?.photos || []);
      else setAfterPhotos(res?.photos || []);
      await loadJob();
    } catch (e) {
      Alert.alert("Upload Failed", e?.error || e?.message || "Could not upload.");
    } finally {
      setIsProcessing(false);
    }
  };

  const formatCurrency = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

  // ─── Loading / not found ───
  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading job...</Text>
      </View>
    );
  }

  if (!job) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ color: C.dark, fontSize: 16 }}>Job not found</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 12 }}>
          <Text style={{ color: C.orange }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ─── Derived data ───
  const booking = job.Booking || {};
  const customer = booking.User || {};
  const service = booking.Service || {};
  const category = service.Category || {};

  const statusConf = STATUS_CONFIG[currentStatus] || STATUS_CONFIG.pending;
  const progressIdx = getProgressIndex(currentStatus);

  const jobData = {
    customer: {
      name: customer.name || "Customer",
      phone: customer.mobile || "",
      avatar: (customer.name || "C").charAt(0).toUpperCase(),
    },
    category: category.name || "Service",
    subcategory: service.name || "",
    location: {
      address: booking.address || "Location",
      lat: booking.latitude || 0,
      lng: booking.longitude || 0,
    },
    price: parseFloat(booking.totalAmount || 0),
    date: booking.scheduledDate || "Today",
    time: booking.scheduledTime?.slice(0, 5) || "10:00",
    duration: service.duration ? `${service.duration} min` : "60 min",
    instructions: booking.specialInstructions || "",
    details: booking.details || {},
  };

  const platformFee = Math.round(jobData.price * 0.1);
  const workerEarnings = jobData.price - platformFee;

  // ─── CTA by status ───
  const renderBottomCTA = () => {
    if (currentStatus === "assigned") {
      return (
        <View style={styles.bottomBar}>
          <TouchableOpacity onPress={handleReject} disabled={isProcessing} style={[styles.btn, styles.declineBtn]}>
            <X size={18} color={C.text2} />
            <Text style={styles.declineText}>Decline</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleAccept} disabled={isProcessing || !isConnected} style={[styles.btn, styles.primaryBtn, { flex: 2 }]}>
            {isProcessing
              ? <ActivityIndicator color={C.white} size="small" />
              : <><CheckCircle size={18} color={C.white} /><Text style={styles.primaryBtnText}>Accept Job</Text></>}
          </TouchableOpacity>
        </View>
      );
    }

    if (currentStatus === "accepted") {
      return (
        <View style={styles.bottomBar}>
          <TouchableOpacity onPress={handleStartJourney} disabled={isProcessing || !isConnected} style={[styles.btn, styles.primaryBtn]}>
            {isProcessing
              ? <ActivityIndicator color={C.white} size="small" />
              : <><Navigation size={18} color={C.white} /><Text style={styles.primaryBtnText}>Start Journey</Text></>}
          </TouchableOpacity>
        </View>
      );
    }

    if (currentStatus === "on_the_way") {
      return (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => router.push({
              pathname: "/job/map",
              params: { jobId: id, latitude: jobData.location.lat, longitude: jobData.location.lng },
            })}
            style={[styles.btn, styles.secondaryBtn]}
          >
            <Navigation size={18} color={C.orange} />
            <Text style={styles.secondaryBtnText}>Map</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleArrived} disabled={isProcessing || !isConnected} style={[styles.btn, styles.primaryBtn, { flex: 2 }]}>
            {isProcessing
              ? <ActivityIndicator color={C.white} size="small" />
              : <><MapPin size={18} color={C.white} /><Text style={styles.primaryBtnText}>I've Arrived</Text></>}
          </TouchableOpacity>
        </View>
      );
    }

    if (currentStatus === "arrived") {
      return (
        <View style={styles.bottomBar}>
          <Text style={styles.otpLabel}>Enter customer's OTP to start work</Text>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
            <TextInput
              value={otp}
              onChangeText={(t) => setOtp(t.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit OTP"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              maxLength={6}
              style={styles.otpInput}
              editable={!isProcessing}
            />
            <TouchableOpacity
              onPress={handleVerifyOTP}
              disabled={isProcessing || otp.length !== 6 || !isConnected}
              style={[styles.btn, styles.primaryBtn, { flex: 1, opacity: isProcessing || otp.length !== 6 ? 0.5 : 1 }]}
            >
              {isProcessing
                ? <ActivityIndicator color={C.white} size="small" />
                : <Text style={styles.primaryBtnText}>Start Work</Text>}
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (currentStatus === "in_progress") {
      return (
        <View style={styles.bottomBar}>
          <TouchableOpacity onPress={handleCompleteJob} disabled={isProcessing} style={[styles.btn, styles.primaryBtn]}>
            <CheckCircle size={18} color={C.white} />
            <Text style={styles.primaryBtnText}>Complete Job</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (currentStatus === "completed") {
      return (
        <View style={styles.bottomBar}>
          <View style={{ flex: 1, backgroundColor: "#DCFCE7", paddingVertical: 14, borderRadius: 14, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 }}>
            <CheckCircle size={18} color={C.success} />
            <Text style={{ color: C.success, fontSize: 15, fontWeight: "800" }}>Job Completed</Text>
          </View>
        </View>
      );
    }

    if (currentStatus === "cancelled") {
      return (
        <View style={styles.bottomBar}>
          <View style={{ flex: 1, backgroundColor: "#FEE2E2", paddingVertical: 14, borderRadius: 14, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 }}>
            <X size={18} color={C.error} />
            <Text style={{ color: C.error, fontSize: 15, fontWeight: "800" }}>Job Cancelled</Text>
          </View>
        </View>
      );
    }

    return null;
  };

  // ─── Render ───
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />

      {/* Header */}
      <View style={{ backgroundColor: C.orange, paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <TouchableOpacity onPress={() => router.back()} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" }}>
            <ArrowLeft size={20} color={C.white} />
          </TouchableOpacity>
          <Text style={{ color: C.white, fontSize: 17, fontWeight: "800" }}>Job Details</Text>
          <View style={{ backgroundColor: statusConf.bg, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 16 }}>
            <Text style={{ color: statusConf.color, fontSize: 11, fontWeight: "800" }}>{statusConf.label}</Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: C.white, fontSize: 22, fontWeight: "900" }}>{jobData.customer.avatar}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>{jobData.customer.name}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}>
              <Star size={12} color="#FDE047" fill="#FDE047" />
              <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 12 }}>4.5 · 12 jobs</Text>
            </View>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ color: C.white, fontSize: 24, fontWeight: "900" }}>{formatCurrency(jobData.price)}</Text>
            <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 11 }}>Total</Text>
          </View>
        </View>
      </View>

      {/* Body */}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
        {/* Progress Timeline */}
        <View style={{ backgroundColor: C.white, borderRadius: 16, padding: 14, marginBottom: 12 }}>
          <Text style={{ color: C.dark, fontSize: 14, fontWeight: "800", marginBottom: 12 }}>Progress</Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {PROGRESS_STEPS.map((step, i) => {
              const done = i < progressIdx;
              const active = i === progressIdx;
              return (
                <React.Fragment key={step.key}>
                  <View style={{ alignItems: "center", flex: 1 }}>
                    <View style={{
                      width: 24, height: 24, borderRadius: 12,
                      backgroundColor: done ? C.success : active ? C.orange : "#E5E7EB",
                      alignItems: "center", justifyContent: "center",
                      borderWidth: active ? 3 : 0,
                      borderColor: active ? C.orange + "40" : "transparent",
                    }}>
                      {done
                        ? <CheckCircle size={12} color={C.white} />
                        : <Text style={{ fontSize: 10, fontWeight: "900", color: active ? C.white : "#9CA3AF" }}>{i + 1}</Text>}
                    </View>
                    <Text style={{ fontSize: 8, marginTop: 4, fontWeight: active ? "800" : "600", color: done ? C.success : active ? C.orange : "#9CA3AF", textAlign: "center" }} numberOfLines={2}>
                      {step.label}
                    </Text>
                  </View>
                  {i < PROGRESS_STEPS.length - 1 && (
                    <View style={{ height: 2, flex: 0.5, backgroundColor: i < progressIdx ? C.success : "#E5E7EB", marginTop: -18 }} />
                  )}
                </React.Fragment>
              );
            })}
          </View>
        </View>

        {/* Quick actions */}
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
          {[
            { icon: Phone, label: "Call", onPress: () => jobData.customer.phone ? Linking.openURL(`tel:${jobData.customer.phone}`) : null, color: C.dark },
            { icon: MessageSquare, label: "Chat", onPress: openChat, color: C.dark },
            { icon: Navigation, label: "Navigate", onPress: () => router.push({ pathname: "./map", params: { jobId: String(id), latitude: jobData.location.lat, longitude: jobData.location.lng } }), color: C.orange, primary: true },
          ].map(({ icon: Icon, label, onPress, color, primary }) => (
            <TouchableOpacity key={label} onPress={onPress} style={{ flex: 1, height: 48, borderRadius: 14, backgroundColor: primary ? C.orange : C.bg, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6, borderWidth: primary ? 0 : 1, borderColor: C.border, position: "relative" }}>
              <Icon size={18} color={primary ? C.white : color} />
              <Text style={{ color: primary ? C.white : C.dark, fontSize: 12, fontWeight: "700" }}>{label}</Text>
              {label === "Chat" && unreadCount > 0 && (
                <View style={{ position: "absolute", top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: "#EF4444", alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}>
                  <Text style={{ fontSize: 10, fontWeight: "900", color: "#FFFFFF" }}>
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Job Details */}
        <View style={{ backgroundColor: C.white, borderRadius: 16, padding: 14, marginBottom: 12 }}>
          <Text style={{ color: C.dark, fontSize: 14, fontWeight: "800", marginBottom: 12 }}>Job Details</Text>
          {[
            { icon: FileText, label: "Service", value: `${jobData.category} – ${jobData.subcategory}` },
            { icon: MapPin, label: "Location", value: jobData.location.address },
            { icon: Calendar, label: "Date", value: `${jobData.date}, ${jobData.time}` },
            { icon: Clock, label: "Duration", value: jobData.duration },
          ].map(({ icon: Icon, label, value }) => (
            <View key={label} style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
              <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" }}>
                <Icon size={14} color={C.orange} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text2, fontSize: 11, fontWeight: "600" }}>{label}</Text>
                <Text style={{ color: C.dark, fontSize: 13, fontWeight: "700", marginTop: 1 }}>{value}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Booking details JSON */}
        {jobData.details && Object.keys(jobData.details).length > 0 && (
          <View style={{ backgroundColor: C.white, borderRadius: 16, padding: 14, marginBottom: 12 }}>
            <Text style={{ color: C.dark, fontSize: 14, fontWeight: "800", marginBottom: 10 }}>Booking Details</Text>
            {Object.entries(jobData.details).map(([key, value]) => (
              <View key={key} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.border }}>
                <Text style={{ color: C.text2, fontSize: 12, fontWeight: "600", textTransform: "capitalize", flex: 1 }}>
                  {key.replace(/([A-Z])/g, " $1").trim()}
                </Text>
                <Text style={{ color: C.dark, fontSize: 12, fontWeight: "700", flex: 1, textAlign: "right" }} numberOfLines={2}>
                  {String(value)}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Customer Instructions */}
        {jobData.instructions ? (
          <View style={{ backgroundColor: "#FFFBEB", borderRadius: 14, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: "#FDE68A" }}>
            <Text style={{ color: "#92400E", fontSize: 12, fontWeight: "800", marginBottom: 4 }}>📝 Customer Instructions</Text>
            <Text style={{ color: "#78350F", fontSize: 12, lineHeight: 18 }}>{jobData.instructions}</Text>
          </View>
        ) : null}

        {/* Before Photos */}
        {(currentStatus === "arrived" || currentStatus === "in_progress") && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>📸 Before Work Photos</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {beforePhotos.map((path, i) => (
                <SignedImage key={`before-${i}`} path={path} style={styles.photoThumb} />
              ))}
              <TouchableOpacity onPress={() => pickPhoto("before")} disabled={isProcessing} style={styles.addPhotoTile}>
                {isProcessing ? <ActivityIndicator size="small" color={C.orange} /> : <Camera size={20} color={C.text2} />}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* After Photos */}
        {currentStatus === "in_progress" && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>📸 After Work Photos</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {afterPhotos.map((path, i) => (
                <SignedImage key={`after-${i}`} path={path} style={styles.photoThumb} />
              ))}
              <TouchableOpacity onPress={() => pickPhoto("after")} disabled={isProcessing} style={styles.addPhotoTile}>
                {isProcessing ? <ActivityIndicator size="small" color={C.orange} /> : <Camera size={20} color={C.text2} />}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Earnings */}
        <View style={{ backgroundColor: C.white, borderRadius: 16, padding: 14 }}>
          <Text style={{ color: C.dark, fontSize: 14, fontWeight: "800", marginBottom: 12 }}>Earnings Breakdown</Text>
          {[
            { label: "Job Price", value: formatCurrency(jobData.price) },
            { label: "Platform Fee (10%)", value: `-${formatCurrency(platformFee)}`, red: true },
            { label: "You Receive", value: formatCurrency(workerEarnings), bold: true },
          ].map((row) => (
            <View key={row.label} style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: row.bold ? 0 : 8, paddingTop: row.bold ? 10 : 0, borderTopWidth: row.bold ? 1 : 0, borderTopColor: C.border }}>
              <Text style={{ color: row.bold ? C.dark : C.text2, fontSize: 13, fontWeight: row.bold ? "800" : "600" }}>{row.label}</Text>
              <Text style={{ color: row.red ? C.error : row.bold ? C.success : C.dark, fontSize: row.bold ? 17 : 13, fontWeight: row.bold ? "900" : "600" }}>{row.value}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={{ overflow: 'scroll' }}>

        {renderBottomCTA()}
      </View>
      {/* ─── Chat Modal ─── */}
      <Modal visible={showChat} animationType="slide" transparent onRequestClose={() => setShowChat(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: "#FFFFFF", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, height: "75%" }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: "800", color: "#1F2937" }}>
                Chat with {jobData.customer.name}
              </Text>
              <TouchableOpacity onPress={() => setShowChat(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {chatLoading ? (
              <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
                <ActivityIndicator color={C.orange} />
                <Text style={{ marginTop: 8, color: C.text2 }}>Loading messages...</Text>
              </View>
            ) : (
              <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={(item, idx) => (item.id ? String(item.id) : `tmp-${idx}`)}
                contentContainerStyle={{ paddingVertical: 8 }}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                renderItem={({ item }) => {
                  const isMine = item.senderId === currentUserId || item.senderType === "worker";
                  return (
                    <View style={{ alignSelf: isMine ? "flex-end" : "flex-start", backgroundColor: isMine ? C.orange : "#F3F8EF", padding: 10, borderRadius: 12, marginVertical: 4, maxWidth: "80%" }}>
                      <Text style={{ color: isMine ? "#FFFFFF" : "#1F2937", fontSize: 14 }}>{item.message}</Text>
                      <Text style={{ fontSize: 9, color: isMine ? "rgba(255,255,255,0.7)" : "#9CA3AF", marginTop: 4, textAlign: isMine ? "right" : "left" }}>
                        {item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                      </Text>
                    </View>
                  );
                }}
                ListEmptyComponent={<Text style={{ textAlign: "center", color: C.text2, marginTop: 24 }}>No messages yet. Start the conversation!</Text>}
              />
            )}

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, borderTopColor: "#F3F8EF", paddingTop: 12 }}>
              <TextInput
                style={{ flex: 1, backgroundColor: "#F3F8EF", borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14 }}
                placeholder="Type a message..."
                placeholderTextColor="#9CA3AF"
                value={messageText}
                onChangeText={setMessageText}
                multiline
              />
              <TouchableOpacity
                onPress={handleSendMessage}
                disabled={sending || !messageText.trim()}
                style={{ backgroundColor: C.orange, borderRadius: 24, padding: 12, opacity: sending || !messageText.trim() ? 0.5 : 1 }}
              >
                {sending ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Send size={18} color="#FFFFFF" />}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = {
  card: { backgroundColor: C.white, borderRadius: 16, padding: 14, marginBottom: 12 },
  sectionTitle: { color: C.dark, fontSize: 14, fontWeight: "800", marginBottom: 12 },
  photoThumb: { width: 70, height: 70, borderRadius: 10, backgroundColor: "#F3F4F6" },
  addPhotoTile: {
    width: 70, height: 70, borderRadius: 10,
    backgroundColor: C.white, borderWidth: 2, borderColor: C.border,
    borderStyle: "dashed", alignItems: "center", justifyContent: "center",
  },
  bottomBar: {
    paddingTop: 12, paddingHorizontal: 16, paddingBottom: 24,
    backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.border,
    gap: 10,
  },
  btn: { height: 48, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 12 },
  primaryBtn: { backgroundColor: C.orange, flex: 1 },
  primaryBtnText: { color: C.white, fontSize: 15, fontWeight: "800" },
  secondaryBtn: { flex: 1, borderWidth: 2, borderColor: C.orange, backgroundColor: C.white },
  secondaryBtnText: { color: C.orange, fontSize: 14, fontWeight: "700" },
  declineBtn: { flex: 1, borderWidth: 2, borderColor: C.border, backgroundColor: C.white },
  declineText: { color: C.text2, fontSize: 14, fontWeight: "700" },
  otpLabel: { fontSize: 13, fontWeight: "700", color: C.dark, marginBottom: 4 },
  otpInput: {
    height: 48, borderRadius: 12, backgroundColor: C.bg,
    paddingHorizontal: 16, fontSize: 18, fontWeight: "800",
    letterSpacing: 8, color: C.dark, textAlign: "center",
    borderWidth: 1, borderColor: C.border,
  },
};
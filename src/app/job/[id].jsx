import React, { useState, useEffect, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, Linking, Alert, Dimensions, StatusBar, ActivityIndicator, TextInput, Image } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Phone, MessageSquare, Navigation, MapPin, Clock, Calendar, Star, FileText, X, CheckCircle, Camera } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import jobService from "@/services/jobService";
import uploadService from "@/services/uploadService";
import useAppStore from "@/store/useAppStore";
import useWorkerTracking from '../../hooks/useWorkerTracking'; const { width } = Dimensions.get("window");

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

// ─── Status Config (matches backend enum) ──────────────────────
const STATUS_CONFIG = {
  pending: {
    label: "PENDING",
    color: "#6B7280",
    bg: "#F3F4F6",
    icon: "clock",
  },
  assigned: {
    label: "ASSIGNED",
    color: "#2563EB",
    bg: "#DBEAFE",
    icon: "user-check",
  },
  accepted: {
    label: "ACCEPTED",
    color: "#10B981",
    bg: "#DCFCE7",
    icon: "check-circle",
  },
  "on-the-way": {
    label: "ON THE WAY",
    color: "#8B5CF6",
    bg: "#EDE9FE",
    icon: "navigation",
  },
  arrived: {
    label: "ARRIVED",
    color: "#F59E0B",
    bg: "#FEF3C7",
    icon: "map-pin",
  },
  "in-progress": {
    label: "IN PROGRESS",
    color: "#8B5CF6",
    bg: "#EDE9FE",
    icon: "tool",
  },
  completed: {
    label: "COMPLETED",
    color: "#10B981",
    bg: "#DCFCE7",
    icon: "check-circle",
  },
  cancelled: {
    label: "CANCELLED",
    color: "#EF4444",
    bg: "#FEE2E2",
    icon: "x-circle",
  },
};

// ─── Progress steps shown to the worker ────────────────────────
const PROGRESS_STEPS = [
  { key: "assigned", label: "Assigned" },
  { key: "accepted", label: "Accepted" },
  { key: "on-the-way", label: "On the Way" },
  { key: "arrived", label: "Arrived" },
  { key: "in-progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
];

const getProgressIndex = (status) => {
  const idx = PROGRESS_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
};

export default function JobDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setActiveJob } = useAppStore();

  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [otp, setOtp] = useState("");
  const [beforePhotos, setBeforePhotos] = useState([]);
  const [afterPhotos, setAfterPhotos] = useState([]);

  const [isProcessing, setIsProcessing] = useState(false);
  const { isTracking, start: startTracking, stop: stopTracking } = useWorkerTracking();


  // ─── Load job ─────────────────────────────────────────────
  useEffect(() => {
    loadJob();
  }, [id]);

  useEffect(() => {
    const alreadyOnTheWay = job?.status === 'on_the_way';
    if (alreadyOnTheWay && !isTracking) {
      startTracking(id).catch(() => { });
    }
    // Stop when the job reaches a terminal state
    if (['completed', 'cancelled'].includes(job?.status) && isTracking) {
      stopTracking();
    }
  }, [job?.status, id, isTracking, startTracking, stopTracking]);

  const loadJob = async () => {
    setIsLoading(true);
    try {
      const res = await jobService.getJobById(id);
      const jobData = res?.data || res;
      setJob(jobData);

      if (jobData?.beforePhotos) setBeforePhotos(jobData.beforePhotos);
      if (jobData?.afterPhotos) setAfterPhotos(jobData.afterPhotos);
    } catch (error) {
      console.error("Load job error:", error);
      Alert.alert("Error", "Failed to load job details.");
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Accept Job (assigned → accepted) ─────────────────────
  const handleAccept = async () => {
    setIsProcessing(true);
    try {
      await jobService.acceptJob(id);
      setActiveJob(id);
      Alert.alert(
        "Job Accepted",
        "You can now start navigation to the customer."
      );
      await loadJob();
    } catch (error) {
      console.error("Accept job error:", error);
      Alert.alert("Error", "Failed to accept job. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  // ─── Decline Job (assigned → cancelled) ───────────────────
  const handleReject = () => {
    Alert.alert(
      "Decline Job?",
      "Are you sure you want to decline this job?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Decline",
          style: "destructive",
          onPress: async () => {
            setIsProcessing(true);
            try {
              await jobService.cancelJob(id);
              router.back();
            } catch (err) {
              Alert.alert("Error", "Failed to decline job");
            } finally {
              setIsProcessing(false);
            }
          },
        },
      ]
    );
  };

  // ─── Start Navigation (accepted → on-the-way) ─────────────
  const handleStartNavigation = useCallback(async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      // 1. Flip the status on the server
      await jobService.onTheWay(id);

      // 2. Kick off GPS streaming *after* the server confirms,
      //    so we don't stream for a job that never flipped.
      await startTracking(id);

      // 3. Re-fetch so the UI reflects ON_THE_WAY
      await loadJob();
    } catch (error) {
      console.error('Start navigation error:', error);
      Alert.alert(
        'Error',
        error?.error || 'Failed to update status. Please try again.',
      );
      // Roll back tracking if we started it
      stopTracking();
    } finally {
      setIsProcessing(false);
    }
  }, [id, isProcessing, loadJob, startTracking, stopTracking]);

  // ─── Mark Arrived (on-the-way → arrived) ──────────────────
  const handleArrived = async () => {

    setIsProcessing(true);
    try {
      await jobService.arriveAtLocation(id);
      Alert.alert("Arrived", "You have marked yourself as arrived.");
      await loadJob();
    } catch (error) {
      console.error("Arrive error:", error);
      Alert.alert("Error", "Failed to update status.");
    } finally {
      setIsProcessing(false);
    }
  };

  // ─── Verify OTP (arrived → in-progress) ───────────────────
  const handleVerifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      Alert.alert("Invalid OTP", "Please enter the 6-digit OTP from the customer.");
      return;
    }
    setIsProcessing(true);
    try {
      await jobService.confirmOTP(id, otp);
      Alert.alert("Verified", "Work started successfully!");
      setOtp("");
      await loadJob();
    } catch (error) {
      console.error("Verify OTP error:", error);
      Alert.alert("Invalid OTP", "The OTP you entered is incorrect or expired.");
    } finally {
      setIsProcessing(false);
    }
  };

  // ─── Pick photos (before/after) ───────────────────────────
  const pickPhoto = async (type) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Denied", "We need photo permissions.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      try {
        setIsProcessing(true);
        const file = {
          uri: asset.uri,
          type: asset.mimeType || "image/jpeg",
          fileName: asset.fileName || `job_${type}_${Date.now()}.jpg`,
        };
        const uploadRes = await uploadService.uploadSingle(file, "job");
        const uploadedUrl =
          uploadRes?.data?.fullUrl || uploadRes?.data?.path || asset.uri;

        if (type === "before") {
          setBeforePhotos((prev) => [...prev, uploadedUrl]);
        } else {
          setAfterPhotos((prev) => [...prev, uploadedUrl]);
        }
        Alert.alert(
          "Uploaded",
          `${type === "before" ? "Before" : "After"} photo added.`
        );
      } catch (err) {
        console.error("Upload error:", err);
        Alert.alert("Upload Failed", "Could not upload photo.");
      } finally {
        setIsProcessing(false);
      }
    }
  };

  // ─── Complete Job (in-progress → completed) ───────────────
  const handleCompleteJob = async () => {
    // if (afterPhotos.length === 0) {
    //   Alert.alert(
    //     "Photos Required",
    //     "Please upload at least one after-work photo before completing."
    //   );
    //   return;
    // }
    router.push({ pathname: "./otp", params: { id } });

    // Alert.alert(
    //   "Complete Job?",
    //   "Confirm that the job is completed and photos are uploaded.",
    //   [
    //     { text: "Cancel", style: "cancel" },
    //     {
    //       text: "Complete",
    //       onPress: async () => {
    //         setIsProcessing(true);
    //         try {
    //           await jobService.completeJob(id, {
    //             afterPhotos,
    //             beforePhotos,
    //           });
    //           Alert.alert("Job Completed", "Great work!");
    //           await loadJob();
    //         } catch (error) {
    //           console.error("Complete job error:", error);
    //           Alert.alert("Error", "Failed to complete job.");
    //         } finally {
    //           setIsProcessing(false);
    //         }
    //       },
    //     },
    //   ]
    // );
  };

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  // ─── Loading / error ──────────────────────────────────────
  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: C.bg,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>
          Loading job details...
        </Text>
      </View>
    );
  }

  if (!job) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: C.bg,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text style={{ color: C.dark, fontSize: 16 }}>Job not found</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ marginTop: 12 }}
        >
          <Text style={{ color: C.orange }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ─── Extract data ─────────────────────────────────────────
  const booking = job.Booking || {};
  const customer = booking.User || {};
  const service = booking.Service || {};
  const category = service.Category || {};

  const currentStatus = job.status || "pending";
  const statusConf =
    STATUS_CONFIG[currentStatus] || STATUS_CONFIG.pending;
  const progressIdx = getProgressIndex(currentStatus);

  const customerName = customer.name || "Customer";
  const customerPhone = customer.mobile || "";
  const customerAvatar = customerName.charAt(0).toUpperCase();

  const jobData = {
    customer: {
      name: customerName,
      phone: customerPhone,
      avatar: customerAvatar,
      rating: 4.5,
      totalJobs: 12,
    },
    category: category.name || "Service",
    subcategory: service.name || "",
    status: currentStatus,
    location: {
      address: booking.address || "Location",
      lat: booking.latitude || 0,
      lng: booking.longitude || 0,
    },
    distance: "2.5 km",
    estimatedTime: "15 min",
    price: parseFloat(booking.totalAmount || 0),
    servicePrice: parseFloat(booking.servicePrice || 0),
    gst: parseFloat(booking.GST || 0),
    convenienceCharges: parseFloat(booking.convenianceCharges || 0),
    date: booking.scheduledDate || "Today",
    time: booking.scheduledTime?.slice(0, 5) || "10:00",
    duration: service.duration ? `${service.duration} min` : "60 min",
    instructions: booking.specialInstructions || "",
    details: booking.details || {},
  };

  const platformFee = Math.round(jobData.price * 0.1);
  const workerEarnings = jobData.price - platformFee;

  // ─── Bottom CTA by status ─────────────────────────────────
  const renderBottomCTA = () => {
    // ── ASSIGNED: Accept or Decline ────────────────────────
    if (currentStatus === "assigned") {
      return (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={handleReject}
            disabled={isProcessing}
            style={[styles.btn, styles.declineBtn]}
          >
            <X size={18} color={C.text2} />
            <Text style={styles.declineText}>Decline</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleAccept}
            disabled={isProcessing}
            style={[styles.btn, styles.primaryBtn, { flex: 2 }]}
          >
            {isProcessing ? (
              <ActivityIndicator color={C.white} size="small" />
            ) : (
              <>
                <CheckCircle size={18} color={C.white} />
                <Text style={styles.primaryBtnText}>Accept Job</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      );
    }

    // ── ACCEPTED: Start Navigation ─────────────────────────
    if (currentStatus === "accepted") {
      return (
        <View style={styles.bottomBar}>
          {/* <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/job/map",
                params: {
                  jobId: id,
                  latitude: jobData.location.lat,
                  longitude: jobData.location.lng,
                },
              })
            }
            style={[styles.btn, styles.secondaryBtn]}
          >
            <Navigation size={18} color={C.orange} />
            <Text style={styles.secondaryBtnText}>Open Map</Text>
          </TouchableOpacity> */}
          <TouchableOpacity
            onPress={handleStartNavigation}
            disabled={isProcessing || isTracking}
            style={[styles.btn, styles.primaryBtn, { flex: 2 }]}
          >
            {isProcessing ? (
              <ActivityIndicator color={C.white} size="small" />
            ) : (
              <>
                <Navigation size={18} color={C.white} />
                <Text style={styles.primaryBtnText}>
                  {isTracking ? 'On the way…' : 'Start Journey'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      );
    }

    // ── ON-THE-WAY: Mark Arrived ───────────────────────────
    if (currentStatus === "on-the-way") {
      return (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/job/map",
                params: {
                  jobId: id,
                  latitude: jobData.location.lat,
                  longitude: jobData.location.lng,
                },
              })
            }
            style={[styles.btn, styles.secondaryBtn]}
          >
            <Navigation size={18} color={C.orange} />
            <Text style={styles.secondaryBtnText}>Map</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleArrived}
            disabled={isProcessing}
            style={[styles.btn, styles.primaryBtn, { flex: 2 }]}
          >
            {isProcessing ? (
              <ActivityIndicator color={C.white} size="small" />
            ) : (
              <>
                <MapPin size={18} color={C.white} />
                <Text style={styles.primaryBtnText}>I've Arrived</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      );
    }

    // ── ARRIVED: Enter OTP to start ────────────────────────
    if (currentStatus === "arrived") {
      return (
        <View style={styles.bottomBar}>
          <Text style={styles.otpLabel}>
            Enter customer's OTP to start work
          </Text>
          <View
            style={{ flexDirection: "row", gap: 10, alignItems: "center" }}
          >
            <TextInput
              value={otp}
              onChangeText={(t) =>
                setOtp(t.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="6-digit OTP"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              maxLength={6}
              style={styles.otpInput}
              editable={!isProcessing}
            />
            <TouchableOpacity
              onPress={handleVerifyOTP}
              disabled={isProcessing || otp.length !== 6}
              style={[
                styles.btn,
                styles.primaryBtn,
                {
                  flex: 1,
                  opacity: isProcessing || otp.length !== 6 ? 0.5 : 1,
                },
              ]}
            >
              {isProcessing ? (
                <ActivityIndicator color={C.white} size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Start Work</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    // ── IN-PROGRESS: Complete Job ──────────────────────────
    if (currentStatus === "in-progress") {
      return (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={handleCompleteJob}
            disabled={isProcessing}
            style={[styles.btn, styles.primaryBtn, { flex: 1 }]}
          >
            {isProcessing ? (
              <ActivityIndicator color={C.white} size="small" />
            ) : (
              <>
                <CheckCircle size={18} color={C.white} />
                <Text style={styles.primaryBtnText}>Complete Jobs</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      );
    }

    // ── COMPLETED ──────────────────────────────────────────
    if (currentStatus === "completed") {
      return (
        <View style={styles.bottomBar}>
          <View
            style={{
              flex: 1,
              backgroundColor: "#DCFCE7",
              paddingVertical: 14,
              borderRadius: 14,
              alignItems: "center",
              flexDirection: "row",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <CheckCircle size={18} color={C.success} />
            <Text
              style={{
                color: C.success,
                fontSize: 15,
                fontWeight: "800",
              }}
            >
              Job Completed
            </Text>
          </View>
        </View>
      );
    }

    // ── CANCELLED ──────────────────────────────────────────
    if (currentStatus === "cancelled") {
      return (
        <View style={styles.bottomBar}>
          <View
            style={{
              flex: 1,
              backgroundColor: "#FEE2E2",
              paddingVertical: 14,
              borderRadius: 14,
              alignItems: "center",
              flexDirection: "row",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <X size={18} color={C.error} />
            <Text
              style={{
                color: C.error,
                fontSize: 15,
                fontWeight: "800",
              }}
            >
              Job Cancelled
            </Text>
          </View>
        </View>
      );
    }

    return null;
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />

      {/* Header */}
      <View
        style={{
          backgroundColor: C.orange,
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 20,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: "rgba(255,255,255,0.2)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ArrowLeft size={20} color={C.white} />
          </TouchableOpacity>
          <Text
            style={{ color: C.white, fontSize: 17, fontWeight: "800" }}
          >
            Job Details
          </Text>
          <View
            style={{
              backgroundColor: statusConf.bg,
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: 16,
            }}
          >
            <Text
              style={{
                color: statusConf.color,
                fontSize: 11,
                fontWeight: "800",
              }}
            >
              {statusConf.label}
            </Text>
          </View>
        </View>

        <View
          style={{ flexDirection: "row", alignItems: "center", gap: 14 }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 18,
              backgroundColor: "rgba(255,255,255,0.2)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{ color: C.white, fontSize: 22, fontWeight: "900" }}
            >
              {jobData.customer.avatar}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{ color: C.white, fontSize: 18, fontWeight: "900" }}
            >
              {jobData.customer.name}
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                marginTop: 2,
              }}
            >
              <Star size={12} color="#FDE047" fill="#FDE047" />
              <Text
                style={{ color: "rgba(255,255,255,0.8)", fontSize: 12 }}
              >
                {jobData.customer.rating} · {jobData.customer.totalJobs} jobs
              </Text>
            </View>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text
              style={{ color: C.white, fontSize: 24, fontWeight: "900" }}
            >
              {formatCurrency(jobData.price)}
            </Text>
            <Text
              style={{ color: "rgba(255,255,255,0.6)", fontSize: 11 }}
            >
              Total
            </Text>
          </View>
        </View>
      </View>

      {/* Body */}
      <ScrollView>
        <View
          style={{ flex: 1, paddingHorizontal: 16, paddingTop: 16 }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: C.white,
              borderRadius: 20,
              shadowColor: "#000",
              shadowOpacity: 0.08,
              shadowRadius: 20,
              shadowOffset: { width: 0, height: 5 },
              elevation: 10,
              overflow: "hidden",
            }}
          >
            <ScrollView
              contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
              showsVerticalScrollIndicator={false}
            >
              {/* Progress Timeline */}
              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 16,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <Text
                  style={{
                    color: C.dark,
                    fontSize: 14,
                    fontWeight: "800",
                    marginBottom: 12,
                  }}
                >
                  Progress
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  {PROGRESS_STEPS.map((step, i) => {
                    const done = i < progressIdx;
                    const active = i === progressIdx;
                    return (
                      <React.Fragment key={step.key}>
                        <View style={{ alignItems: "center", flex: 1 }}>
                          <View
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: 12,
                              backgroundColor: done
                                ? C.success
                                : active
                                  ? C.orange
                                  : "#E5E7EB",
                              alignItems: "center",
                              justifyContent: "center",
                              borderWidth: active ? 3 : 0,
                              borderColor: active
                                ? C.orange + "40"
                                : "transparent",
                            }}
                          >
                            {done ? (
                              <CheckCircle size={12} color={C.white} />
                            ) : (
                              <Text
                                style={{
                                  fontSize: 10,
                                  fontWeight: "900",
                                  color: active ? C.white : "#9CA3AF",
                                }}
                              >
                                {i + 1}
                              </Text>
                            )}
                          </View>
                          <Text
                            style={{
                              fontSize: 8,
                              marginTop: 4,
                              fontWeight: active ? "800" : "600",
                              color: done
                                ? C.success
                                : active
                                  ? C.orange
                                  : "#9CA3AF",
                              textAlign: "center",
                            }}
                            numberOfLines={2}
                          >
                            {step.label}
                          </Text>
                        </View>
                        {i < PROGRESS_STEPS.length - 1 && (
                          <View
                            style={{
                              height: 2,
                              flex: 0.5,
                              backgroundColor:
                                i < progressIdx ? C.success : "#E5E7EB",
                              marginTop: -18,
                            }}
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </View>
              </View>

              {/* Quick actions */}
              <View
                style={{
                  flexDirection: "row",
                  gap: 8,
                  marginBottom: 16,
                }}
              >
                {[
                  {
                    icon: Phone,
                    label: "Call",
                    onPress: () =>
                      customerPhone
                        ? Linking.openURL(`tel:${customerPhone}`)
                        : Alert.alert("No phone"),
                    color: C.dark,
                  },
                  {
                    icon: MessageSquare,
                    label: "Chat",
                    onPress: () =>
                      router.push({
                        pathname: "/job/chat",
                        params: { jobId: id },
                      }),
                    color: C.dark,
                  },
                  {
                    icon: Navigation,
                    label: "Navigate",
                    onPress: () =>
                      router.push({
                        pathname: "./map",
                        params: {
                          jobId: String(id),
                          latitude: jobData.location.lat,
                          longitude: jobData.location.lng,
                        },
                      }),
                    color: C.orange,
                    primary: true,
                  },
                ].map(
                  ({ icon: Icon, label, onPress, color, primary }) => (
                    <TouchableOpacity
                      key={label}
                      onPress={onPress}
                      style={{
                        flex: 1,
                        height: 48,
                        borderRadius: 14,
                        backgroundColor: primary ? C.orange : C.bg,
                        alignItems: "center",
                        justifyContent: "center",
                        flexDirection: "row",
                        gap: 6,
                        borderWidth: primary ? 0 : 1,
                        borderColor: C.border,
                      }}
                    >
                      <Icon
                        size={18}
                        color={primary ? C.white : color}
                      />
                      <Text
                        style={{
                          color: primary ? C.white : C.dark,
                          fontSize: 12,
                          fontWeight: "700",
                        }}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  )
                )}
              </View>

              {/* Job Details */}
              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 16,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <Text
                  style={{
                    color: C.dark,
                    fontSize: 14,
                    fontWeight: "800",
                    marginBottom: 12,
                  }}
                >
                  Job Details
                </Text>
                <View style={{ gap: 10 }}>
                  {[
                    {
                      icon: FileText,
                      label: "Service",
                      value: `${jobData.category} – ${jobData.subcategory}`,
                    },
                    {
                      icon: MapPin,
                      label: "Location",
                      value: jobData.location.address,
                    },
                    {
                      icon: Calendar,
                      label: "Date",
                      value: `${jobData.date}, ${jobData.time}`,
                    },
                    {
                      icon: Clock,
                      label: "Duration",
                      value: jobData.duration,
                    },
                  ].map(({ icon: Icon, label, value }) => (
                    <View
                      key={label}
                      style={{ flexDirection: "row", gap: 10 }}
                    >
                      <View
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 8,
                          backgroundColor: C.white,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Icon size={14} color={C.orange} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            color: C.text2,
                            fontSize: 11,
                            fontWeight: "600",
                          }}
                        >
                          {label}
                        </Text>
                        <Text
                          style={{
                            color: C.dark,
                            fontSize: 13,
                            fontWeight: "700",
                            marginTop: 1,
                          }}
                        >
                          {value}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              {/* Service details from `details` JSON */}
              {jobData.details &&
                Object.keys(jobData.details).length > 0 && (
                  <View
                    style={{
                      backgroundColor: C.bg,
                      borderRadius: 16,
                      padding: 14,
                      marginBottom: 12,
                    }}
                  >
                    <Text
                      style={{
                        color: C.dark,
                        fontSize: 14,
                        fontWeight: "800",
                        marginBottom: 10,
                      }}
                    >
                      Booking Details
                    </Text>
                    {Object.entries(jobData.details).map(
                      ([key, value]) => (
                        <View
                          key={key}
                          style={{
                            flexDirection: "row",
                            justifyContent: "space-between",
                            paddingVertical: 6,
                            borderBottomWidth: 1,
                            borderBottomColor: C.border,
                          }}
                        >
                          <Text
                            style={{
                              color: C.text2,
                              fontSize: 12,
                              fontWeight: "600",
                              textTransform: "capitalize",
                              flex: 1,
                            }}
                          >
                            {key.replace(/([A-Z])/g, " $1").trim()}
                          </Text>
                          <Text
                            style={{
                              color: C.dark,
                              fontSize: 12,
                              fontWeight: "700",
                              flex: 1,
                              textAlign: "right",
                            }}
                            numberOfLines={2}
                          >
                            {String(value)}
                          </Text>
                        </View>
                      )
                    )}
                  </View>
                )}

              {/* Customer instructions */}
              {jobData.instructions ? (
                <View
                  style={{
                    backgroundColor: "#FFFBEB",
                    borderRadius: 14,
                    padding: 12,
                    marginBottom: 12,
                    borderWidth: 1,
                    borderColor: "#FDE68A",
                  }}
                >
                  <Text
                    style={{
                      color: "#92400E",
                      fontSize: 12,
                      fontWeight: "800",
                      marginBottom: 4,
                    }}
                  >
                    📝 Customer Instructions
                  </Text>
                  <Text
                    style={{
                      color: "#78350F",
                      fontSize: 12,
                      lineHeight: 18,
                    }}
                  >
                    {jobData.instructions}
                  </Text>
                </View>
              ) : null}

              {/* Before Photos */}
              {(currentStatus === "arrived" ||
                currentStatus === "in-progress") && (
                  <View
                    style={{
                      backgroundColor: C.bg,
                      borderRadius: 16,
                      padding: 14,
                      marginBottom: 12,
                    }}
                  >
                    <Text
                      style={{
                        color: C.dark,
                        fontSize: 14,
                        fontWeight: "800",
                        marginBottom: 10,
                      }}
                    >
                      📸 Before Work Photos
                    </Text>
                    <View
                      style={{
                        flexDirection: "row",
                        flexWrap: "wrap",
                        gap: 8,
                      }}
                    >
                      {beforePhotos.map((uri, i) => (
                        <Image
                          key={i}
                          source={{ uri }}
                          style={{
                            width: 70,
                            height: 70,
                            borderRadius: 10,
                          }}
                        />
                      ))}
                      <TouchableOpacity
                        onPress={() => pickPhoto("before")}
                        style={{
                          width: 70,
                          height: 70,
                          borderRadius: 10,
                          backgroundColor: C.white,
                          borderWidth: 2,
                          borderColor: C.border,
                          borderStyle: "dashed",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Camera size={20} color={C.text2} />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

              {/* After Photos */}
              {currentStatus === "in-progress" && (
                <View
                  style={{
                    backgroundColor: C.bg,
                    borderRadius: 16,
                    padding: 14,
                    marginBottom: 12,
                  }}
                >
                  <Text
                    style={{
                      color: C.dark,
                      fontSize: 14,
                      fontWeight: "800",
                      marginBottom: 10,
                    }}
                  >
                    📸 After Work Photos (required)
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    {afterPhotos.map((uri, i) => (
                      <Image
                        key={i}
                        source={{ uri }}
                        style={{
                          width: 70,
                          height: 70,
                          borderRadius: 10,
                        }}
                      />
                    ))}
                    <TouchableOpacity
                      onPress={() => pickPhoto("after")}
                      style={{
                        width: 70,
                        height: 70,
                        borderRadius: 10,
                        backgroundColor: C.white,
                        borderWidth: 2,
                        borderColor: C.border,
                        borderStyle: "dashed",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Camera size={20} color={C.text2} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Earnings Breakdown */}
              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 16,
                  padding: 14,
                }}
              >
                <Text
                  style={{
                    color: C.dark,
                    fontSize: 14,
                    fontWeight: "800",
                    marginBottom: 12,
                  }}
                >
                  Earnings Breakdown
                </Text>
                {[
                  {
                    label: "Job Price",
                    value: formatCurrency(jobData.price),
                  },
                  {
                    label: "Platform Fee (10%)",
                    value: `-${formatCurrency(platformFee)}`,
                    red: true,
                  },
                  {
                    label: "You Receive",
                    value: formatCurrency(workerEarnings),
                    bold: true,
                  },
                ].map((row) => (
                  <View
                    key={row.label}
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      marginBottom: row.bold ? 0 : 8,
                      paddingTop: row.bold ? 10 : 0,
                      borderTopWidth: row.bold ? 1 : 0,
                      borderTopColor: C.border,
                    }}
                  >
                    <Text
                      style={{
                        color: row.bold ? C.dark : C.text2,
                        fontSize: 13,
                        fontWeight: row.bold ? "800" : "600",
                      }}
                    >
                      {row.label}
                    </Text>
                    <Text
                      style={{
                        color: row.red
                          ? C.error
                          : row.bold
                            ? C.success
                            : C.dark,
                        fontSize: row.bold ? 17 : 13,
                        fontWeight: row.bold ? "900" : "600",
                      }}
                    >
                      {row.value}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Bottom CTA */}
          {renderBottomCTA()}
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────
const styles = {
  bottomBar: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 24,
    backgroundColor: C.white,
    borderTopWidth: 1,
    borderTopColor: C.border,
    flexDirection: "column",
    gap: 10,
  },
  btn: {
    height: 48,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
  },
  primaryBtn: {
    backgroundColor: C.orange,
    flex: 1,
  },
  primaryBtnText: {
    color: C.white,
    fontSize: 15,
    fontWeight: "800",
  },
  secondaryBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: C.orange,
    backgroundColor: C.white,
  },
  secondaryBtnText: {
    color: C.orange,
    fontSize: 14,
    fontWeight: "700",
  },
  declineBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: C.border,
    backgroundColor: C.white,
  },
  declineText: {
    color: C.text2,
    fontSize: 14,
    fontWeight: "700",
  },
  otpLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: C.dark,
    marginBottom: 4,
  },
  otpInput: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: C.bg,
    paddingHorizontal: 16,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 8,
    color: C.dark,
    textAlign: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
};
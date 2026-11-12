import React, { useState } from "react";
import {View,Text,ScrollView,TextInput,TouchableOpacity,Alert,Dimensions,ImageBackground,StatusBar,Image,ActivityIndicator} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import {ArrowLeft,Notebook,Mail,ChevronRight,Phone,User,Calendar,MapPin,Building,Hash,Camera} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import { uploadService } from "@/services/uploadService";
import api from "@/services/api";
import authService from "../../services/authService";

const { width, height } = Dimensions.get("window");

const C = {
  white: "#FFFFFF",
  orange: "#FF6B35",
  navy: "#0D1B2A",
  bg: "#F4F6FA",
  card: "#FFFFFF",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  error: "#EF4444",
};

// ─── Small reusable components ─────────────────────────────
function FormField({ label, required, children }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text
        style={{
          color: C.navy,
          fontSize: 13,
          fontWeight: "700",
          marginBottom: 6,
        }}
      >
        {label}
        {required && <Text style={{ color: C.orange }}> *</Text>}
      </Text>
      {children}
    </View>
  );
}

function Input({ icon: Icon, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: C.white,
        borderRadius: 12,
        height: 50,
        borderWidth: 2,
        borderColor: focused ? C.orange : C.border,
        paddingHorizontal: 12,
        gap: 10,
      }}
    >
      {Icon && <Icon size={18} color={focused ? C.orange : "#9CA3AF"} />}
      <TextInput
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ flex: 1, fontSize: 15, color: C.navy }}
        placeholderTextColor="#B0B7C3"
        {...props}
      />
    </View>
  );
}

const GENDERS = [
  { id: "male", label: "Male", emoji: "👨" },
  { id: "female", label: "Female", emoji: "👩" },
  { id: "other", label: "Other", emoji: "🧑" },
];

export default function PersonalDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { updateRegistration, registrationData, setAuth } = useAppStore();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Store both: local preview URI + remote URL
  const [localPhotoUri, setLocalPhotoUri] = useState(
    registrationData?.details?.profilePhoto || null
  );
  const [remotePhotoUrl, setRemotePhotoUrl] = useState(
    registrationData?.details?.profilePhotoRemote || null
  );

  const [form, setForm] = useState({
    fullName: registrationData?.details?.fullName || "",
    experience: registrationData?.details?.experience || "",
    description: registrationData?.details?.description || "",
    mobile: registrationData?.details?.mobile || "",
    email: registrationData?.details?.email || "",
    dob: registrationData?.details?.dob || "",
    gender: registrationData?.details?.gender || "",
    address: registrationData?.details?.address || "",
    city: registrationData?.details?.city || "",
    state: registrationData?.details?.state || "",
    pincode: registrationData?.details?.pincode || "",
  });

  const up = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  // ─── Validation: only truly required fields ──────────────
  const isValid =
    form.fullName?.trim() &&
    form.mobile?.trim() &&
    form.dob?.trim() &&
    form.gender &&
    form.address?.trim() &&
    form.city?.trim();

  // ─── Photo pickers ────────────────────────────────────────
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Denied",
        "Sorry, we need camera roll permissions to upload photo."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      await handleAsset(result.assets[0]);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Denied",
        "Sorry, we need camera permissions to take photo."
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      await handleAsset(result.assets[0]);
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      "Upload Photo",
      "Choose an option",
      [
        { text: "Take Photo", onPress: takePhoto },
        { text: "Choose from Gallery", onPress: pickImage },
        {
          text: "Remove Photo",
          style: "destructive",
          onPress: () => {
            setLocalPhotoUri(null);
            setRemotePhotoUrl(null);
          },
        },
        { text: "Cancel", style: "cancel" },
      ],
      { cancelable: true }
    );
  };

  // ─── Upload asset → get signed URL for display ────────────
  const handleAsset = async (asset) => {
    if (!asset?.uri) {
      Alert.alert("Error", "No image selected");
      return;
    }

    // Set local preview immediately
    setLocalPhotoUri(asset.uri);
    setUploading(true);

    try {
      // 1. Build file object for upload service
      const file = {
        uri: asset.uri,
        type: asset.mimeType || "image/jpeg",
        fileName:
          asset.fileName || `profile_${Date.now()}.jpg`,
      };

      // 2. Upload to backend (which uploads to GCS)
      const uploadRes = await uploadService.uploadSingle(file, "profile");
      console.log("Upload response:", uploadRes);

      if (!uploadRes?.success || !uploadRes?.data?.path) {
        throw new Error(uploadRes?.error || "Upload failed");
      }

      const uploadedPath = uploadRes.data.path;

      // 3. Get signed READ URL for display
      try {
        const readRes = await uploadService.getReadSignedUrl(uploadedPath);
        console.log("Signed read response:", readRes);

        // Handle various response shapes
        const signedUrl =
          readRes?.data?.url ||
          readRes?.url ||
          readRes?.data ||
          null;
        setRemotePhotoUrl(uploadedPath)
        // if (signedUrl && typeof signedUrl === "string") {
        //   setRemotePhotoUrl(signedUrl);
        // } else {
        //   // Fallback: use fullUrl from upload response if bucket is public
        //   if (uploadRes.data.fullUrl) {
        //     setRemotePhotoUrl(uploadRes.data.fullUrl);
        //   }
        // }
      } catch (err) {
        console.warn("Signed URL fetch failed, using fullUrl fallback:", err);
        if (uploadRes.data.fullUrl) {
          setRemotePhotoUrl(uploadRes.data.fullUrl);
        }
      }
    } catch (err) {
      console.error("Upload error:", err);
      Alert.alert(
        "Upload Failed",
        err?.message || "Could not upload photo. Please try again."
      );
      // Keep local preview so user can retry — but mark as not uploaded
      setRemotePhotoUrl(null);
    } finally {
      setUploading(false);
    }
  };

  // ─── Submit registration ─────────────────────────────────
  const handleNext = async () => {
    if (!isValid) {
      Alert.alert("Required Fields", "Please fill in all required fields.");
      return;
    }

    // Save to store
    updateRegistration({
      details: {
        ...form,
        profilePhoto: localPhotoUri,
        profilePhotoRemote: remotePhotoUrl,
      },
    });

    setIsSubmitting(true);

    try {
      const registerPayload = {
        mobile: registrationData?.mobile || form.mobile,
        name: form.fullName,
        email: form.email,
        role: "worker",
        profession:
          registrationData?.subcategory
            ?.map((item) => item.name)
            .join(", ") || "",
        experience: Number(form.experience) || 0,
        description: form.description || "",
        profileImage: remotePhotoUrl || null,
      };

      console.log("REGISTER PAYLOAD:", registerPayload);

      const res = await api.post("/auth/register", registerPayload);
      console.log("REGISTER RESPONSE:", res.data);

      if (res.data?.success) {
        // Update store with backend response (user id, worker id, etc.)
        setAuth(res.data?.token, res.data?.user, res.data?.worker)
        updateRegistration({ user: res.data.user, worker: res.data.worker });
        router.push("/register/documents");
      } else {
        Alert.alert(
          "Registration Failed",
          res.data?.error || "Please try again."
        );
      }
    } catch (error) {
      console.error("Register error:", error);
      Alert.alert(
        "Error",
        error?.response?.data?.error ||
        error.message ||
        "Failed to save details. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayUri = localPhotoUri || remotePhotoUrl;

  // ─── Render ───────────────────────────────────────────────
  return (
    <View style={{ flex: 1, backgroundColor: C.navy }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ImageBackground
        source={require("../../../assets/images/loginbg2.png")}
        style={{ flex: 1, width, height }}
        resizeMode="cover"
      >
        <View
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(13, 27, 42, 0.6)",
          }}
        />

        <View
          style={{
            flex: 1,
            paddingTop: insets.top + 20,
            paddingHorizontal: 16,
          }}
        >
          {/* Back */}
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: "rgba(255,255,255,0.15)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 12,
              marginLeft: 2,
            }}
          >
            <ArrowLeft size={20} color={C.white} strokeWidth={2} />
          </TouchableOpacity>

          {/* Header */}
          <View style={{ marginBottom: 10, paddingHorizontal: 2 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                marginBottom: 2,
              }}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: C.orange,
                }}
              />
              <Text
                style={{
                  color: "rgba(255,255,255,0.5)",
                  fontSize: 10,
                  fontWeight: "600",
                }}
              >
                STEP 3 OF 7 — PERSONAL DETAILS
              </Text>
            </View>

            <Text style={{ color: C.white, fontSize: 20, fontWeight: "900" }}>
              About You
            </Text>
            <Text
              style={{
                color: "rgba(255,255,255,0.6)",
                fontSize: 12,
                marginTop: 2,
              }}
            >
              Fill in your personal information
            </Text>
          </View>

          {/* Progress */}
          <View
            style={{
              height: 2,
              backgroundColor: "rgba(255,255,255,0.1)",
              borderRadius: 2,
              marginBottom: 10,
              marginHorizontal: 2,
            }}
          >
            <View
              style={{
                height: 2,
                width: "42%",
                backgroundColor: C.orange,
                borderRadius: 2,
              }}
            />
          </View>

          {/* Card */}
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(255,255,255,0.95)",
              borderRadius: 20,
              padding: 12,
              shadowColor: "#000",
              shadowOpacity: 0.15,
              shadowRadius: 30,
              shadowOffset: { width: 0, height: 10 },
              elevation: 20,
              marginBottom: 8,
            }}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 10 }}
            >
              {/* Profile photo */}
              <TouchableOpacity
                onPress={showImageOptions}
                disabled={uploading}
                style={{ alignItems: "center", marginBottom: 16 }}
              >
                <View
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 40,
                    backgroundColor: displayUri ? "transparent" : "#E5E7EB",
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 3,
                    borderColor: displayUri ? C.orange : C.border,
                    overflow: "hidden",
                  }}
                >
                  {displayUri ? (
                    <Image
                      source={{ uri: displayUri }}
                      style={{ width: 80, height: 80, borderRadius: 40 }}
                    />
                  ) : (
                    <Camera size={28} color="#9CA3AF" />
                  )}
                </View>
                <View
                  style={{
                    backgroundColor: C.orange,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    borderRadius: 20,
                    marginTop: -10,
                  }}
                >
                  <Text
                    style={{ color: C.white, fontSize: 10, fontWeight: "800" }}
                  >
                    {uploading
                      ? "Uploading..."
                      : displayUri
                        ? "✓ Photo Added"
                        : "Upload Photo"}
                  </Text>
                </View>
              </TouchableOpacity>

              <FormField label="Full Name" required>
                <Input
                  icon={User}
                  placeholder="As per Aadhaar / ID"
                  value={form.fullName}
                  onChangeText={(v) => up("fullName", v)}
                />
              </FormField>

              <FormField label="E-mail">
                <Input
                  icon={Mail}
                  placeholder="E-mail"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={form.email}
                  onChangeText={(v) => up("email", v)}
                />
              </FormField>

              <FormField label="Date of Birth" required>
                <Input
                  icon={Calendar}
                  placeholder="DD / MM / YYYY"
                  value={form.dob}
                  onChangeText={(v) => up("dob", v)}
                  keyboardType="number-pad"
                />
              </FormField>

              <FormField label="Gender" required>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {GENDERS.map((g) => (
                    <TouchableOpacity
                      key={g.id}
                      onPress={() => up("gender", g.id)}
                      style={{
                        flex: 1,
                        backgroundColor:
                          form.gender === g.id ? C.orange : C.white,
                        borderRadius: 12,
                        paddingVertical: 10,
                        alignItems: "center",
                        borderWidth: 2,
                        borderColor:
                          form.gender === g.id ? C.orange : C.border,
                      }}
                    >
                      <Text style={{ fontSize: 18 }}>{g.emoji}</Text>
                      <Text
                        style={{
                          color: form.gender === g.id ? C.white : C.navy,
                          fontSize: 11,
                          fontWeight: "700",
                          marginTop: 2,
                        }}
                      >
                        {g.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </FormField>

              <FormField label="Current Address" required>
                <Input
                  icon={MapPin}
                  placeholder="House no., Street, Area"
                  value={form.address}
                  onChangeText={(v) => up("address", v)}
                />
              </FormField>

              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <FormField label="Mobile" required>
                    <Input
                      icon={Phone}
                      placeholder="Mobile"
                      keyboardType="phone-pad"
                      maxLength={10}
                      value={form.mobile}
                      onChangeText={(v) => up("mobile", v)}
                    />
                  </FormField>
                </View>
                <View style={{ flex: 1 }}>
                  <FormField label="Experience (yrs)">
                    <Input
                      placeholder="e.g., 5"
                      keyboardType="numeric"
                      value={form.experience}
                      onChangeText={(v) => up("experience", v)}
                    />
                  </FormField>
                </View>
              </View>

              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <FormField label="City" required>
                    <Input
                      icon={Building}
                      placeholder="City"
                      value={form.city}
                      onChangeText={(v) => up("city", v)}
                    />
                  </FormField>
                </View>
                <View style={{ flex: 1 }}>
                  <FormField label="State">
                    <Input
                      placeholder="State"
                      value={form.state}
                      onChangeText={(v) => up("state", v)}
                    />
                  </FormField>
                </View>
              </View>

              <FormField label="Pincode">
                <Input
                  icon={Hash}
                  placeholder="6-digit pincode"
                  value={form.pincode}
                  onChangeText={(v) => up("pincode", v)}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </FormField>

              <FormField label="Description">
                <Input
                  icon={Notebook}
                  placeholder="Tell us about your skills"
                  multiline
                  numberOfLines={3}
                  value={form.description}
                  onChangeText={(v) => up("description", v)}
                />
              </FormField>
            </ScrollView>
          </View>

          {/* Continue */}
          <TouchableOpacity
            onPress={handleNext}
            disabled={!isValid || isSubmitting || uploading}
            style={{
              backgroundColor:
                isValid && !isSubmitting && !uploading ? C.orange : "#D1D5DB",
              height: 48,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              marginBottom: insets.bottom + 6,
              opacity: isValid && !isSubmitting && !uploading ? 1 : 0.6,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator color={C.white} />
            ) : (
              <>
                <Text style={{ color: C.white, fontSize: 15, fontWeight: "700" }}>
                  Next: Documents
                </Text>
                <ChevronRight size={18} color={C.white} strokeWidth={2.5} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </View>
  );
}
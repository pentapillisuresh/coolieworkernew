import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Keyboard,
  Platform,
  StyleSheet,
  useWindowDimensions,
  StatusBar,
  Image,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import {
  ArrowLeft,
  Notebook,
  Mail,
  ChevronRight,
  Phone,
  User,
  Calendar,
  MapPin,
  Building,
  Hash,
  Camera,
} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import { uploadService } from "@/services/uploadService";
import api from "@/services/api";
import authService from "../../services/authService";

const C = {
  white: "#FFFFFF",
  orange: "#FF793F",
  navy: "#102137",
  bg: "#F4F6FA",
  card: "#FFFFFF",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  error: "#EF4444",
};


// Layout helpers for the registration form.
function Section({ title }) {
  return (
    <View style={styles.section}>
      <View style={styles.marker} />
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.rule} />
    </View>
  );
}

function FormField({ label, required, children }) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={styles.label}>
        {label}
        {required && <Text style={{ color: "#BE4619" }}> *</Text>}
      </Text>
      {children}
    </View>
  );
}

function Input({ icon: Icon, field, controls, ...props }) {
  const [focused, setFocused] = useState(false);
  const multiline = !!props.multiline;

  return (
    <View
      style={[
        styles.field,
        multiline && styles.longField,
        focused && styles.focused,
      ]}
    >
      {Icon && (
        <Icon size={19} color={focused ? "#C95022" : "#65758C"} />
      )}
      <TextInput
        {...props}
        ref={(node) => { controls.inputs.current[field] = node; }}
        placeholderTextColor="#778398"
        style={[
          styles.input,
          multiline && styles.description,
        ]}
        onFocus={() => {
          setFocused(true);
          controls.active.current = field;
          controls.reveal();
        }}
        onBlur={() => {
          setFocused(false);
          if (controls.active.current === field) controls.active.current = null;
        }}
        returnKeyType={multiline ? "default" : "next"}
        blurOnSubmit={false}
        onSubmitEditing={multiline ? undefined : () => controls.next(field)}
      />
    </View>
  );
}

const fieldOrder = [
  "fullName",
  "email",
  "dob",
  "address",
  "mobile",
  "experience",
  "city",
  "state",
  "pincode",
  "description",
];

// Measure actual space above the keyboard. If Android already resized
// the window, the remaining overlap is zero.
function useFormKeyboard() {
  const root = useRef(null);
  const scroll = useRef(null);
  const content = useRef(null);
  const inputs = useRef({});
  const active = useRef(null);
  const viewport = useRef(0);
  const offset = useRef(0);
  const frame = useRef(null);
  const [keyboardTop, setKeyboardTop] = useState(null);
  const [overlap, setOverlap] = useState(0);
  const open = keyboardTop !== null;

  const reveal = useCallback(() => {
    if (frame.current != null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const key = active.current;
      const input = inputs.current[key];
      if (!input || !content.current || !viewport.current) return;

      input.measureLayout(
        content.current,
        (_, y, width, height) => {
          if (key !== active.current) return;
          const top = Math.max(0, y - 44);
          const bottom = y + height + 20;
          const visible = viewport.current;
          const current = offset.current;
          let target = current;

          if (bottom - top > visible) {
            target = Math.max(0, y - 8);
          } else if (top < current) {
            target = top;
          } else if (bottom > current + visible) {
            target = bottom - visible;
          }

          if (Math.abs(target - current) > 1) {
            scroll.current?.scrollTo({ y: target, animated: true });
          }
        },
        () => {}
      );
    });
  }, []);

  const measureRoot = useCallback(() => {
    if (keyboardTop === null) {
      setOverlap(0);
      return;
    }
    root.current?.measureInWindow((x, y, width, height) => {
      setOverlap(Math.max(0, Math.round(y + height - keyboardTop)));
    });
  }, [keyboardTop]);

  useEffect(() => {
    const show = (event) => setKeyboardTop(event.endCoordinates.screenY);
    const hide = () => setKeyboardTop(null);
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

    return () => {
      subscriptions.forEach((subscription) => subscription.remove());
      if (frame.current != null) cancelAnimationFrame(frame.current);
    };
  }, []);

  useEffect(() => {
    measureRoot();
    if (open) reveal();
  }, [measureRoot, open, reveal]);

  const next = (key) => {
    const nextKey = fieldOrder[fieldOrder.indexOf(key) + 1];
    if (nextKey) inputs.current[nextKey]?.focus();
    else Keyboard.dismiss();
  };

  return {
    root, scroll, content, inputs, active, next, open, reveal,
    overlap: open ? overlap : 0,
    measureRoot,
    onScroll: (event) => {
      offset.current = event.nativeEvent.contentOffset.y;
    },
    onLayout: (event) => {
      viewport.current = event.nativeEvent.layout.height;
      if (open) reveal();
    },
  };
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


  const controls = useFormKeyboard();
  const { width, height, fontScale } = useWindowDimensions();
  const stack = width < 390 || fontScale > 1.1;
  const compact = controls.open || height < 550;
  const shortScreen = controls.open && height - controls.overlap < 320;

  return (
    <View
      ref={controls.root}
      collapsable={false}
      onLayout={controls.measureRoot}
      style={[
        styles.screen,
        {
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          paddingBottom: controls.overlap,
        },
      ]}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.page}>
        <View style={[styles.bar, compact && { paddingVertical: 3 }, shortScreen && { display: "none" }]}>
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityLabel="Go back"
            accessibilityRole="button"
            style={styles.back}
          >
            <ArrowLeft size={21} color={C.navy} />
          </TouchableOpacity>
          <Text style={styles.barTitle} numberOfLines={1}>
            Worker registration
          </Text>
          <Text style={styles.pill}>3 of 7</Text>
        </View>

        <View style={styles.progress}>
          {Array.from({ length: 7 }, (_, index) => (
            <View
              key={index}
              style={[
                styles.segment,
                index < 3 && { backgroundColor: C.orange },
              ]}
            />
          ))}
        </View>

        <ScrollView
          ref={controls.scroll}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          showsVerticalScrollIndicator={false}
          automaticallyAdjustKeyboardInsets={false}
          contentInsetAdjustmentBehavior="never"
          scrollEventThrottle={16}
          onScroll={controls.onScroll}
          onLayout={controls.onLayout}
          onContentSizeChange={() => {
            if (controls.open) controls.reveal();
          }}
        >
          <View ref={controls.content} collapsable={false} style={styles.content}>
            <Text style={styles.title}>Personal details</Text>
            <Text style={styles.subtitle}>Fields marked with * are required.</Text>

            <TouchableOpacity
              onPress={showImageOptions}
              disabled={uploading}
              activeOpacity={0.8}
              style={styles.photoButton}
              accessibilityRole="button"
              accessibilityLabel="Choose profile photo"
            >
              <View style={styles.photo}>
                {displayUri ? (
                  <Image
                    source={{ uri: displayUri }}
                    resizeMode="cover"
                    style={{ width: 88, height: 88, borderRadius: 44 }}
                  />
                ) : (
                  <User size={38} color="#A44219" />
                )}
              </View>
              <View style={styles.camera}>
                {uploading ? (
                  <ActivityIndicator size="small" color={C.navy} />
                ) : (
                  <Camera size={16} color={C.navy} />
                )}
              </View>
              <Text style={styles.photoText}>
                {uploading ? "Uploading..." : displayUri ? "Change photo" : "Add profile photo"}
              </Text>
            </TouchableOpacity>

            <Section title="About you" />
            <FormField label="Full Name" required>
              <Input
                field="fullName"
                controls={controls}
                icon={User}
                placeholder="As per Aadhaar / ID"
                value={form.fullName}
                onChangeText={(v) => up("fullName", v)}
              />
            </FormField>

            <FormField label="E-mail">
              <Input
                field="email"
                controls={controls}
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
                field="dob"
                controls={controls}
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
                        form.gender === g.id ? "#FFF0E6" : "#F6F8FB",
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
                        color: form.gender === g.id ? "#A33F16" : C.navy,
                        fontSize: 13,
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

            <Section title="Address and contact" />
            <FormField label="Current Address" required>
              <Input
                field="address"
                controls={controls}
                icon={MapPin}
                placeholder="House no., Street, Area"
                value={form.address}
                onChangeText={(v) => up("address", v)}
              />
            </FormField>

            <View style={stack ? undefined : styles.pair}>
              <View style={stack ? undefined : styles.half}>
                <FormField label="Mobile" required>
                  <Input
                    field="mobile"
                    controls={controls}
                    icon={Phone}
                    placeholder="Mobile"
                    keyboardType="phone-pad"
                    maxLength={10}
                    value={form.mobile}
                    onChangeText={(v) => up("mobile", v)}
                  />
                </FormField>
              </View>
              <View style={stack ? undefined : styles.half}>
                <FormField label="Experience (yrs)">
                  <Input
                    field="experience"
                    controls={controls}
                    placeholder="e.g., 5"
                    keyboardType="numeric"
                    value={form.experience}
                    onChangeText={(v) => up("experience", v)}
                  />
                </FormField>
              </View>
            </View>

            <View style={stack ? undefined : styles.pair}>
              <View style={stack ? undefined : styles.half}>
                <FormField label="City" required>
                  <Input
                    field="city"
                    controls={controls}
                    icon={Building}
                    placeholder="City"
                    value={form.city}
                    onChangeText={(v) => up("city", v)}
                  />
                </FormField>
              </View>
              <View style={stack ? undefined : styles.half}>
                <FormField label="State">
                  <Input
                    field="state"
                    controls={controls}
                    placeholder="State"
                    value={form.state}
                    onChangeText={(v) => up("state", v)}
                  />
                </FormField>
              </View>
            </View>

            <FormField label="Pincode">
              <Input
                field="pincode"
                controls={controls}
                icon={Hash}
                placeholder="6-digit pincode"
                value={form.pincode}
                onChangeText={(v) => up("pincode", v)}
                keyboardType="number-pad"
                maxLength={6}
              />
            </FormField>

            <Section title="Work profile" />
            <FormField label="Description">
              <Input
                field="description"
                controls={controls}
                icon={Notebook}
                placeholder="Tell us about your skills"
                multiline
                scrollEnabled
                numberOfLines={3}
                value={form.description}
                onChangeText={(v) => up("description", v)}
              />
            </FormField>
          </View>
        </ScrollView>

        <View style={[
          styles.footer,
          { paddingBottom: controls.open ? 6 : Math.max(12, insets.bottom) },
        ]}>
          {controls.open && (
            <TouchableOpacity
              onPress={() => Keyboard.dismiss()}
              style={styles.done}
              accessibilityRole="button"
              accessibilityLabel="Dismiss keyboard"
            >
              <Text style={styles.doneText}>Done</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={handleNext}
            disabled={!isValid || isSubmitting || uploading}
            accessibilityRole="button"
            activeOpacity={0.85}
            style={[
              styles.next,
              compact && { minHeight: 46 },
              (!isValid || isSubmitting || uploading) && styles.disabled,
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator color={C.navy} />
            ) : (
              <>
                <Text style={styles.nextText}>Next: Documents</Text>
                <ChevronRight size={19} color={C.navy} strokeWidth={2.5} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.white,
  },

  page: {
    flex: 1,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: 16,
  },

  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },

  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F5F8",
  },

  barTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: C.navy,
  },

  pill: {
    fontSize: 13,
    fontWeight: "700",
    color: "#9D390C",
    backgroundColor: "#FFF0E6",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },

  progress: {
    flexDirection: "row",
    gap: 5,
    marginBottom: 4,
  },

  segment: {
    height: 4,
    flex: 1,
    borderRadius: 3,
    backgroundColor: "#E9EDF3",
  },

  content: {
    paddingTop: 18,
    paddingBottom: 24,
    paddingHorizontal: 2,
  },

  title: {
    textAlign: "center",
    fontSize: 26,
    color: C.navy,
    fontWeight: "800",
    letterSpacing: -0.6,
  },

  subtitle: {
    textAlign: "center",
    fontSize: 13,
    color: "#627083",
    marginTop: 5,
  },

  photoButton: {
    alignItems: "center",
    alignSelf: "center",
    marginTop: 18,
    marginBottom: 4,
  },

  photo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#FFF0E6",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFD6C4",
  },

  camera: {
    position: "absolute",
    top: 64,
    left: "50%",
    marginLeft: 17,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.orange,
    borderWidth: 3,
    borderColor: C.white,
    alignItems: "center",
    justifyContent: "center",
  },

  photoText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#A74017",
    marginTop: 9,
  },

  section: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 16,
    marginBottom: 16,
  },

  marker: {
    width: 4,
    height: 17,
    borderRadius: 4,
    backgroundColor: C.orange,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: C.navy,
  },

  rule: {
    flex: 1,
    height: 1,
    backgroundColor: "#E7ECF2",
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: C.navy,
    marginBottom: 7,
  },

  field: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 54,
    paddingHorizontal: 13,
    gap: 10,
    backgroundColor: "#F7F9FC",
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: "#E0E6EE",
  },

  longField: {
    alignItems: "flex-start",
    paddingTop: 15,
  },

  focused: {
    backgroundColor: "#FFFAF7",
    borderColor: C.orange,
  },

  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    color: C.navy,
    paddingHorizontal: 0,
    paddingVertical: 12,
  },

  description: {
    height: 98,
    textAlignVertical: "top",
    paddingTop: 0,
    lineHeight: 22,
  },

  pair: {
    flexDirection: "row",
    gap: 12,
  },

  half: {
    flex: 1,
    minWidth: 0,
  },

  footer: {
    flexDirection: "row",
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: "#EDF0F4",
  },

  done: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 23,
    backgroundColor: "#FFF0E6",
  },

  doneText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#9D390C",
  },

  next: {
    flex: 1,
    flexDirection: "row",
    minHeight: 54,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 5,
    borderRadius: 28,
    backgroundColor: C.orange,
  },

  disabled: {
    backgroundColor: "#E7EBF1",
  },

  nextText: {
    fontSize: 15,
    fontWeight: "800",
    color: C.navy,
    flexShrink: 1,
    textAlign: "center",
  },

});

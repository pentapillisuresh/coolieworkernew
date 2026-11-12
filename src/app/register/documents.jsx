import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  ImageBackground,
  StatusBar,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import {
  ArrowLeft,
  ChevronRight,
  Upload,
  CheckCircle,
  AlertCircle,
  FileText,
  Info,
  X,
} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import { uploadService } from "@/services/uploadService";
import authService from "../../services/authService";

const { width, height } = Dimensions.get("window");


const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
};

// ─── Doc Card Component ─────────────────────────────────────
function DocCard({ doc, uploaded, onUpload, onRemove, uploading }) {
  const isUploading = uploading === doc.id;

  return (
    <TouchableOpacity
      onPress={onUpload}
      activeOpacity={0.85}
      disabled={isUploading}
      style={{
        backgroundColor: C.white,
        borderRadius: 16,
        padding: 16,
        marginBottom: 10,
        borderWidth: 2,
        borderColor: uploaded ? C.success : C.border,
        borderStyle: uploaded ? "solid" : "dashed",
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
        opacity: isUploading ? 0.6 : 1,
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          backgroundColor: uploaded ? "#DCFCE7" : "#F4F6FA",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isUploading ? (
          <ActivityIndicator size="small" color={C.orange} />
        ) : uploaded ? (
          <CheckCircle size={22} color={C.success} />
        ) : (
          <Upload size={22} color="#9CA3AF" />
        )}
      </View>

      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text style={{ color: C.navy, fontSize: 14, fontWeight: "700" }}>
            {doc.name}
          </Text>
          {doc.required && !uploaded && (
            <View
              style={{
                backgroundColor: "#FEF3C7",
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 8,
              }}
            >
              <Text style={{ color: "#92400E", fontSize: 9, fontWeight: "700" }}>
                REQUIRED
              </Text>
            </View>
          )}
        </View>
        <Text
          style={{
            color: uploaded ? C.success : C.text2,
            fontSize: 12,
            marginTop: 2,
            fontWeight: "500",
          }}
        >
          {isUploading
            ? "Uploading..."
            : uploaded
              ? "✓ Document uploaded successfully"
              : "Tap to upload • JPG, PNG, PDF"}
        </Text>
      </View>

      {uploaded && !isUploading ? (
        <TouchableOpacity
          onPress={(e) => {
            e.stopPropagation?.();
            onRemove();
          }}
          style={{ padding: 4 }}
        >
          <X size={20} color="#EF4444" />
        </TouchableOpacity>
      ) : (
        <AlertCircle size={16} color={doc.required ? "#F59E0B" : "#D1D5DB"} />
      )}
    </TouchableOpacity>
  );
}

// ─── Main Screen ────────────────────────────────────────────
export default function DocumentUploadScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { registrationData, updateRegistration } = useAppStore();

  useEffect(() => {
    const getToken = async () => {
      const token = await authService.getStoredToken;
      console.log("token::", token)
    }
    getToken();
  }, [])
  
  const cat = registrationData.category;
  const isSupervisor = registrationData.isSupervisor;

  const [docs, setDocs] = useState(registrationData.documents || {});
  const [uploadingDoc, setUploadingDoc] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const docList =
    isSupervisor && cat?.supervisorDocuments
      ? cat.supervisorDocuments
      : cat?.documents || [];

  const requiredDocs = docList.filter((d) => d.required);
  const allRequiredUploaded = requiredDocs.every((d) => docs[d.id]);
  const uploadCount = Object.values(docs).filter(Boolean).length;

  // ─── Upload a document to the backend ─────────────────────
  const uploadDocument = async (docId, asset) => {
    if (!asset?.uri) {
      Alert.alert("Error", "No file selected");
      return;
    }

    setUploadingDoc(docId);

    try {
      // 1. Build the file object the service expects
      const file = {
        uri: asset.uri,
        type: asset.mimeType || asset.type || "image/jpeg",
        fileName: asset.fileName || `doc_${docId}_${Date.now()}.jpg`,
      };

      // 2. Call the service with the actual docId
      const response = await uploadService.uploadDocument(docId, file);

      // 3. Validate response
      if (!response?.success || !response?.data) {
        throw new Error(response?.error || "Upload failed");
      }

      const uploadedData = response.data;
      const docRecord = {
        uploaded: true,
        uri: asset.uri,                       // local preview
        path: uploadedData.path,
        fullUrl: uploadedData.fullUrl,
        filename: uploadedData.filename,
        documentType: docId,
      };

      // 4. Update local state + context in one shot (no races)
      setDocs((prev) => {
        const next = { ...prev, [docId]: docRecord };
        updateRegistration({ documents: next });
        return next;
      });

      Alert.alert("Success", "Document uploaded successfully");
    } catch (error) {
      console.error("Upload document error:", error);
      Alert.alert(
        "Upload Failed",
        error?.message || error?.error || "Could not upload document. Please try again."
      );
    } finally {
      setUploadingDoc(null);
    }
  };

  // ─── Pick from device files (PDF / image) ─────────────────
  const pickDocument = async (docId) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "application/pdf"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets?.length > 0) {
        await uploadDocument(docId, result.assets[0]);
      }
    } catch (error) {
      console.error("Document pick error:", error);
      Alert.alert("Error", "Failed to pick document. Please try again.");
    }
  };

  // ─── Take a photo with camera ─────────────────────────────
  const takePhoto = async (docId) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Denied", "Camera permission is required to take photos.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      await uploadDocument(docId, result.assets[0]);
    }
  };

  // ─── Pick an image from gallery ───────────────────────────
  const pickImage = async (docId) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Denied", "Gallery permission is required to select images.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      await uploadDocument(docId, result.assets[0]);
    }
  };

  // ─── Upload options modal ─────────────────────────────────
  const handleUpload = (docId) => {
    if (uploadingDoc === docId) return;

    Alert.alert(
      "Upload Document",
      "Choose an option",
      [
        { text: "Take Photo", onPress: () => takePhoto(docId) },
        { text: "Choose from Gallery", onPress: () => pickImage(docId) },
        { text: "Choose File (PDF)", onPress: () => pickDocument(docId) },
        { text: "Cancel", style: "cancel" },
      ],
      { cancelable: true }
    );
  };

  // ─── Remove an uploaded document ──────────────────────────
  const handleRemove = (docId) => {
    Alert.alert("Remove Document", "Are you sure you want to remove this document?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          setDocs((prev) => {
            const next = { ...prev };
            delete next[docId];
            updateRegistration({ documents: next });
            return next;
          });
        },
      },
    ]);
  };

  // ─── Move to next step ────────────────────────────────────
  const handleNext = async () => {
    if (docList.length > 0 && !allRequiredUploaded) {
      Alert.alert(
        "Required Documents",
        "Please upload all required documents to continue."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      // Persist final docs snapshot to store
      updateRegistration({ documents: docs });
      router.push("/register/experience");
    } catch (error) {
      console.error("Save documents error:", error);
      Alert.alert("Error", "Failed to save documents. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isNextDisabled =
    (docList.length > 0 && !allRequiredUploaded) || isSubmitting;

  // ─── Render ───────────────────────────────────────────────
  return (
    <View style={{ flex: 1, backgroundColor: C.navy }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ImageBackground
        source={require("../../../assets/images/loginbg2.png")}
        style={{ flex: 1, width, height }}
        resizeMode="cover"
      >
        {/* Overlay */}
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
                STEP 4 OF 7 — DOCUMENTS
              </Text>
            </View>

            <Text style={{ color: C.white, fontSize: 20, fontWeight: "900" }}>
              Upload Documents
            </Text>
            <Text
              style={{
                color: "rgba(255,255,255,0.6)",
                fontSize: 12,
                marginTop: 2,
              }}
            >
              Required for {cat?.name} — {isSupervisor ? "Supervisor" : "Worker"}
            </Text>
          </View>

          {/* Progress bar */}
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
                width: "57%",
                backgroundColor: C.orange,
                borderRadius: 2,
              }}
            />
          </View>

          {/* Main Card */}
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
              {/* Counter */}
              <View
                style={{
                  backgroundColor: C.white,
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderWidth: 1,
                  borderColor: C.border,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <FileText size={16} color={C.orange} />
                  <Text style={{ color: C.navy, fontSize: 13, fontWeight: "700" }}>
                    Documents Uploaded
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: allRequiredUploaded ? "#DCFCE7" : "#FEF3C7",
                    paddingHorizontal: 10,
                    paddingVertical: 3,
                    borderRadius: 20,
                  }}
                >
                  <Text
                    style={{
                      color: allRequiredUploaded ? "#166534" : "#92400E",
                      fontSize: 12,
                      fontWeight: "800",
                    }}
                  >
                    {uploadCount} / {docList.length}
                  </Text>
                </View>
              </View>

              {/* Doc list */}
              {docList.map((doc) => (
                <DocCard
                  key={doc.id}
                  doc={doc}
                  uploaded={!!docs[doc.id]}
                  uploading={uploadingDoc}
                  onUpload={() => handleUpload(doc.id)}
                  onRemove={() => handleRemove(doc.id)}
                />
              ))}

              {docList.length === 0 && (
                <View
                  style={{
                    backgroundColor: "#EFF6FF",
                    padding: 16,
                    borderRadius: 14,
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      color: "#1E40AF",
                      fontSize: 14,
                      fontWeight: "600",
                    }}
                  >
                    No documents required for this category. You're good to go!
                  </Text>
                </View>
              )}

              {/* Guidelines */}
              <View
                style={{
                  backgroundColor: "#EFF6FF",
                  padding: 14,
                  borderRadius: 14,
                  marginTop: 10,
                  borderWidth: 1,
                  borderColor: "#BFDBFE",
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <Info size={14} color="#3B82F6" />
                  <Text
                    style={{
                      color: "#1E40AF",
                      fontSize: 13,
                      fontWeight: "700",
                    }}
                  >
                    Photo Guidelines
                  </Text>
                </View>
                {[
                  "Take photos in bright, natural light",
                  "All 4 corners must be visible",
                  "Avoid flash reflections & blur",
                  "Documents must be currently valid",
                ].map((tip) => (
                  <Text
                    key={tip}
                    style={{ color: "#1E40AF", fontSize: 12, marginBottom: 2 }}
                  >
                    • {tip}
                  </Text>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Continue Button */}
          <TouchableOpacity
            onPress={handleNext}
            disabled={isNextDisabled}
            style={{
              backgroundColor: isNextDisabled ? "#D1D5DB" : C.orange,
              height: 48,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: isNextDisabled ? 0 : 0.3,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: isNextDisabled ? 0 : 6,
              marginBottom: insets.bottom + 6,
              opacity: isNextDisabled ? 0.6 : 1,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator color={C.white} />
            ) : (
              <>
                <Text style={{ color: C.white, fontSize: 15, fontWeight: "700" }}>
                  Next: Experience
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
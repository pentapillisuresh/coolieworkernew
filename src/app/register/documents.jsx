import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  ImageBackground,
  StatusBar,
  Image,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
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
              <Text
                style={{ color: "#92400E", fontSize: 9, fontWeight: "700" }}
              >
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
        <TouchableOpacity onPress={onRemove} style={{ padding: 4 }}>
          <X size={20} color="#EF4444" />
        </TouchableOpacity>
      ) : (
        <AlertCircle size={16} color={doc.required ? "#F59E0B" : "#D1D5DB"} />
      )}
    </TouchableOpacity>
  );
}

export default function DocumentUploadScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { registrationData, updateRegistration } = useAppStore();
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

  const uploadDocument = async (docId, asset) => {
    setUploadingDoc(docId);
    try {
      const formData = new FormData();
      formData.append('documentType', docId);
      formData.append('file', {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: asset.name || `document_${Date.now()}.jpg`,
      });

      const response = await uploadService.uploadDocument(docId, asset);
      
      if (response.success && response.data) {
        setDocs((p) => ({ 
          ...p, 
          [docId]: { 
            uploaded: true, 
            uri: asset.uri,
            filePath: response.data.filePath,
            fileName: response.data.fileName,
          } 
        }));
        updateRegistration({ documents: { ...docs, [docId]: response.data } });
      } else {
        Alert.alert("Error", "Failed to upload document. Please try again.");
      }
    } catch (error) {
      console.error("Upload document error:", error);
      Alert.alert("Error", error.error || "Failed to upload document");
    } finally {
      setUploadingDoc(null);
    }
  };

  const pickDocument = async (docId) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        await uploadDocument(docId, result.assets[0]);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to pick document. Please try again.");
    }
  };

  const takePhoto = async (docId) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera permission is required to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      await uploadDocument(docId, result.assets[0]);
    }
  };

  const pickImage = async (docId) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Gallery permission is required to select images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      await uploadDocument(docId, result.assets[0]);
    }
  };

  const handleUpload = (docId) => {
    if (uploadingDoc === docId) return;
    
    Alert.alert(
      'Upload Document',
      'Choose an option',
      [
        { text: 'Take Photo', onPress: () => takePhoto(docId) },
        { text: 'Choose from Gallery', onPress: () => pickImage(docId) },
        { text: 'Choose File (PDF)', onPress: () => pickDocument(docId) },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  const handleRemove = (docId) => {
    setDocs((p) => {
      const newDocs = { ...p };
      delete newDocs[docId];
      return newDocs;
    });
    // Also remove from registration data
    const newRegistrationDocs = { ...registrationData.documents };
    delete newRegistrationDocs[docId];
    updateRegistration({ documents: newRegistrationDocs });
  };

  const handleNext = async () => {
    if (!allRequiredUploaded && docList.length > 0) {
      Alert.alert(
        "Required Documents",
        "Please upload all required documents to continue.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      // Save documents to registration data
      updateRegistration({ documents: docs });
      router.push("/register/experience");
    } catch (error) {
      console.error("Save documents error:", error);
      Alert.alert("Error", "Failed to save documents. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.navy }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Full Screen Background Image */}
      <ImageBackground
        source={require("../../../assets/images/loginbg2.png")}
        style={{
          flex: 1,
          width: width,
          height: height,
        }}
        resizeMode="cover"
      >
        {/* Dark Overlay */}
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(13, 27, 42, 0.6)',
        }} />

        {/* Content Container */}
        <View
          style={{
            flex: 1,
            paddingTop: insets.top + 20,
            paddingHorizontal: 16,
          }}
        >
          {/* Back Button */}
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
              <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 10, fontWeight: "600" }}>
                STEP 4 OF 7 — DOCUMENTS
              </Text>
            </View>
            
            <Text style={{ color: C.white, fontSize: 20, fontWeight: "900" }}>
              Upload Documents
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginTop: 2 }}>
              Required for {cat?.name} — {isSupervisor ? "Supervisor" : "Worker"}
            </Text>
          </View>

          {/* Progress Bar */}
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
              backgroundColor: 'rgba(255,255,255,0.95)',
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
              {/* Progress indicator */}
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
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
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
                    style={{ color: "#1E40AF", fontSize: 14, fontWeight: "600" }}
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
                    style={{ color: "#1E40AF", fontSize: 13, fontWeight: "700" }}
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
            disabled={(!allRequiredUploaded && docList.length > 0) || isSubmitting}
            style={{
              backgroundColor:
                (allRequiredUploaded || docList.length === 0) && !isSubmitting
                  ? C.orange
                  : "#D1D5DB",
              height: 48,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: (allRequiredUploaded || docList.length === 0) && !isSubmitting ? 0.3 : 0,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: (allRequiredUploaded || docList.length === 0) && !isSubmitting ? 6 : 0,
              marginBottom: insets.bottom + 6,
              opacity: (allRequiredUploaded || docList.length === 0) && !isSubmitting ? 1 : 0.6,
            }}
          >
            <Text style={{ color: C.white, fontSize: 15, fontWeight: "700" }}>
              {isSubmitting ? "Saving..." : "Next: Experience"}
            </Text>
            <ChevronRight size={18} color={C.white} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </View>
  );
}
import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
  StatusBar,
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
  Check,
  FileText,
  Info,
  X,
} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import { uploadService } from "@/services/uploadService";
import authService from "../../services/authService";


const C = {
  navy: "#102137",
  orange: "#FF793F",
  peach: "#FFF0E6",
  white: "#FFFFFF",
  text: "#586B82",
  border: "#E1E8F0",
  green: "#137050",
  mint: "#E7F8EF",
};

// Document status and actions
function DocCard({ doc, uploaded, onUpload, onRemove, uploading }) {
  const isUploading = uploading === doc.id;

  return (
    <View style={[styles.card, uploaded && styles.completeCard]}>
      <TouchableOpacity
        onPress={onUpload}
        activeOpacity={0.85}
        disabled={isUploading}
        accessibilityRole="button"
        accessibilityState={{ busy: isUploading, disabled: isUploading }}
        accessibilityLabel={[
          doc.name,
          doc.required ? "Required" : "Optional",
          isUploading ? "Uploading" : uploaded ? "Uploaded. Tap to replace" : "Tap to upload",
        ].join(". ")}
        style={styles.cardAction}
      >
        <View style={[styles.icon, uploaded && styles.mint]}>
          {isUploading ? (
            <ActivityIndicator size="small" color="#B54818" />
          ) : uploaded ? (
            <CheckCircle size={23} color={C.green} />
          ) : (
            <FileText size={22} color="#A53F14" />
          )}
        </View>

        <View style={styles.flex}>
          <Text style={styles.docTitle}>{doc.name}</Text>
          <View style={styles.statusRow}>
            {isUploading ? (
              <Text style={styles.caption}>Uploading…</Text>
            ) : uploaded ? (
              <Text style={styles.uploaded}>Uploaded</Text>
            ) : (
              <Text style={doc.required ? styles.required : styles.caption}>
                {doc.required ? "Required" : "Optional"}
              </Text>
            )}
            {!isUploading && (
              <Text style={styles.caption}>
                {uploaded ? "Tap to replace" : "Tap to upload"}
              </Text>
            )}
          </View>
        </View>

        {!uploaded && !isUploading && (
          <Upload size={19} color={C.navy} />
        )}
      </TouchableOpacity>

      {uploaded && !isUploading && (
        <TouchableOpacity
          onPress={(e) => {
            e.stopPropagation?.();
            onRemove();
          }}
          accessibilityRole="button"
          accessibilityLabel={"Remove " + doc.name}
          style={styles.remove}
        >
          <X size={19} color="#AB3232" />
        </TouchableOpacity>
      )}
    </View>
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


  // Visual progress only. The original validation above controls navigation.
  const progress = docList.length
    ? Math.min(100, (uploadCount / docList.length) * 100)
    : 0;

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      <View style={styles.page}>
        {/* Registration navigation */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.back}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={21} color={C.navy} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Worker registration</Text>
          <Text style={styles.step}>4 of 7</Text>
        </View>

        <View
          style={styles.steps}
          accessible
          accessibilityLabel="Registration step 4 of 7"
        >
          {Array.from({ length: 7 }, (_, index) => (
            <View
              key={index}
              style={[
                styles.segment,
                index < 4 && styles.filled,
              ]}
            />
          ))}
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heading}>
            <Text style={styles.title}>Upload documents</Text>
            <Text style={styles.subtitle}>
              {cat?.name ? cat.name + " · " : ""}
              {isSupervisor ? "Supervisor" : "Worker"}
            </Text>
          </View>

          {docList.length > 0 && (
            <View style={styles.summary}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryTitle}>Documents uploaded</Text>
                <Text style={styles.counter}>
                  {uploadCount} / {docList.length}
                </Text>
              </View>

              <View style={styles.track}>
                <View
                  style={[
                    styles.bar,
                    { width: progress + "%" },
                  ]}
                />
              </View>

              <View style={styles.messageRow}>
                {allRequiredUploaded ? (
                  <CheckCircle color="#90E5BA" size={17} />
                ) : (
                  <Info color="#FFBC98" size={17} />
                )}
                <Text style={styles.message} accessibilityLiveRegion="polite">
                  {!requiredDocs.length
                    ? "All documents are optional."
                    : allRequiredUploaded
                      ? "All required documents uploaded."
                      : "Upload all required documents to continue."}
                </Text>
              </View>
            </View>
          )}

          {docList.length > 0 && (
            <View style={styles.listTitle}>
              <Text style={styles.sectionTitle}>Your documents</Text>
              <Text style={styles.formats}>JPG, PNG or PDF</Text>
            </View>
          )}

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
            <View style={styles.empty}>
              <CheckCircle size={32} color={C.green} />
              <Text style={styles.sectionTitle}>No documents required</Text>
              <Text style={styles.subtitle}>
                You can continue to the experience step.
              </Text>
            </View>
          )}

          {/* Document photo guidance */}
          {docList.length > 0 && (
            <View style={styles.tips}>
              <View style={styles.tipHeader}>
                <Info size={18} color={C.navy} />
                <Text style={styles.sectionTitle}>Photo guidelines</Text>
              </View>

              {[
                "Use bright, natural light.",
                "Keep all four corners in the photo.",
                "Avoid glare and check that the text is clear.",
                "Make sure the document is still valid.",
              ].map((tip) => (
                <View key={tip} style={styles.tipRow}>
                  <Check size={15} color={C.green} strokeWidth={2.5} />
                  <Text style={styles.tip}>{tip}</Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Separate footer keeps the button clear of the document list. */}
        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <TouchableOpacity
            onPress={handleNext}
            disabled={isNextDisabled}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Next: Experience"
            accessibilityState={{ disabled: isNextDisabled, busy: isSubmitting }}
            style={[
              styles.button,
              isNextDisabled && styles.disabled,
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator color={C.navy} />
            ) : (
              <>
                <Text style={styles.buttonText}>Next: Experience</Text>
                <ChevronRight size={20} color={C.navy} strokeWidth={2.5} />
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

  flex: {
    flex: 1,
  },

  header: {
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

  headerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: C.navy,
  },

  step: {
    fontSize: 13,
    fontWeight: "700",
    color: "#9D390C",
    backgroundColor: C.peach,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },

  steps: {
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

  filled: {
    backgroundColor: C.orange,
  },

  content: {
    paddingHorizontal: 1,
    paddingBottom: 24,
  },

  heading: {
    paddingVertical: 20,
    gap: 6,
  },

  title: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.6,
    textAlign: "center",
    color: C.navy,
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    color: C.text,
  },

  summary: {
    backgroundColor: C.navy,
    padding: 18,
    borderRadius: 22,
  },

  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  summaryTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: C.white,
  },

  counter: {
    color: "#FFD3BD",
    fontSize: 20,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },

  track: {
    height: 7,
    borderRadius: 4,
    backgroundColor: "#344861",
    marginVertical: 14,
    overflow: "hidden",
  },

  bar: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: C.orange,
  },

  messageRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  message: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: "#E2EBF8",
  },

  listTitle: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    marginTop: 22,
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: C.navy,
    flexShrink: 1,
  },

  formats: {
    fontSize: 12,
    fontWeight: "500",
    color: C.text,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 19,
    marginBottom: 12,
    shadowColor: C.navy,
    shadowRadius: 6,
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },

  completeCard: {
    borderColor: "#BDE4D0",
    backgroundColor: "#FBFFFD",
  },

  cardAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 13,
    gap: 12,
  },

  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.peach,
  },

  mint: {
    backgroundColor: C.mint,
  },

  docTitle: {
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 21,
    color: C.navy,
  },

  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 8,
    rowGap: 4,
    marginTop: 5,
  },

  caption: {
    fontSize: 12,
    lineHeight: 17,
    color: C.text,
  },

  required: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "700",
    color: "#A43C10",
  },

  uploaded: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "700",
    color: C.green,
  },

  remove: {
    height: 46,
    width: 44,
    marginRight: 4,
    alignItems: "center",
    justifyContent: "center",
  },

  empty: {
    padding: 24,
    borderRadius: 20,
    gap: 10,
    alignItems: "center",
    backgroundColor: C.mint,
  },

  tips: {
    marginTop: 6,
    backgroundColor: "#F5F7FB",
    padding: 16,
    borderRadius: 18,
    gap: 8,
  },

  tipHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },

  tipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  tip: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: "#475C74",
  },

  footer: {
    borderTopWidth: 1,
    borderTopColor: "#EDF0F4",
    paddingTop: 12,
  },

  button: {
    backgroundColor: C.orange,
    borderRadius: 28,
    minHeight: 54,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  disabled: {
    backgroundColor: "#E7EBF1",
  },

  buttonText: {
    fontSize: 16,
    fontWeight: "800",
    color: C.navy,
    flexShrink: 1,
  },

});

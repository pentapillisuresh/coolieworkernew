import {
  View, Text, ScrollView, TouchableOpacity, Share, Dimensions, StatusBar,
  Alert, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView,
  Platform, Image, Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  User, Settings, Award, HelpCircle, LogOut, ChevronRight, Share2, Star,
  Briefcase, CreditCard, FileText, Users, X, Camera, Check, Plus, Trash2,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import { useState, useEffect, useCallback } from "react";
import * as ImagePicker from "expo-image-picker";
import useAppStore from "@/store/useAppStore";
import authService from "@/services/authService";
import userService from "@/services/userService";
import workerService from "@/services/workerService";
import documentService from "../../services/documentService";
import SignedImage from "../../components/SignedImage";

const { width } = Dimensions.get("window");
const C = {
  orange: "#FF6B35", white: "#FFFFFF", bg: "#F4F6FA", text2: "#6B7280",
  border: "#E5E7EB", success: "#10B981", dark: "#1A1A2E", error: "#EF4444",
};

// ─── Reusable bits ──────────────────────────────────────────────────
function MenuItem({ icon: Icon, label, sub, color, badge, onPress, danger }) {
  return (
    <TouchableOpacity onPress={onPress} style={{
      flexDirection: "row", alignItems: "center", backgroundColor: C.white,
      padding: 14, borderRadius: 14, marginBottom: 8,
      borderWidth: 1, borderColor: C.border,
    }}>
      <View style={{ width: 38, height: 38, borderRadius: 11,
        backgroundColor: color + "15", alignItems: "center",
        justifyContent: "center", marginRight: 12 }}>
        <Icon size={18} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: "700",
          color: danger ? C.error : C.dark }}>{label}</Text>
        {sub && <Text style={{ color: C.text2, fontSize: 11, marginTop: 1 }}
          numberOfLines={1}>{sub}</Text>}
      </View>
      {badge && (
        <View style={{ backgroundColor: C.orange, paddingHorizontal: 6,
          paddingVertical: 2, borderRadius: 8, marginRight: 6 }}>
          <Text style={{ color: C.white, fontSize: 8, fontWeight: "800" }}>{badge}</Text>
        </View>
      )}
      <ChevronRight size={16} color={danger ? C.error : "#D1D5DB"} />
    </TouchableOpacity>
  );
}

/** Bottom-sheet wrapper used by every edit modal. */
function BottomSheet({ visible, onClose, title, children, insets }) {
  return (
    <Modal visible={visible} transparent animationType="slide"
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}>
        <TouchableOpacity activeOpacity={1} onPress={Keyboard.dismiss}
          style={{ flex: 1, justifyContent: "flex-end",
            backgroundColor: "rgba(0,0,0,0.45)" }}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}
            style={{ backgroundColor: C.white,
              borderTopLeftRadius: 28, borderTopRightRadius: 28,
              paddingHorizontal: 20, paddingTop: 12,
              paddingBottom: insets.bottom + 20, maxHeight: "88%" }}>
            <View style={{ width: 40, height: 4, borderRadius: 2,
              backgroundColor: "#E5E7EB", alignSelf: "center", marginBottom: 12 }} />
            <View style={{ flexDirection: "row", justifyContent: "space-between",
              alignItems: "center", marginBottom: 16 }}>
              <Text style={{ color: C.dark, fontSize: 18, fontWeight: "900" }}>
                {title}
              </Text>
              <TouchableOpacity onPress={onClose} style={{ width: 36, height: 36,
                borderRadius: 18, backgroundColor: "#F4F6FA",
                alignItems: "center", justifyContent: "center" }}>
                <X size={18} color={C.dark} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Field({ label, value, onChangeText, keyboardType, editable = true,
  placeholder, autoCapitalize = "sentences" }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ color: C.text2, fontSize: 11, fontWeight: "700",
        marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor="#B0B7C3"
        autoCapitalize={autoCapitalize}
        editable={editable}
        style={{
          backgroundColor: editable ? "#F4F6FA" : "#EFEFEF",
          borderRadius: 12, height: 48, paddingHorizontal: 14,
          fontSize: 15, fontWeight: "600", color: C.dark,
          borderWidth: 1, borderColor: C.border,
        }}
      />
    </View>
  );
}

function PrimaryButton({ onPress, loading, label, disabled }) {
  return (
    <TouchableOpacity onPress={onPress} disabled={loading || disabled}
      style={{ backgroundColor: C.orange, height: 50, borderRadius: 14,
        alignItems: "center", justifyContent: "center", marginTop: 6,
        opacity: loading || disabled ? 0.6 : 1 }}>
      {loading ? <ActivityIndicator color={C.white} />
        : <Text style={{ color: C.white, fontSize: 15, fontWeight: "800" }}>{label}</Text>}
    </TouchableOpacity>
  );
}

// ─── Screen ─────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user: storeUser, worker: storeWorker, logout, setUser, setWorker } = useAppStore();

  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ rating: 0, totalJobs: 0, experience: 0 });

  // Modal state
  const [personalOpen, setPersonalOpen] = useState(false);
  const [bankOpen, setBankOpen]         = useState(false);
  const [docsOpen, setDocsOpen]         = useState(false);

  const [saving, setSaving] = useState(false);

  // Personal form
  const [pForm, setPForm] = useState({ name: "", email: "" });

  // Bank form
  const [bForm, setBForm] = useState({
    accountHolderName: "", accountNumber: "", ifscCode: "",
    bankName: "", branchName: "", upiId: "",
  });

  // Documents form
  const [docs, setDocs] = useState([]);
  const [newDocType, setNewDocType] = useState("aadhaar");
  const [pickedFile, setPickedFile] = useState(null);
  const [editingDocId, setEditingDocId] = useState(null);

  // ─── Load profile ─────────────────────────────────────────────
  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await userService.getProfile();
      setProfile(data);
      if (setUser && data) setUser(data);
      if (setWorker && data?.Worker) setWorker(data.Worker);
    } catch (e) {
      console.error("Load profile error:", e);
      Alert.alert("Error", "Failed to load profile. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [setUser, setWorker]);

  const loadStats = useCallback(async () => {
    try {
      const s = await workerService.getStats();
      if (s) setStats({
        rating: s.rating || 0,
        totalJobs: s.totalJobs || 0,
        experience: s.experience || 0,
      });
    } catch (e) { /* non-fatal */ }
  }, []);

  useEffect(() => {
    loadProfile();
    loadStats();
  }, [loadProfile, loadStats]);

  // Derived
  const user   = profile || storeUser || {};
  const worker = profile?.Worker || storeWorker || {};
  const bank   = worker?.BankDetail || {};
  const documentList = worker?.Documents || [];

  const expYears = worker?.experience || stats.experience || 0;
  const expLabel = expYears === 0 ? "Fresher"
    : expYears <= 3 ? "1-3 Years"
    : expYears <= 5 ? "3-5 Years"
    : expYears <= 10 ? "5-10 Years" : "10+ Years";

  const professionShort = (worker?.profession || "Worker").split(",")[0];

  // ─── Openers ──────────────────────────────────────────────────
  const openPersonal = () => {
    setPForm({ name: user?.name || "", email: user?.email || "" });
    setPersonalOpen(true);
  };

  const openBank = () => {
    setBForm({
      accountHolderName: bank?.accountHolderName || "",
      accountNumber:     bank?.accountNumber || "",
      ifscCode:          bank?.ifscCode || "",
      bankName:          bank?.bankName || "",
      branchName:        bank?.branchName || "",
      upiId:             bank?.upiId || "",
    });
    setBankOpen(true);
  };

  const openDocs = () => {
    setDocs([...documentList]);
    setPickedFile(null);
    setNewDocType("aadhaar");
    setEditingDocId(null);
    setDocsOpen(true);
  };

  // ─── Save: personal ───────────────────────────────────────────
  const savePersonal = async () => {
    if (!pForm.name.trim()) {
      Alert.alert("Validation", "Name cannot be empty.");
      return;
    }
    setSaving(true);
    try {
      const updated = await userService.updateProfile({
        name: pForm.name.trim(),
        email: pForm.email.trim(),
      });
      // Merge into local profile
      setProfile((p) => ({ ...(p || {}), ...updated }));
      if (setUser) setUser({ ...(user || {}), ...updated });
      setPersonalOpen(false);
      Alert.alert("Saved", "Profile updated successfully.");
    } catch (e) {
      Alert.alert("Error", e?.response?.data?.error || e?.error || "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  // ─── Save: bank ───────────────────────────────────────────────
  const saveBank = async () => {
    const { accountHolderName, accountNumber, ifscCode, bankName, upiId } = bForm;
    if (!upiId && (!accountHolderName || !accountNumber || !ifscCode || !bankName)) {
      Alert.alert("Validation",
        "Provide either a UPI ID or full bank account details.");
      return;
    }
    setSaving(true);
    try {
      const updated = await workerService.saveBankDetails({
        ...bForm,
        accountNumber: bForm.accountNumber?.trim(),
        ifscCode: bForm.ifscCode?.trim().toUpperCase(),
      });
      setProfile((p) => ({
        ...(p || {}),
        Worker: { ...(p?.Worker || {}), BankDetail: { ...(bank || {}), ...updated } },
      }));
      setBankOpen(false);
      Alert.alert("Saved", "Bank details updated.");
    } catch (e) {
      Alert.alert("Error", e?.response?.data?.error || e?.error || "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  // ─── Documents ────────────────────────────────────────────────
  const pickDocumentFile = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== "granted") {
      Alert.alert("Permission needed",
        "Allow photo access to upload your document.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: false,
    });
    if (res.canceled) return;
    const asset = res.assets[0];
    setPickedFile({
      uri: asset.uri,
      name: asset.fileName || `doc_${Date.now()}.jpg`,
      type: asset.mimeType || "image/jpeg",
    });
  };

  const submitDocument = async () => {
    if (!pickedFile) {
      Alert.alert("No file", "Please pick a document image first.");
      return;
    }
    setSaving(true);
    try {

      if (editingDocId) {
        console.log("rrr edit::")

        // Update existing
        const updated = await documentService.updateDocument(editingDocId, {
          documentType: newDocType,
          file: pickedFile,
        });
        setDocs((prev) =>
          prev.map((d) => (d.id === editingDocId ? { ...d, ...updated } : d))
        );
      } else {
        // Add new
        const created = await documentService.uploadDocument(newDocType, pickedFile);        setDocs((prev) => [...prev, created]);
      }
      setPickedFile(null);
      setEditingDocId(null);
      setNewDocType("aadhaar");
      // Refresh profile so the parent card reflects new docs
      await loadProfile();
    } catch (e) {
      Alert.alert("Error", e?.response?.data?.error || e?.error || "Upload failed.");
    } finally {
      setSaving(false);
    }
  };

  const startEditDocument = (doc) => {
    setEditingDocId(doc.id);
    setNewDocType(doc.documentType);
    setPickedFile(null);
  };

  const deleteDocument = (id) => {
    Alert.alert("Delete document", "Remove this document?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          try {
            await documentService.remove(id);
            setDocs((prev) => prev.filter((d) => d.id !== id));
            await loadProfile();
          } catch (e) {
            Alert.alert("Error", "Failed to delete document.");
          }
        },
      },
    ]);
  };

  // ─── Logout / share ───────────────────────────────────────────
  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: async () => {
        try { await authService.logout(); logout(); router.replace("/auth/login"); }
        catch (e) { console.error(e); }
      }},
    ]);
  };

  const onShare = () => {
    Share.share({
      message: `Join me on COOLIE – India's #1 worker platform! Use my referral code KW-${Math.floor(Math.random() * 9000 + 1000)} to earn ₹500 bonus. Download now!`,
    });
  };

  // ─── Render ───────────────────────────────────────────────────
  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: "center",
        alignItems: "center" }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />

      {/* Header (unchanged) */}
      <View style={{ backgroundColor: C.orange, paddingTop: insets.top + 16,
        paddingHorizontal: 16, paddingBottom: 20,
        borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
        <View style={{ flexDirection: "row", alignItems: "center",
          justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ width: 56, height: 56, borderRadius: 18,
              backgroundColor: "rgba(255,255,255,0.15)",
              alignItems: "center", justifyContent: "center",
              borderWidth: 2, borderColor: "rgba(255,255,255,0.2)" }}>
              {user?.profileImage ? (
                <Image source={{ uri: user.profileImage }}
                  style={{ width: 52, height: 52, borderRadius: 16 }} />
              ) : (
                <Text style={{ fontSize: 28 }}>
                  {professionShort === "Electrician" ? "⚡"
                    : professionShort === "Plumber" ? "🔧"
                    : professionShort === "Carpenter" ? "🪚"
                    : professionShort === "Painter" ? "🎨"
                    : professionShort.includes("Cleaning") ? "🧹"
                    : professionShort === "Beautician" ? "💄" : "👷"}
                </Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}
                numberOfLines={1}>
                {user?.name || "Coolie Worker"}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center",
                gap: 6, marginTop: 2 }}>
                <View style={{ backgroundColor: "rgba(255,255,255,0.15)",
                  paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 }}>
                  <Text style={{ color: C.white, fontSize: 9, fontWeight: "700" }}
                    numberOfLines={1}>
                    {professionShort}
                  </Text>
                </View>
                <View style={{ backgroundColor: worker?.isVerified
                  ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.15)",
                  paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 }}>
                  <Text style={{ color: worker?.isVerified ? C.success : C.white,
                    fontSize: 9, fontWeight: "700" }}>
                    {worker?.isVerified ? "✓ Verified" : "Pending"}
                  </Text>
                </View>
              </View>
            </View>
          </View>
          <TouchableOpacity onPress={() => {}} style={{ width: 36, height: 36,
            borderRadius: 10, backgroundColor: "rgba(255,255,255,0.15)",
            alignItems: "center", justifyContent: "center" }}>
            <Settings size={18} color={C.white} />
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: "row", marginTop: 14,
          backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 14, padding: 12 }}>
          {[
            { label: "Rating",     value: `${stats.rating || 0}⭐` },
            { label: "Jobs",       value: `${stats.totalJobs || 0}` },
            { label: "Experience", value: expLabel.split(" ")[0] || "0" },
          ].map((s, i) => (
            <View key={s.label} style={{ flex: 1, alignItems: "center",
              borderRightWidth: i < 2 ? 1 : 0,
              borderRightColor: "rgba(255,255,255,0.15)" }}>
              <Text style={{ color: C.white, fontSize: 14, fontWeight: "900" }}>
                {s.value}
              </Text>
              <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 10,
                fontWeight: "600", marginTop: 1 }}>{s.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Body */}
      <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 12 }}>
        <View style={{ flex: 1, backgroundColor: C.white, borderRadius: 20,
          shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 16,
          shadowOffset: { width: 0, height: 4 }, elevation: 8,
          padding: 14, overflow: "hidden" }}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <TouchableOpacity onPress={onShare} style={{ backgroundColor: C.dark,
              borderRadius: 14, padding: 14, marginBottom: 14,
              flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 12,
                backgroundColor: "rgba(255,107,53,0.2)",
                alignItems: "center", justifyContent: "center" }}>
                <Share2 size={20} color={C.orange} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.white, fontSize: 14, fontWeight: "800" }}>
                  Refer & Earn ₹500
                </Text>
                <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 11,
                  marginTop: 2 }}>
                  Invite friends and earn rewards!
                </Text>
              </View>
              <ChevronRight size={18} color={C.orange} />
            </TouchableOpacity>

            <Text style={{ color: C.text2, fontSize: 10, fontWeight: "700",
              letterSpacing: 1, marginBottom: 8, textTransform: "uppercase" }}>
              My Profile
            </Text>

            <MenuItem
              icon={User}
              label="Personal Information"
              sub={`${user?.name || ""} • ${user?.mobile || ""}`}
              color="#3B82F6"
              onPress={openPersonal}
            />
            <MenuItem
              icon={Briefcase}
              label="Work Profile"
              sub={`${professionShort} • ${expLabel}`}
              color={C.orange}
            />
            <MenuItem
              icon={FileText}
              label="My Documents"
              sub={documentList.length
                ? `${documentList.length} uploaded`
                : "Add or view documents"}
              color="#7C3AED"
              onPress={openDocs}
            />
            <MenuItem
              icon={CreditCard}
              label="Bank Details"
              sub={bank?.bankName
                ? `${bank.bankName} ••••${bank.accountNumber?.slice(-4) || ""}`
                : "Add bank details"}
              color={C.success}
              onPress={openBank}
            />

            {worker?.isSupervisor && (
              <>
                <Text style={{ color: C.text2, fontSize: 10, fontWeight: "700",
                  letterSpacing: 1, marginTop: 4, marginBottom: 8,
                  textTransform: "uppercase" }}>
                  Supervisor
                </Text>
                <MenuItem icon={Users} label="My Team"
                  sub="Manage workers & assignments" color="#3B82F6"
                  onPress={() => router.push("/supervisor/team")} />
                <MenuItem icon={Award} label="Projects"
                  sub="Active & upcoming projects" color={C.orange}
                  onPress={() => router.push("/supervisor/projects")} />
              </>
            )}

            <Text style={{ color: C.text2, fontSize: 10, fontWeight: "700",
              letterSpacing: 1, marginTop: 4, marginBottom: 8,
              textTransform: "uppercase" }}>
              Grow
            </Text>
            <MenuItem icon={Award} label="My Achievements"
              sub={`${stats.totalJobs || 0} jobs completed`}
              color="#F59E0B" onPress={() => {}} />

            <Text style={{ color: C.text2, fontSize: 10, fontWeight: "700",
              letterSpacing: 1, marginTop: 4, marginBottom: 8,
              textTransform: "uppercase" }}>
              Support
            </Text>
            <MenuItem icon={HelpCircle} label="Help & Support"
              sub="FAQ, Live chat, Call support" color="#6366F1"
              onPress={() => router.push("/support")} />

            <TouchableOpacity onPress={handleLogout} style={{ flexDirection: "row",
              alignItems: "center", justifyContent: "center", gap: 8,
              paddingVertical: 14, marginTop: 4 }}>
              <LogOut size={18} color="#EF4444" />
              <Text style={{ color: "#EF4444", fontSize: 14, fontWeight: "800" }}>
                Logout
              </Text>
            </TouchableOpacity>

            <Text style={{ textAlign: "center", color: "#D1D5DB",
              fontSize: 10, marginTop: 6 }}>
              COOLIE Worker App v2.0.0 • © 2026
            </Text>
          </ScrollView>
        </View>
      </View>

      {/* ── Personal Info modal ────────────────────────────────── */}
      <BottomSheet visible={personalOpen} onClose={() => setPersonalOpen(false)}
        title="Personal Information" insets={insets}>
        <Field label="Full Name" value={pForm.name}
          onChangeText={(v) => setPForm((f) => ({ ...f, name: v }))}
          placeholder="Enter your full name" />
        <Field label="Email" value={pForm.email}
          onChangeText={(v) => setPForm((f) => ({ ...f, email: v }))}
          keyboardType="email-address" autoCapitalize="none"
          placeholder="you@example.com" />
        {/* <Field label="Mobile" value={user?.mobile || ""} editable={false} /> */}
        <Text style={{ color: C.text2, fontSize: 11, marginBottom: 8 }}>
          Mobile number can't be changed here. Contact support if needed.
        </Text>
        <PrimaryButton onPress={savePersonal} loading={saving} label="Save Changes" />
      </BottomSheet>

      {/* ── Bank modal ─────────────────────────────────────────── */}
      <BottomSheet visible={bankOpen} onClose={() => setBankOpen(false)}
        title="Bank Details" insets={insets}>
        <Field label="Account Holder Name" value={bForm.accountHolderName}
          onChangeText={(v) => setBForm((f) => ({ ...f, accountHolderName: v }))} />
        <Field label="Account Number" value={bForm.accountNumber}
          onChangeText={(v) => setBForm((f) => ({ ...f, accountNumber: v.replace(/\D/g, "") }))}
          keyboardType="number-pad" />
        <Field label="IFSC Code" value={bForm.ifscCode}
          onChangeText={(v) => setBForm((f) => ({ ...f, ifscCode: v.toUpperCase() }))}
          autoCapitalize="characters" placeholder="HDFC0001234" />
        <Field label="Bank Name" value={bForm.bankName}
          onChangeText={(v) => setBForm((f) => ({ ...f, bankName: v }))} />
        <Field label="Branch Name" value={bForm.branchName}
          onChangeText={(v) => setBForm((f) => ({ ...f, branchName: v }))} />
        <Field label="UPI ID (optional)" value={bForm.upiId}
          onChangeText={(v) => setBForm((f) => ({ ...f, upiId: v }))}
          autoCapitalize="none" placeholder="name@bank" />
        <PrimaryButton onPress={saveBank} loading={saving} label="Save Bank Details" />
      </BottomSheet>

      {/* ── Documents modal ────────────────────────────────────── */}
      <BottomSheet visible={docsOpen} onClose={() => setDocsOpen(false)}
        title="My Documents" insets={insets}>

        {/* Existing docs */}
        {docs.length > 0 && (
          <>
            <Text style={{ color: C.text2, fontSize: 11, fontWeight: "700",
              textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>
              Uploaded ({docs.length})
            </Text>
            {docs.map((d,i) => (
              <View key={d.id} style={{ flexDirection: "row", alignItems: "center",
                padding: 10, backgroundColor: "#F4F6FA", borderRadius: 12,
                marginBottom: 8, gap: 10 }}>

<SignedImage key={i} path={d.filePath} style={styles.photoThumb} />

                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.dark, fontSize: 13, fontWeight: "700",
                    textTransform: "capitalize" }}>
                    {d.documentType}
                  </Text>
                  <Text style={{ color: d.isVerified ? C.success : C.text2,
                    fontSize: 11, fontWeight: "600" }}>
                    {d.isVerified ? "Verified" : "Pending verification"}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => startEditDocument(d)}
                  style={{ padding: 8, borderRadius: 8, backgroundColor: C.white }}>
                  <Camera size={16} color={C.orange} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteDocument(d.id)}
                  style={{ padding: 8, borderRadius: 8, backgroundColor: C.white }}>
                  <Trash2 size={16} color={C.error} />
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}

        {/* Add / edit form */}
        <Text style={{ color: C.text2, fontSize: 11, fontWeight: "700",
          textTransform: "uppercase", letterSpacing: 0.5,
          marginTop: 8, marginBottom: 8 }}>
          {editingDocId ? "Replace Document" : "Add Document"}
        </Text>

        {/* Document type chips */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8,
          marginBottom: 12 }}>
          {["aadhaar", "pan", "photo", "license", "certificate"].map((t) => (
            <TouchableOpacity key={t} onPress={() => setNewDocType(t)}
              style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
                backgroundColor: newDocType === t ? "#FFF7F4" : C.white,
                borderWidth: 2,
                borderColor: newDocType === t ? C.orange : C.border }}>
              <Text style={{ color: newDocType === t ? C.orange : C.dark,
                fontSize: 12, fontWeight: "700", textTransform: "capitalize" }}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* File picker */}
        <TouchableOpacity onPress={pickDocumentFile}
          style={{ height: 120, borderRadius: 14, borderWidth: 2,
            borderColor: C.border, borderStyle: "dashed",
            backgroundColor: "#FAFAFA", alignItems: "center",
            justifyContent: "center", marginBottom: 12, overflow: "hidden" }}>
          {pickedFile ? (
            <Image source={{ uri: pickedFile.uri }}
              style={{ width: "100%", height: "100%" }} resizeMode="cover" />
          ) : (
            <>
              <Camera size={26} color={C.orange} />
              <Text style={{ color: C.text2, fontSize: 12, marginTop: 6,
                fontWeight: "600" }}>
                Tap to pick an image
              </Text>
            </>
          )}
        </TouchableOpacity>

        <View style={{ flexDirection: "row", gap: 10 }}>
          {editingDocId && (
            <TouchableOpacity
              onPress={() => { setEditingDocId(null); setPickedFile(null);
                setNewDocType("aadhaar"); }}
              style={{ flex: 1, height: 50, borderRadius: 14,
                borderWidth: 2, borderColor: C.border, backgroundColor: C.white,
                alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: C.dark, fontWeight: "800" }}>Cancel Edit</Text>
            </TouchableOpacity>
          )}
          <View style={{ flex: editingDocId ? 2 : 1 }}>
            <PrimaryButton
              onPress={submitDocument}
              loading={saving}
              disabled={!pickedFile}
              label={editingDocId ? "Replace Document" : "Upload Document"}
            />
          </View>
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = {
  photoThumb: { width: 44, height: 44, borderRadius: 10,
    backgroundColor: "#E5E7EB" },
};
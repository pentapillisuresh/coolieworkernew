import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  TextInput,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ChevronRight,
  Check,
  X,
  Trash2,
  Briefcase,
} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";

const navy = "#102137";
const orange = "#FF793F";
const peach = "#FFF0E6";

function Picture({ image, size }) {
  const [failed, setFailed] = useState(false);
  const uri = typeof image === "string" ? image.trim() : image?.uri;
  return (
    <View style={[s.photo, { width: size, height: size, borderRadius: size / 2 }]}>
      {uri && !failed ? (
        <Image
          source={{ uri }}
          resizeMode="cover"
          style={{ width: size, height: size, borderRadius: size / 2 }}
          onError={() => setFailed(true)}
        />
      ) : <Briefcase size={26} color={navy} />}
    </View>
  );
}

export default function SubcategoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const available = Math.min(width - insets.left - insets.right, 600);
  const size = Math.min(76, Math.floor((available - 32) / 3) - 14);
  const { registrationData, updateRegistration } = useAppStore();
  const cat = registrationData.category;

  const [selectedSubs, setSelectedSubs] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMember, setNewMember] = useState({ name: "", phone: "", skill: "" });
  const [isSupervisor, setIsSupervisor] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  if (!cat) {
    return (
      <View style={s.empty}>
        <Text style={s.title}>
          No category selected
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={s.button}
        >
          <Text style={s.bold}>
            Go Back
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isConstruction = cat.id === "construction" || cat.slug?.includes("construction");
  const isSupervisorSelected = selectedSubs.some(s => s.isSupervisor);

  const toggleSubcategory = (sub) => {
    if (isConstruction) {
      setSelectedSubs([sub]);
      setIsSupervisor(sub.isSupervisor || false);
      // Reset team if switching away from supervisor
      if (!sub.isSupervisor) {
        setTeamMembers([]);
      }
    } else {
      setSelectedSubs((prev) =>
        prev.find((s) => s.id === sub.id)
          ? prev.filter((s) => s.id !== sub.id)
          : [...prev, sub]
      );
    }
  };

  const toggleSkill = (skill) => {
    setSelectedSkills((prev) =>
      prev.find((s) => s.id === skill.id)
        ? prev.filter((s) => s.id !== skill.id)
        : [...prev, skill]
    );
  };

  const addTeamMember = () => {
    if (!newMember.name.trim() || !newMember.phone.trim() || !newMember.skill.trim()) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }
    if (newMember.phone.length < 10) {
      Alert.alert("Error", "Please enter a valid phone number");
      return;
    }
    setTeamMembers([...teamMembers, { ...newMember, id: Date.now().toString() }]);
    setNewMember({ name: "", phone: "", skill: "" });
    setShowAddModal(false);
  };

  const removeTeamMember = (id) => {
    setTeamMembers(teamMembers.filter(m => m.id !== id));
  };

  const canContinue = () => {
    if (isConstruction) {
      if (selectedSubs.length === 0) return false;
      if (isSupervisorSelected && teamMembers.length === 0) return false;
      if (!isSupervisorSelected && selectedSkills.length === 0) return false;
      return true;
    }
    return selectedSubs.length > 0;
  };

  const handleContinue = () => {
    console.log("subcat_Reg::", registrationData)
    updateRegistration({
      subcategory: selectedSubs,
      selectedSkills,
      isSupervisor: isSupervisorSelected,
      teamMembers: isSupervisorSelected ? teamMembers : [],
    });
    router.push("/register/details");
  };

  // Build subcategories from services
  const subcategories = cat.subcategories || cat.Services?.map(s => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    description: s.description,
    basePrice: s.basePrice,
    duration: s.duration,
    metadata: s.metadata,
    image: s.image,
    isSupervisor: s.metadata?.isSupervisor || false,
  })) || [];

  // Build skills from metadata
  const skills = cat.individualSkills || cat.metadata?.skills || [];

  const close = () => setShowAddModal(false);
  const bottom = Math.max(12, insets.bottom);

  return (
    <View style={[s.screen, {
      paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right,
    }]}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
      />
      <View style={s.page}>
        <View style={s.row}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={s.back}
            accessibilityLabel="Go back"
          >
            <ArrowLeft
              size={21}
              color={navy}
            />
          </TouchableOpacity>
          <Text style={[s.bold, s.fill]}>
            Worker registration
          </Text>
          <Text style={s.pill}>
            2 of 7
          </Text>
        </View>

        {/* Step 2 of 7 */}
        <View style={s.track}>
          {Array.from({ length: 7 }, (_, i) => (
            <View
              key={i}
              style={[s.segment, i < 2 && s.orange]}
            />
          ))}
        </View>

        <ScrollView
          style={s.fill}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          <View style={s.heading}>
            <Text style={s.title}>
              {cat.name}
            </Text>
            <Text style={s.note}>
              {isConstruction ? "Choose one worker type." : "Select one or more specializations."}
            </Text>
          </View>
          {/* Worker types and specializations share the same circle layout. */}
          <View style={s.grid}>
            {subcategories.map(sub => {
              const active = selectedSubs.some(item => item.id === sub.id);
              return (
                <TouchableOpacity
                  key={sub.id}
                  onPress={() => toggleSubcategory(sub)}
                  accessibilityRole={isConstruction ? "radio" : "checkbox"}
                  accessibilityState={{ checked: active }}
                  style={[s.item, sub.isComingSoon && { opacity: 0.5 }]}
                >
                  <View style={{ width: size, height: size }}>
                    <Picture
                      key={sub.image?.uri || sub.image || sub.id}
                      image={sub.image}
                      size={size}
                    />
                    {active && (
                      <>
                        <View style={[s.ring, { borderRadius: size / 2 }]} />
                        <View style={s.badge}><Check size={14} color={navy} strokeWidth={3} /></View>
                      </>
                    )}
                  </View>
                  <Text style={[s.name, active && s.accent]}>
                    {sub.name}
                  </Text>
                  <Text style={s.count}>
                    {sub.Services?.length || 0} services
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Supervisor team management */}
          {isConstruction && isSupervisorSelected && (
            <View>
              <View style={s.row}>
                <Text style={[s.bold, s.fill]}>
                  Team members ({teamMembers.length})
                </Text>
                <TouchableOpacity onPress={() => setShowAddModal(true)}>
                  <Text style={s.pill}>
                    + Add member
                  </Text>
                </TouchableOpacity>
              </View>
              {!teamMembers.length && <Text style={s.note}>Add a worker to your team.</Text>}
              {teamMembers.map(member => (
                <View
                  key={member.id}
                  style={[s.row, s.line]}
                >
                  <View style={s.fill}>
                    <Text style={s.bold}>
                      {member.name}
                    </Text>
                    <Text style={s.detail}>
                      {member.phone} · {member.skill}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => removeTeamMember(member.id)}
                    hitSlop={10}
                    accessibilityLabel={"Remove " + member.name}
                  >
                    <Trash2
                      size={20}
                      color="#BD3838"
                    />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* Individual worker skills */}
          {isConstruction && !isSupervisorSelected && selectedSubs.length > 0 && skills.length > 0 && (
            <View>
              <Text style={s.bold}>
                Select your skills
              </Text>
              <Text style={s.detail}>
                You can select multiple skills.
              </Text>
              {skills.map(skill => {
                const active = selectedSkills.some(item => item.id === skill.id);
                return (
                  <TouchableOpacity
                    key={skill.id}
                    onPress={() => toggleSkill(skill)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: active }}
                    style={[s.row, s.line]}
                  >
                    <View style={[s.box, active && s.orange]}>
                      {active && <Check size={15} color={navy} />}
                    </View>
                    <Text style={[s.bold, s.fill]}>
                      {skill.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </ScrollView>

        {/* Continue to worker details */}
        <View style={[s.footer, { paddingBottom: bottom }]}>
          <TouchableOpacity
            onPress={handleContinue}
            disabled={!canContinue()}
            style={[s.button, !canContinue() && s.disabled]}
          >
            <Text style={s.bold}>
              Continue
            </Text>
            <ChevronRight
              size={20}
              color={navy}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Add team member */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={close}
      >
        <KeyboardAvoidingView
          style={[s.overlay, { paddingTop: insets.top + 12 }]}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            style={s.sheet}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 10 }}
          >
            <View style={s.row}>
              <Text style={[s.bold, s.fill]}>
                Add team member
              </Text>
              <TouchableOpacity
                onPress={close}
                style={s.back}
                accessibilityLabel="Close"
              >
                <X
                  size={20}
                  color={navy}
                />
              </TouchableOpacity>
            </View>

            {/* Full name */}
            <View style={{ marginBottom: 16 }}>
              <Text style={s.bold}>
                Full Name *
              </Text>
              <TextInput
                style={s.input}
                placeholder="Enter worker name"
                placeholderTextColor="#748197"
                value={newMember.name}
                onChangeText={(text) =>
                  setNewMember({
                    ...newMember,
                    name: text,
                  })
                }
              />
            </View>

            {/* Phone number */}
            <View style={{ marginBottom: 16 }}>
              <Text style={s.bold}>
                Phone Number *
              </Text>
              <TextInput
                style={s.input}
                placeholder="Enter 10-digit phone number"
                placeholderTextColor="#748197"
                keyboardType="phone-pad"
                maxLength={10}
                value={newMember.phone}
                onChangeText={(text) =>
                  setNewMember({
                    ...newMember,
                    phone: text,
                  })
                }
              />
            </View>

            {/* Skill */}
            <View style={{ marginBottom: 16 }}>
              <Text style={s.bold}>
                Skill *
              </Text>
              <TextInput
                style={s.input}
                placeholder="Enter worker skill (e.g., Mason, Helper)"
                placeholderTextColor="#748197"
                value={newMember.skill}
                onChangeText={(text) =>
                  setNewMember({
                    ...newMember,
                    skill: text,
                  })
                }
              />
            </View>
            <TouchableOpacity
              onPress={addTeamMember}
              style={s.button}
            >
              <Text style={s.bold}>
                Add member
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const center = {
  alignItems: "center",
  justifyContent: "center",
};
const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "white",
  },

  page: {
    flex: 1,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    paddingHorizontal: 16,
  },

  fill: {
    flex: 1,
  },

  empty: {
    ...center,
    flex: 1,
    gap: 18,
    backgroundColor: "white",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },

  back: {
    ...center,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F3F5F8",
  },

  bold: {
    fontSize: 15,
    fontWeight: "700",
    color: navy,
  },

  pill: {
    color: "#9D390C",
    backgroundColor: peach,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
    fontWeight: "700",
    fontSize: 13,
  },

  track: {
    flexDirection: "row",
    gap: 5,
    marginBottom: 6,
  },

  segment: {
    flex: 1,
    height: 4,
    borderRadius: 3,
    backgroundColor: "#E9EDF3",
  },

  orange: {
    backgroundColor: orange,
    borderColor: orange,
  },

  heading: {
    paddingTop: 18,
    paddingBottom: 26,
    gap: 7,
  },

  title: {
    fontSize: 24,
    fontWeight: "800",
    color: navy,
    textAlign: "center",
  },

  note: {
    color: "#637085",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },

  item: {
    width: "33.3333%",
    alignItems: "center",
    paddingHorizontal: 3,
    marginBottom: 22,
  },

  photo: {
    ...center,
    backgroundColor: peach,
    overflow: "hidden",
  },

  ring: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2.5,
    borderColor: orange,
  },

  badge: {
    ...center,
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "white",
    backgroundColor: orange,
  },

  name: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
    color: navy,
  },

  accent: {
    color: "#A73B0A",
  },

  count: {
    marginTop: 3,
    fontSize: 12,
    color: "#637085",
    textAlign: "center",
  },

  detail: {
    color: "#637085",
    fontSize: 13,
    marginTop: 4,
  },

  line: {
    borderBottomWidth: 1,
    borderColor: "#EDF0F4",
    minHeight: 52,
  },

  box: {
    ...center,
    width: 23,
    height: 23,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: "#BCC6D4",
  },

  footer: {
    borderTopWidth: 1,
    borderColor: "#EDF0F4",
    paddingTop: 12,
  },

  button: {
    ...center,
    backgroundColor: orange,
    borderRadius: 28,
    minHeight: 54,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: "row",
    gap: 6,
  },

  disabled: {
    backgroundColor: "#E7EBF1",
  },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(16,33,55,0.48)",
    justifyContent: "flex-end",
  },

  sheet: {
    flexGrow: 0,
    backgroundColor: "white",
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },

  input: {
    marginTop: 7,
    backgroundColor: "#F6F8FB",
    borderRadius: 14,
    minHeight: 50,
    borderWidth: 1,
    borderColor: "#E3E8EF",
    paddingHorizontal: 14,
    fontSize: 16,
    color: navy,
  },
});

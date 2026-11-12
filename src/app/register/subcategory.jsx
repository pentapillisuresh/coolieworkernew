import { useState, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, Dimensions, Image, ImageBackground, StatusBar, FlatList, TextInput, Modal, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, ChevronRight, Check, X, UserPlus, Trash2, Users } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import serviceService from "@/services/serviceService";
const { width, height } = Dimensions.get("window");
const CARD_W = (width - 54) / 2;
const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  card: "#FFFFFF",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
};

export default function SubcategoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
      <View style={{ flex: 1, backgroundColor: C.navy, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: C.white }}>No category selected</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: C.orange }}>Go Back</Text>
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

  const renderSubcategoryItem = ({ item: sub }) => {
    const isSel = selectedSubs.some((s) => s.id === sub.id);
    return (
      <TouchableOpacity
        onPress={() => toggleSubcategory(sub)}
        style={{
          width: CARD_W,
          backgroundColor: isSel ? C.orange : C.white,
          borderRadius: 16,
          paddingVertical: 10,
          paddingHorizontal: 8,
          borderWidth: isSel ? 0 : 1,
          borderColor: C.border,
          shadowColor: "#000",
          shadowOpacity: isSel ? 0.2 : 0.04,
          shadowRadius: isSel ? 10 : 4,
          shadowOffset: { width: 0, height: isSel ? 4 : 2 },
          elevation: isSel ? 6 : 2,
          opacity: sub.isComingSoon ? 0.5 : 1,
          marginBottom: 8,
          alignItems: "center",
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: isSel
              ? "rgba(255,255,255,0.2)"
              : "#F3F4F6",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 4,
          }}
        >
          <Image
            source={{ uri: sub.image }}
            style={{
              width: 24,
              height: 24,
            }}
            resizeMode="contain"
          />
        </View>

        <Text
          style={{
            color: isSel ? C.white : C.navy,
            fontSize: 11,
            fontWeight: "700",
            marginBottom: 1,
            textAlign: "center",
          }}
          numberOfLines={2}
        >
          rr{sub.name}
        </Text>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 3,
          }}
        >
          <Users
            size={8}
            color={isSel ? "rgba(255,255,255,0.7)" : C.text2}
          />

          <Text
            style={{
              color: isSel ? "rgba(255,255,255,0.7)" : C.text2,
              fontSize: 8,
              fontWeight: "500",
            }}
          >
            {sub.Services?.length || 0} services
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderSkillItem = ({ item: skill }) => {
    const isSel = selectedSkills.some((s) => s.id === skill.id);
    return (
      <TouchableOpacity
        onPress={() => toggleSkill(skill)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingVertical: 14,
          paddingHorizontal: 4,
          borderBottomWidth: 1,
          borderBottomColor: C.border,
          gap: 12,
        }}
      >
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: isSel ? C.orange : C.border,
            backgroundColor: isSel ? C.orange : C.white,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isSel && <Check size={14} color={C.white} strokeWidth={3} />}
        </View>
        <Text
          style={{
            color: isSel ? C.orange : C.navy,
            fontSize: 15,
            fontWeight: isSel ? "700" : "500",
            flex: 1,
          }}
        >
          {skill.name}
        </Text>
      </TouchableOpacity>
    );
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
                STEP 2 OF 7 — SUBCATEGORY
              </Text>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 }}>
              <Text style={{ fontSize: 22 }}>{cat.emoji || "🔧"}</Text>
              <Text style={{ color: C.white, fontSize: 20, fontWeight: "900" }}>
                {cat.name}
              </Text>
            </View>
            <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginTop: 2 }}>
              {isConstruction ? "Select worker type & skills" : "Select your specialization"}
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
                width: "28%",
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
            <ScrollView showsVerticalScrollIndicator={false}>
              {isConstruction ? (
                // Construction: Show worker type selection (single select)
                <View>
                  <Text
                    style={{
                      color: C.navy,
                      fontSize: 15,
                      fontWeight: "700",
                      marginBottom: 12,
                    }}
                  >
                    Select Worker Type
                  </Text>
                  <Text style={{ color: C.text2, fontSize: 12, marginBottom: 12 }}>
                    Choose one worker type (Individual or Supervisor)
                  </Text>
                  <FlatList
                    data={subcategories}
                    renderItem={renderSubcategoryItem}
                    keyExtractor={(item) => item.id.toString()}
                    numColumns={2}
                    columnWrapperStyle={{
                      justifyContent: 'space-between',
                      gap: 6,
                    }}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                      paddingBottom: 6,
                    }}
                  />

                  {/* Supervisor Team Management */}
                  {isSupervisorSelected && (
                    <View style={{ marginTop: 16 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                        <Text style={{ color: C.navy, fontSize: 15, fontWeight: "700" }}>
                          Team Members ({teamMembers.length})
                        </Text>
                        <TouchableOpacity
                          onPress={() => setShowAddModal(true)}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 4,
                            backgroundColor: C.orange,
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 20,
                          }}
                        >
                          <UserPlus size={16} color={C.white} />
                          <Text style={{ color: C.white, fontSize: 12, fontWeight: "600" }}>
                            Add
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {teamMembers.length === 0 ? (
                        <View style={{
                          backgroundColor: "#F9FAFB",
                          padding: 20,
                          borderRadius: 12,
                          alignItems: "center",
                          borderWidth: 1,
                          borderColor: C.border,
                          borderStyle: "dashed",
                        }}>
                          <Users size={32} color={C.text2} />
                          <Text style={{ color: C.text2, fontSize: 13, marginTop: 6 }}>
                            No team members added yet
                          </Text>
                          <Text style={{ color: C.text2, fontSize: 11 }}>
                            Add workers to your team
                          </Text>
                        </View>
                      ) : (
                        teamMembers.map((member) => (
                          <View
                            key={member.id}
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              backgroundColor: C.white,
                              borderRadius: 12,
                              padding: 12,
                              marginBottom: 8,
                              borderWidth: 1,
                              borderColor: C.border,
                            }}
                          >
                            <View style={{ flex: 1 }}>
                              <Text style={{ color: C.navy, fontSize: 14, fontWeight: "600" }}>
                                {member.name}
                              </Text>
                              <Text style={{ color: C.text2, fontSize: 12 }}>
                                {member.phone}
                              </Text>
                              <View style={{
                                backgroundColor: C.orange + "20",
                                paddingHorizontal: 8,
                                paddingVertical: 2,
                                borderRadius: 10,
                                alignSelf: "flex-start",
                                marginTop: 2,
                              }}>
                                <Text style={{ color: C.orange, fontSize: 10, fontWeight: "600" }}>
                                  {member.skill}
                                </Text>
                              </View>
                            </View>
                            <TouchableOpacity
                              onPress={() => removeTeamMember(member.id)}
                              style={{
                                padding: 8,
                              }}
                            >
                              <Trash2 size={18} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        ))
                      )}
                    </View>
                  )}

                  {/* Skills Section - For Individual Worker */}
                  {!isSupervisorSelected && selectedSubs.length > 0 && skills.length > 0 && (
                    <View style={{ marginTop: 16 }}>
                      <Text
                        style={{
                          color: C.navy,
                          fontSize: 15,
                          fontWeight: "700",
                          marginBottom: 8,
                        }}
                      >
                        Select Your Skills
                      </Text>
                      <Text style={{ color: C.text2, fontSize: 12, marginBottom: 12 }}>
                        You can select multiple skills
                      </Text>
                      <FlatList
                        data={skills}
                        renderItem={renderSkillItem}
                        keyExtractor={(item) => item.id.toString()}
                        scrollEnabled={false}
                      />
                    </View>
                  )}
                </View>
              ) : (
                // Non-construction: Show chip-style multi-select
                <View>
                  <Text
                    style={{
                      color: C.navy,
                      fontSize: 15,
                      fontWeight: "700",
                      marginBottom: 12,
                    }}
                  >
                    Select Specialization
                  </Text>
                  <Text style={{ color: C.text2, fontSize: 12, marginBottom: 12 }}>
                    You can select multiple specializations
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                    {subcategories.map((sub) => {
                      const isSel = selectedSubs.some((s) => s.id === sub.id);
                      return (
                        <TouchableOpacity
                          onPress={() => toggleSubcategory(sub)}
                          key={sub.id}
                          style={{
                            width: CARD_W,
                            backgroundColor: isSel ? C.orange : C.white,
                            borderRadius: 16,
                            paddingVertical: 10,
                            paddingHorizontal: 8,
                            borderWidth: isSel ? 0 : 1,
                            borderColor: C.border,
                            shadowColor: "#000",
                            shadowOpacity: isSel ? 0.2 : 0.04,
                            shadowRadius: isSel ? 10 : 4,
                            shadowOffset: { width: 0, height: isSel ? 4 : 2 },
                            elevation: isSel ? 6 : 2,
                            opacity: sub.isComingSoon ? 0.5 : 1,
                            marginBottom: 8,
                            alignItems: "center",
                          }}
                        >
                          <View
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: 20,
                              backgroundColor: isSel
                                ? "rgba(255,255,255,0.2)"
                                : "#F3F4F6",
                              alignItems: "center",
                              justifyContent: "center",
                              marginBottom: 4,
                            }}
                          >
                            <Image
                              source={{ uri: sub.image }}
                              style={{
                                width: 24,
                                height: 24,
                              }}
                              resizeMode="contain"
                            />
                          </View>
                          <View>
                            <Text
                              style={{
                                color: isSel ? C.white : C.navy,
                                fontSize: 11,
                                fontWeight: "700",
                                marginBottom: 1,
                                textAlign: "center",
                              }}
                              numberOfLines={2}
                            >
                              {sub.name}
                            </Text>
                          </View>

                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 3,
                            }}
                          >
                            <Users
                              size={8}
                              color={isSel ? "rgba(255,255,255,0.7)" : C.text2}
                            />

                            <Text
                              style={{
                                color: isSel ? "rgba(255,255,255,0.7)" : C.text2,
                                fontSize: 8,
                                fontWeight: "500",
                              }}
                            >
                              {sub.Services?.length || 0} services
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}
            </ScrollView>
          </View>

          {/* Continue Button */}
          <TouchableOpacity
            onPress={handleContinue}
            disabled={!canContinue()}
            style={{
              backgroundColor: canContinue() ? C.orange : "#D1D5DB",
              height: 48,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: canContinue() ? 0.3 : 0,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: canContinue() ? 6 : 0,
              marginBottom: insets.bottom + 6,
              opacity: canContinue() ? 1 : 0.6,
            }}
          >
            <Text style={{ color: C.white, fontSize: 15, fontWeight: "700" }}>
              Continue
            </Text>
            <ChevronRight size={18} color={C.white} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </ImageBackground>

      {/* Add Team Member Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <View style={{
            backgroundColor: C.white,
            borderRadius: 24,
            padding: 24,
            width: width - 40,
            maxHeight: height * 0.8,
          }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 20,
            }}>
              <Text style={{ color: C.navy, fontSize: 20, fontWeight: '800' }}>
                Add Team Member
              </Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <X size={24} color={C.text2} />
              </TouchableOpacity>
            </View>

            <Text style={{ color: C.text2, fontSize: 13, marginBottom: 16 }}>
              Enter details of the worker you want to add to your team
            </Text>

            <View style={{ marginBottom: 14 }}>
              <Text style={{ color: C.navy, fontSize: 13, fontWeight: '600', marginBottom: 4 }}>
                Full Name *
              </Text>
              <TextInput
                placeholder="Enter worker name"
                value={newMember.name}
                onChangeText={(text) => setNewMember({ ...newMember, name: text })}
                style={{
                  borderWidth: 1,
                  borderColor: C.border,
                  borderRadius: 10,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  fontSize: 15,
                  color: C.navy,
                }}
              />
            </View>

            <View style={{ marginBottom: 14 }}>
              <Text style={{ color: C.navy, fontSize: 13, fontWeight: '600', marginBottom: 4 }}>
                Phone Number *
              </Text>
              <TextInput
                placeholder="Enter 10-digit phone number"
                keyboardType="phone-pad"
                maxLength={10}
                value={newMember.phone}
                onChangeText={(text) => setNewMember({ ...newMember, phone: text })}
                style={{
                  borderWidth: 1,
                  borderColor: C.border,
                  borderRadius: 10,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  fontSize: 15,
                  color: C.navy,
                }}
              />
            </View>

            <View style={{ marginBottom: 20 }}>
              <Text style={{ color: C.navy, fontSize: 13, fontWeight: '600', marginBottom: 4 }}>
                Skill *
              </Text>
              <TextInput
                placeholder="Enter worker skill (e.g., Mason, Helper)"
                value={newMember.skill}
                onChangeText={(text) => setNewMember({ ...newMember, skill: text })}
                style={{
                  borderWidth: 1,
                  borderColor: C.border,
                  borderRadius: 10,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  fontSize: 15,
                  color: C.navy,
                }}
              />
            </View>

            <TouchableOpacity
              onPress={addTeamMember}
              style={{
                backgroundColor: C.orange,
                borderRadius: 12,
                paddingVertical: 14,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: C.white, fontSize: 16, fontWeight: '700' }}>
                Add Member
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
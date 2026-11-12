import { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Dimensions, ImageBackground, StatusBar, FlatList, Image, ActivityIndicator, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, ChevronRight, Info, Users } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import categoryService from "@/services/categoryService";

const { width, height } = Dimensions.get("window");
const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  card: "#FFFFFF",
  text2: "#6B7280",
  border: "#E5E7EB",
};
const CARD_W = (width - 54) / 2;

export default function CategorySelectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { updateRegistration, registrationData, setLoading, setError } = useAppStore();
  const [categories, setCategories] = useState([]);
  const [selected, setSelected] = useState(
    registrationData.category?.id || null,
  );
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const data = await categoryService.getAllCategories();
      setCategories(data);
    } catch (error) {
      console.error("Error fetching categories:", error);
      Alert.alert("Error", "Failed to load categories. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = () => {
    if (!selected) return;
    const cat = categories.find((c) => c.id === selected);
    if (!cat) return;

    // Map backend category to frontend format
    const mappedCategory = {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      emoji: cat.icon || "🔧",
      icon: cat.icon,
      description: cat.description,
      image: cat.image,
      subcategories: cat.Services?.map(s => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        description: s.description,
        basePrice: s.basePrice,
        duration: s.duration,
        metadata: s.metadata,
        image: s.image,
      })) || [],
      documents: [
        { id: "aadhaar", name: "Aadhaar Card", required: true },
        { id: "photo", name: "Passport Photo", required: true },
        ...(cat.metadata?.documents || []),
      ],
    };

    updateRegistration({ category: mappedCategory });

    router.push("/register/subcategory",
    );
  };

  // Render category item
  const renderCategoryItem = ({ item: cat }) => {
    const isSel = selected === cat.id;
    return (
      <TouchableOpacity
        onPress={() => !cat.isComingSoon && setSelected(cat.id)}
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
          opacity: cat.isComingSoon ? 0.5 : 1,
          marginBottom: 8,
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: isSel ? 'rgba(255,255,255,0.2)' : "#F3F4F6",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 4,
          }}
        >
          <Image
            source={{ uri: cat.image }}
            style={{ width: 24, height: 24 }}
            resizeMode="contain"
          />
        </View>
        <Text
          style={{
            color: isSel ? C.white : C.navy,
            fontSize: 11,
            fontWeight: "700",
            marginBottom: 1,
            textAlign: 'center',
          }}
        >
          {cat.name}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 3,
          }}
        >
          <Users size={8} color={isSel ? "rgba(255,255,255,0.7)" : C.text2} />
          <Text
            style={{
              color: isSel ? "rgba(255,255,255,0.7)" : C.text2,
              fontSize: 8,
              fontWeight: "500",
            }}
          >
            {cat.Services?.length || 0} services
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.navy, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.white, marginTop: 16 }}>Loading categories...</Text>
      </View>
    );
  }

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
            paddingHorizontal: 12,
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
              marginBottom: 10,
              marginLeft: 2,
            }}
          >
            <ArrowLeft size={20} color={C.white} strokeWidth={2} />
          </TouchableOpacity>

          {/* Header Text */}
          <View style={{ marginBottom: 8, paddingHorizontal: 2 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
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
                STEP 1 OF 7 — CATEGORY
              </Text>
            </View>
            <Text style={{ color: C.white, fontSize: 20, fontWeight: "900" }}>
              What's your
            </Text>
            <Text style={{ color: C.orange, fontSize: 20, fontWeight: "900" }}>
              skill category?
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginTop: 2 }}>
              Select your primary area of expertise
            </Text>
          </View>

          {/* Progress Bar */}
          <View
            style={{
              height: 2,
              backgroundColor: "rgba(255,255,255,0.1)",
              borderRadius: 2,
              marginBottom: 8,
              marginHorizontal: 2,
            }}
          >
            <View
              style={{
                height: 2,
                width: "14%",
                backgroundColor: C.orange,
                borderRadius: 2,
              }}
            />
          </View>

          {/* Categories Card */}
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(255,255,255,0.95)',
              borderRadius: 20,
              padding: 8,
              shadowColor: "#000",
              shadowOpacity: 0.15,
              shadowRadius: 30,
              shadowOffset: { width: 0, height: 10 },
              elevation: 20,
              marginBottom: 8,
            }}
          >
            <FlatList
              data={categories}
              renderItem={renderCategoryItem}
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
              ListFooterComponent={
                <View
                  style={{
                    backgroundColor: "#EFF6FF",
                    padding: 6,
                    borderRadius: 10,
                    marginTop: 4,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    width: '100%',
                  }}
                >
                  <Info size={12} color="#3B82F6" />
                  <Text
                    style={{
                      color: "#1E40AF",
                      fontSize: 10,
                      flex: 1,
                      lineHeight: 14,
                    }}
                  >
                    More categories coming soon!
                  </Text>
                </View>
              }
            />
          </View>

          {/* Continue Button */}
          <TouchableOpacity
            onPress={handleNext}
            disabled={!selected}
            style={{
              backgroundColor: selected ? C.orange : "#D1D5DB",
              height: 46,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: selected ? 0.3 : 0,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: selected ? 6 : 0,
              marginBottom: insets.bottom + 6,
              opacity: selected ? 1 : 0.6,
            }}
          >
            <View>
              <Text style={{ color: C.white, fontSize: 14, fontWeight: "700" }}>
                Continue
              </Text>
              <ChevronRight size={18} color={C.white} strokeWidth={2.5} />
            </View>
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </View>
  );
}
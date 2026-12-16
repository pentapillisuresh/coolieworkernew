import { useState, useEffect } from "react";
import {
  View, Text, TouchableOpacity, StatusBar, FlatList, Image,
  ActivityIndicator, Alert, StyleSheet, useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, ChevronRight, Check, Briefcase } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import categoryService from "@/services/categoryService";

const navy = "#102137";
const orange = "#FF793F";
const circleBackground = "#FFF0E6";

function SkillImage({ cat }) {
  const [failed, setFailed] = useState(false);
  const uri = typeof cat.image === "string" ? cat.image.trim() : cat.image?.uri;

  if (uri && !failed) {
    return (
      <Image
        source={{ uri }}
        resizeMode="cover"
        style={{ width: "100%", height: "100%" }}
        onError={() => setFailed(true)}
      />
    );
  }

  if (typeof cat.icon === "string" && /[\u2600-\u27BF\u{1F000}-\u{1FAFF}]/u.test(cat.icon)) {
    return <Text style={{ fontSize: 28 }}>{cat.icon}</Text>;
  }
  return <Briefcase size={26} color={navy} />;
}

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

  const { width } = useWindowDimensions();
  const available = Math.min(width - insets.left - insets.right, 600);
  const size = Math.min(76, Math.floor((available - 32) / 3) - 14);

  const renderCategoryItem = ({ item: cat }) => {
    const isSel = selected === cat.id;
    const count = cat.Services?.length || 0;

    return (
      <TouchableOpacity
        onPress={() => !cat.isComingSoon && setSelected(cat.id)}
        disabled={!!cat.isComingSoon}
        accessibilityRole="radio"
        accessibilityState={{ checked: isSel, disabled: !!cat.isComingSoon }}
        activeOpacity={0.75}
        style={s.item}
      >
        <View style={{ width: size, height: size }}>
          <View style={[s.circle, { borderRadius: size / 2 }]}>
            <SkillImage key={cat.image?.uri || cat.image || cat.id} cat={cat} />
          </View>
          {isSel && <View pointerEvents="none" style={[s.selected, { borderRadius: size / 2 }]} />}
          {isSel && (
            <View style={s.check}>
              <Check size={14} color={navy} strokeWidth={3} />
            </View>
          )}
        </View>
        <Text style={[s.name, isSel && s.activeName]}>{cat.name}</Text>
        <Text style={s.count}>
          {cat.isComingSoon ? "Coming soon" : count + (count === 1 ? " service" : " services")}
        </Text>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={s.loading}>
        <ActivityIndicator size="large" color={orange} />
        <Text style={s.note}>Loading categories...</Text>
      </View>
    );
  }

  return (
    <View style={{
      flex: 1, backgroundColor: "#FFFFFF", paddingTop: insets.top,
      paddingLeft: insets.left, paddingRight: insets.right,
    }}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={[s.page, { width: available }]}>
        <View style={s.bar}>
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityLabel="Go back"
            accessibilityRole="button"
            style={s.back}
          >
            <ArrowLeft size={21} color={navy} />
          </TouchableOpacity>
          <Text style={s.label}>Worker registration</Text>
          <Text style={s.step}>1 of 7</Text>
        </View>

        <View style={s.track}>
          {Array.from({ length: 7 }, (_, i) => (
            <View key={i} style={[s.segment, i === 0 && { backgroundColor: orange }]} />
          ))}
        </View>

        <FlatList
          style={{ flex: 1 }}
          data={categories}
          extraData={selected}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderCategoryItem}
          numColumns={3}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListHeaderComponent={
            <View style={s.header}>
              <Text style={s.title}>Choose your skill category</Text>
              <Text style={s.note}>Select the work you do most often.</Text>
            </View>
          }
          ListEmptyComponent={<Text style={s.note}>No categories available.</Text>}
          ListFooterComponent={categories.length ? (
            <Text style={s.note}>More categories coming soon!</Text>
          ) : null}
        />

        <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <TouchableOpacity
            onPress={handleNext}
            disabled={!selected}
            accessibilityRole="button"
            activeOpacity={0.85}
            style={[s.button, !selected && { backgroundColor: "#E7EBF1" }]}
          >
            <Text style={s.buttonText}>Continue</Text>
            <ChevronRight size={20} color={navy} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, alignSelf: "center", paddingHorizontal: 16 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, backgroundColor: "white" },
  bar: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  back: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: "#F3F5F8",
    alignItems: "center", justifyContent: "center",
  },
  label: { flex: 1, fontSize: 15, fontWeight: "700", color: navy },
  step: {
    color: "#9D390C", backgroundColor: "#FFF0E6", borderRadius: 16,
    paddingHorizontal: 12, paddingVertical: 6, fontWeight: "700", fontSize: 13,
  },
  track: { flexDirection: "row", gap: 5, marginBottom: 6 },
  segment: { flex: 1, height: 4, backgroundColor: "#E9EDF3", borderRadius: 3 },
  header: { paddingTop: 18, paddingBottom: 26, gap: 7 },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.6, color: navy, textAlign: "center" },
  note: { fontSize: 14, lineHeight: 20, color: "#637085", textAlign: "center" },
  item: { width: "33.3333%", alignItems: "center", paddingHorizontal: 3, marginBottom: 22 },
  circle: {
    width: "100%",
    height: "100%",
    backgroundColor: circleBackground,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  selected: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2.5,
    borderColor: orange,
  },
  check: {
    position: "absolute", right: -2, bottom: -2, width: 24, height: 24,
    borderRadius: 12, borderWidth: 2, borderColor: "white", backgroundColor: orange,
    alignItems: "center", justifyContent: "center",
  },
  name: { marginTop: 8, fontSize: 14, fontWeight: "700", textAlign: "center", color: navy },
  activeName: { color: "#A73B0A" },
  count: { marginTop: 3, fontSize: 12, color: "#637085", textAlign: "center" },
  footer: { borderTopWidth: 1, borderTopColor: "#EDF0F4", paddingTop: 12 },
  button: {
    backgroundColor: orange, borderRadius: 28, minHeight: 54, paddingVertical: 12,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
  },
  buttonText: { color: navy, fontSize: 16, fontWeight: "800" },
});

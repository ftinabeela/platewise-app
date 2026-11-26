import MaskedView from "@react-native-masked-view/masked-view";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet, Text, View, TextInput, FlatList, TouchableOpacity } from "react-native";
import {Ionicons} from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { router } from "expo-router";



// Replace this with your real data later (from AsyncStorage, an API, or a database)
const FOOD_HISTORY = [
  { id: "1", name: "Nasi Kerabu" },
  { id: "2", name: "Nasi Lemak" },
  { id: "3", name: "Roti Canai" },
  { id: "4", name: "Mee Goreng" },
  { id: "5", name: "Satay Ayam" },
];


const Home = () => {
  const [query, setQuery] = React.useState("");
   const { user, profile, loading } = useAuth();

  const filteredResults =
    query.trim() === ""
      ? []
      : FOOD_HISTORY.filter((item) =>
          item.name.toLowerCase().includes(query.toLowerCase())
        );

  return (
    <View style={styles.container}>
      <Text style={styles.greetings}>Hi, {profile?.username ?? "there"}!</Text>

      {/* TEMPORARY — remove once landing/signup flow is fully wired up */}
      <TouchableOpacity onPress={() => router.push("/signup")}>
        <Text style={{ color: "blue", marginBottom: 10 }}>
          Go to Signup (test)
        </Text>
      </TouchableOpacity>
      

      <MaskedView
        maskElement={<Text style={styles.upper}>Let's Check Your</Text>}
      >
        <LinearGradient
          colors={["#305639", "#a1e1a4"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Text style={[styles.upper, { opacity: 0 }]}>Let's Check Your</Text>
        </LinearGradient>
      </MaskedView>

      <MaskedView
        maskElement={<Text style={styles.heading}>Meal Together</Text>}
      >
        <LinearGradient
          colors={["#a0a299", "#cce390"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Text style={[styles.heading, { opacity: 0 }]}>Meal Together</Text>
        </LinearGradient>
      </MaskedView>

      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={20} color="#918f8f" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search Here"
          placeholderTextColor="#696767"
          value={query}
          onChangeText={setQuery}
        />
      </View>

      {query.trim() !== "" && (
        <FlatList
          data={filteredResults}
          keyExtractor={(item) => item.id}
          style={styles.resultsList}
          ListEmptyComponent={
            <Text style={styles.noResultsText}>No matches found</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.resultItem}>
              <Text style={styles.resultText}>{item.name}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
};

export default Home;

const styles = StyleSheet.create({
  container: {
    paddingLeft: 20,
  },

  greetings: {
    paddingTop: 20,
    paddingBottom: 10,
    fontSize: 16,
    color: "#9a9a9a",
    fontWeight: "600",
  },
  upper: {
    fontSize: 33,
  },
  heading: {
    fontSize: 32,
    marginTop: 2,
  },

  
  searchContainer: {
    marginTop: 20,
    backgroundColor: "#8bbc9571",
    borderRadius: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    height: 55,
    marginRight: 20,
  },
  searchInput: {
    fontSize: 12,
    color: "#918f8f",
    marginLeft: 10,
    flex: 1,
  },
//need to be fixed, the search result is not showing up properly, need to add a scrollview or something
  resultsList: {
    marginTop: 10,
    marginRight: 20,
    maxHeight: 200,
  },
  resultItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  resultText: {
    fontSize: 14,
    color: "#333",
  },
  noResultsText: {
    padding: 14,
    color: "#999",
    fontStyle: "italic",
  },
});

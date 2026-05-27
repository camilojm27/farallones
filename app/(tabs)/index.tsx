import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity } from "react-native";
import React, { useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import { COLORS } from "../../constants/Colors";
import { spacing } from "../../constants/spacing";
import { typography } from "../../constants/typography";
import { Button, Badge } from "../../components/ui";
import { Ionicons } from "@expo/vector-icons";

const Home = () => {
  const { user } = useContext(AuthContext);

  // Mock data to demonstrate the new UI style
  const mockEvents = [
    { id: 1, title: "Amanecer en Monserrate", date: "Oct 14 • 4:30 AM", community: "Cumbres Bogotá", image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1000&auto=format&fit=crop" },
    { id: 2, title: "Ruta del Cóndor", date: "Oct 16 • 7:00 AM", community: "Aventureros Andinos", image: "https://images.unsplash.com/photo-1551632811-561732d1e306?q=80&w=1000&auto=format&fit=crop" },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hola, {user?.first_name || 'Aventurero'}</Text>
          <Text style={styles.subtitle}>¿Listo para tu próxima cumbre?</Text>
        </View>
        <TouchableOpacity style={styles.notificationBtn}>
          <Ionicons name="notifications-outline" size={24} color={COLORS.white} />
          <View style={styles.badge} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Próximas aventuras</Text>
        
        {mockEvents.map(event => (
          <TouchableOpacity key={event.id} style={styles.card}>
            <Image source={{ uri: event.image }} style={styles.cardImage} />
            <View style={styles.cardOverlay}>
              <Badge label={event.community} variant="purple" />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{event.title}</Text>
              <View style={styles.cardRow}>
                <Ionicons name="calendar-outline" size={16} color={COLORS.gray} />
                <Text style={styles.cardDate}>{event.date}</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm }}>
                <Button title="Ver detalles" onPress={() => {}} variant="primary" style={{ flex: 1 }} />
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: spacing["3xl"] + 12,
    paddingBottom: spacing["2xl"] - 2,
    paddingHorizontal: spacing.xl,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomLeftRadius: spacing.xl,
    borderBottomRightRadius: spacing.xl,
  },
  greeting: {
    color: COLORS.white,
    fontSize: typography.sizes["2xl"],
    fontWeight: typography.weights.bold,
  },
  subtitle: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: typography.sizes.sm,
    marginTop: spacing.xs,
  },
  notificationBtn: {
    width: 44,
    height: 44,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  badge: {
    position: "absolute",
    top: 10,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.secondary,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: 100,
  },
  sectionTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: COLORS.text,
    marginBottom: spacing.lg,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    marginBottom: spacing.xl,
    shadowColor: COLORS.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    overflow: "hidden",
  },
  cardImage: {
    width: "100%",
    height: 180,
  },
  cardOverlay: {
    position: "absolute",
    top: spacing.lg,
    left: spacing.lg,
  },
  cardContent: {
    padding: spacing.lg,
  },
  cardTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: COLORS.text,
    marginBottom: spacing.sm,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  cardDate: {
    color: COLORS.gray,
    fontSize: typography.sizes.sm,
    marginLeft: spacing.xs,
  },
});

export default Home;
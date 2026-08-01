import React from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/src/theme";

interface Props {
  onDelete: () => void;
  children: React.ReactNode;
  compact?: boolean;   // narrower action for tight weekly cards
  testID?: string;
}

/**
 * Swipe LEFT to reveal a red DELETE action; tap the action to confirm.
 * `activeOffsetX` prevents accidental capture of small horizontal gestures
 * (e.g. the outer weekly pager) — the user must intentionally swipe.
 */
export default function SwipeableSession({ onDelete, children, compact, testID }: Props) {
  const renderRightActions = (_progress: any, _dragX: any) => (
    <Pressable
      testID={testID ? `${testID}-delete` : undefined}
      onPress={onDelete}
      style={[styles.action, compact && styles.actionCompact]}
    >
      <MaterialCommunityIcons name="trash-can-outline" size={compact ? 16 : 20} color="#fff" />
      {!compact && <Text style={styles.actionLabel}>Delete</Text>}
    </Pressable>
  );

  return (
    <Swipeable
      renderRightActions={renderRightActions}
      overshootRight={false}
      friction={2}
      rightThreshold={compact ? 24 : 36}
      activeOffsetX={[-12, 999]}     // require ~12px left drag before we take over
    >
      {children}
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  action: {
    backgroundColor: colors.accent,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    flexDirection: "row",
    gap: 6,
  },
  actionCompact: {
    paddingHorizontal: 10,
  },
  actionLabel: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 12,
    letterSpacing: 1,
    fontFamily: Platform.select({ ios: "System", android: "sans-serif" }),
  },
});

import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import Svg, { Path } from "react-native-svg";

const toDisplay = (date) =>
  date.toLocaleDateString("en-EG", { day: "2-digit", month: "short", year: "numeric" });

// A calendar date picker field. Shows native calendar on both platforms.
// value: Date | string (YYYY-MM-DD) | null
// onChange: (dateString: "YYYY-MM-DD") => void
export default function DateField({ label, value, onChange, placeholder }) {
  const [open, setOpen] = useState(false);
  const [tempDate, setTempDate] = useState(() => {
    if (value) {
      const d = new Date(value);
      if (!Number.isNaN(d.getTime())) return d;
    }
    return new Date();
  });

  const current = (() => {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  })();

  const commit = (date) => {
    const iso = date.toISOString().split("T")[0];
    onChange(iso);
    setOpen(false);
  };

  const display = current ? toDisplay(current) : placeholder || "Select date";

  return (
    <>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity style={styles.field} onPress={() => setOpen(true)} activeOpacity={0.7}>
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
          <Path
            d="M4 6h16v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6zM8 3v4M16 3v4M4 10h16"
            stroke={current ? "#c4b5fd" : "#777777"}
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
        <Text style={[styles.fieldText, !current && styles.fieldPlaceholder]}>{display}</Text>
      </TouchableOpacity>

      {Platform.OS === "ios" ? (
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
            <Pressable style={styles.sheet}>
              <View style={styles.handle} />
              <Text style={styles.sheetTitle}>{label || "Select date"}</Text>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="inline"
                onChange={(event, date) => {
                  if (date) setTempDate(date);
                }}
                themeVariant="dark"
                accentColor="#7d5cff"
              />
              <View style={styles.iosActions}>
                <TouchableOpacity style={styles.iosCancel} onPress={() => setOpen(false)}>
                  <Text style={styles.iosCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.iosDone} onPress={() => commit(tempDate)}>
                  <Text style={styles.iosDoneText}>Done</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      ) : (
        open && (
          <DateTimePicker
            value={tempDate}
            mode="date"
            display="calendar"
            onChange={(event, date) => {
              setOpen(false);
              if (date) commit(date);
            }}
          />
        )
      )}
    </>
  );
}

const styles = StyleSheet.create({
  label: {
    color: "#777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
    marginTop: 12,
    marginBottom: 6,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  fieldText: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: "Sora_400Regular",
    flex: 1,
  },
  fieldPlaceholder: { color: "#666" },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#141414",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    paddingBottom: 26,
    paddingHorizontal: 4,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 10,
  },
  sheetTitle: {
    color: "#a78bfa",
    fontSize: 9,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.6,
    textAlign: "center",
    marginBottom: 4,
  },
  iosActions: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    marginTop: 4,
  },
  iosCancel: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  iosCancelText: {
    color: "#cccccc",
    fontSize: 12,
    fontFamily: "Sora_500Medium",
  },
  iosDone: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    backgroundColor: "#ffffff",
  },
  iosDoneText: {
    color: "#050505",
    fontSize: 12,
    fontFamily: "Sora_600SemiBold",
  },
});

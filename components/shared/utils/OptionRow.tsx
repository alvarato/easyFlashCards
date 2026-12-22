import { theme } from "@/styles/Theme";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface OptionRowProps<T extends string> {
  label: string;
  helperText?: string;
  options: T[];
  value: T;
  onChange: (value: T) => void;
  getLabel: (value: T) => string;
}

/**
 * Row of selectable chips where one option is active at a time.
 */
export function OptionRow<T extends string>({
  label,
  helperText,
  options,
  value,
  onChange,
  getLabel,
}: OptionRowProps<T>) {
  return (
    <View style={styles.container}>
      <Text style={[styles.label, helperText && styles.labelWithHelper]}>
        {label}
      </Text>
      {helperText ? <Text style={styles.helperText}>{helperText}</Text> : null}
      <View style={styles.chipsRow}>
        {options.map((option) => {
          const selected = option === value;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(option)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text
                style={[styles.chipText, selected && styles.chipTextSelected]}
              >
                {getLabel(option)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  label: {
    color: theme.colors.textSecondary,
    marginBottom: 6,
  },
  labelWithHelper: {
    marginBottom: 2,
  },
  helperText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    opacity: 0.75,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    backgroundColor: "transparent",
  },
  chipSelected: {
    backgroundColor: theme.colors.primary,
  },
  chipText: {
    color: theme.colors.textSecondary,
    fontWeight: "400",
  },
  chipTextSelected: {
    color: theme.colors.background,
    fontWeight: "700",
  },
});

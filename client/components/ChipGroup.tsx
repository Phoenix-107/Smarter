import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/utils/theme';

export interface ChipOption<T extends string = string> {
  id: T;
  label: string;
}

interface SingleProps<T extends string> {
  options: ChipOption<T>[];
  value: T;
  onChange: (v: T) => void;
  multi?: false;
}
interface MultiProps<T extends string> {
  options: ChipOption<T>[];
  value: T[];
  onChange: (v: T[]) => void;
  multi: true;
}

export function ChipGroup<T extends string>(props: SingleProps<T> | MultiProps<T>) {
  const isSelected = (id: T) => (props.multi ? props.value.includes(id) : props.value === id);
  const toggle = (id: T) => {
    if (props.multi) {
      props.onChange(props.value.includes(id) ? props.value.filter((x) => x !== id) : [...props.value, id]);
    } else {
      props.onChange(id);
    }
  };
  return (
    <View style={styles.row}>
      {props.options.map((o) => {
        const selected = isSelected(o.id);
        return (
          <Pressable
            key={o.id}
            accessibilityRole={props.multi ? 'checkbox' : 'radio'}
            accessibilityState={{ selected, checked: selected }}
            onPress={() => toggle(o.id)}
            style={[styles.chip, selected && styles.chipOn]}
          >
            <Text style={[styles.text, selected && styles.textOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md, paddingVertical: 9, borderRadius: radius.pill,
    borderWidth: 1, borderColor: colors.border, backgroundColor: '#FFFFFF',
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  text: { fontSize: 14, color: colors.text, fontWeight: '500' },
  textOn: { color: colors.primaryText },
});

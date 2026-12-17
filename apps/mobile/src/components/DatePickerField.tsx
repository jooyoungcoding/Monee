import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import {
  clampDateParts,
  type DateParts,
  formatDisplayDate,
  formatIsoDate,
  getAvailableDays,
  getAvailableMonths,
  getAvailableYears,
  parseIsoDate,
  toDateParts,
} from './date-picker-utils';

const ITEM_HEIGHT = 40;
const LIST_HEIGHT = ITEM_HEIGHT * 5;

const pickerColors = {
  backdrop: 'rgba(14, 62, 62, 0.35)',
  sheetBg: '#FFFFFF',
  cancelBg: colors.surfaceTint,
} as const;

type DatePickerFieldProps = {
  label: string;
  value: string; // ISO YYYY-MM-DD or ''
  onChange: (isoDate: string) => void;
  placeholder?: string;
  maxDate?: Date;
  minYear?: number;
  modalTitle?: string;
};

type PickerColumnProps = {
  label: string;
  items: number[];
  selectedValue: number;
  formatItem: (value: number) => string;
  onSelect: (value: number) => void;
  visible: boolean;
};

function PickerColumn({
  label,
  items,
  selectedValue,
  formatItem,
  onSelect,
  visible,
}: PickerColumnProps) {
  const listRef = useRef<FlatList<number>>(null);

  useEffect(() => {
    if (!visible) return;
    const index = items.indexOf(selectedValue);
    if (index < 0) return;
    const offset = Math.max(0, index * ITEM_HEIGHT - ITEM_HEIGHT * 2);
    const timer = setTimeout(() => {
      listRef.current?.scrollToOffset({ offset, animated: false });
    }, 0);
    return () => clearTimeout(timer);
    // Only snap scroll position when the picker modal opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <View style={styles.column}>
      <Text style={styles.columnLabel}>{label}</Text>
      <FlatList
        ref={listRef}
        data={items}
        keyExtractor={(item) => String(item)}
        showsVerticalScrollIndicator={false}
        style={styles.columnList}
        getItemLayout={(_, index) => ({
          length: ITEM_HEIGHT,
          offset: ITEM_HEIGHT * index,
          index,
        })}
        initialNumToRender={12}
        renderItem={({ item }) => {
          const isSelected = item === selectedValue;
          return (
            <Pressable
              onPress={() => onSelect(item)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={[
                styles.optionRow,
                isSelected && styles.optionRowSelected,
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  isSelected && styles.optionTextSelected,
                ]}
              >
                {formatItem(item)}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

export function DatePickerField({
  label,
  value,
  onChange,
  placeholder = 'DD / MM / YYYY',
  maxDate,
  minYear = 1900,
  modalTitle,
}: DatePickerFieldProps) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  const maxParts = useMemo(
    () => toDateParts(maxDate ?? new Date()),
    [maxDate],
  );

  const parsedValue = useMemo(() => {
    const parsed = parseIsoDate(value);
    return parsed ? clampDateParts(parsed, maxParts, minYear) : null;
  }, [value, maxParts, minYear]);

  const [draft, setDraft] = useState<DateParts>(() => parsedValue ?? maxParts);

  const years = useMemo(
    () => getAvailableYears(maxParts, minYear),
    [maxParts, minYear],
  );
  const months = useMemo(
    () => getAvailableMonths(draft.year, maxParts),
    [draft.year, maxParts],
  );
  const days = useMemo(
    () => getAvailableDays(draft.year, draft.month, maxParts),
    [draft.year, draft.month, maxParts],
  );

  const handleOpen = () => {
    Keyboard.dismiss();
    setDraft(parsedValue ?? maxParts);
    setOpen(true);
  };

  const updateDraft = (patch: Partial<DateParts>) => {
    setDraft((prev) =>
      clampDateParts({ ...prev, ...patch }, maxParts, minYear),
    );
  };

  const handleConfirm = () => {
    const clamped = clampDateParts(draft, maxParts, minYear);
    onChange(formatIsoDate(clamped));
    setOpen(false);
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={handleOpen}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Opens date picker"
        style={({ pressed }) => [
          styles.inputPill,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={parsedValue ? styles.valueText : styles.placeholderText}
          numberOfLines={1}
        >
          {parsedValue ? formatDisplayDate(parsedValue) : placeholder}
        </Text>
        <View style={styles.chevron} accessible={false} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.backdrop}
            onPress={() => setOpen(false)}
            accessibilityLabel="Close date picker"
          />

          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom + 16, 20) },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{modalTitle ?? label}</Text>
              <Text style={styles.sheetPreview}>
                {formatDisplayDate(draft)}
              </Text>
            </View>

            <View style={styles.columnsRow}>
              <PickerColumn
                label="Day"
                items={days}
                selectedValue={draft.day}
                formatItem={(d) => String(d).padStart(2, '0')}
                onSelect={(day) => updateDraft({ day })}
                visible={open}
              />
              <PickerColumn
                label="Month"
                items={months}
                selectedValue={draft.month}
                formatItem={(m) => String(m).padStart(2, '0')}
                onSelect={(month) => updateDraft({ month })}
                visible={open}
              />
              <PickerColumn
                label="Year"
                items={years}
                selectedValue={draft.year}
                formatItem={(y) => String(y)}
                onSelect={(year) => updateDraft({ year })}
                visible={open}
              />
            </View>

            <View style={styles.sheetFooter}>
              <Pressable
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>

              <Pressable
                onPress={handleConfirm}
                accessibilityRole="button"
                accessibilityLabel="Confirm date"
                style={({ pressed }) => [
                  styles.confirmButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.confirmText}>Confirm</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    width: '100%',
    gap: 8,
  },
  label: {
    color: colors.brandDark,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    marginLeft: 14,
  },
  inputPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceTint,
    borderRadius: 22,
    height: 44,
    paddingHorizontal: 20,
  },
  valueText: {
    flex: 1,
    color: colors.brandDark,
    fontSize: 15,
  },
  placeholderText: {
    flex: 1,
    color: colors.placeholder,
    fontSize: 15,
  },
  chevron: {
    width: 8,
    height: 8,
    borderRightWidth: 1.75,
    borderBottomWidth: 1.75,
    borderColor: colors.textMuted,
    transform: [{ rotate: '45deg' }, { translateY: -2 }],
    marginLeft: 8,
  },
  pressed: {
    opacity: 0.7,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: pickerColors.backdrop,
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    backgroundColor: pickerColors.sheetBg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
  },
  sheetTitle: {
    color: colors.brandDark,
    fontSize: 16,
    fontWeight: '600',
  },
  sheetPreview: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  columnsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 14,
  },
  column: {
    flex: 1,
  },
  columnLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  columnList: {
    height: LIST_HEIGHT,
  },
  optionRow: {
    height: ITEM_HEIGHT,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionRowSelected: {
    backgroundColor: colors.brandPrimary,
  },
  optionText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '500',
  },
  optionTextSelected: {
    color: colors.brandDark,
    fontWeight: '700',
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
  },
  cancelButton: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: pickerColors.cancelBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: {
    color: colors.brandDark,
    fontSize: 15,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brandPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmText: {
    color: colors.brandDark,
    fontSize: 15,
    fontWeight: '700',
  },
});

import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';

const eyeClosedIcon = require('../../../assets/images/eye-closed.png');
const eyeOpenIcon = require('../../../assets/images/eye-open.png');

type AuthFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  isPassword?: boolean;
  inputProps?: Omit<
    TextInputProps,
    'value' | 'onChangeText' | 'placeholder' | 'placeholderTextColor' | 'secureTextEntry' | 'style'
  >;
};

export function AuthField({
  label,
  value,
  onChangeText,
  placeholder,
  isPassword = false,
  inputProps,
}: AuthFieldProps) {
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputPill}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          secureTextEntry={isPassword ? hidden : false}
          autoCorrect={false}
          style={[styles.input, isPassword && styles.passwordInput]}
          accessibilityLabel={label}
          {...inputProps}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? `Show ${label}` : `Hide ${label}`}
            style={({ pressed }) => [styles.eyeButton, pressed && styles.eyeButtonPressed]}
          >
            <Image
              source={hidden ? eyeClosedIcon : eyeOpenIcon}
              style={styles.eyeIcon}
              resizeMode="contain"
            />
          </Pressable>
        ) : null}
      </View>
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
    backgroundColor: colors.surfaceTint,
    borderRadius: 22,
    height: 44,
    paddingHorizontal: 20,
  },
  input: {
    flex: 1,
    color: colors.brandDark,
    fontSize: 15,
    paddingVertical: 0,
  },
  passwordInput: {
    paddingRight: 8,
  },
  eyeButton: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeButtonPressed: {
    opacity: 0.6,
  },
  eyeIcon: {
    width: 22,
    height: 22,
  },
});

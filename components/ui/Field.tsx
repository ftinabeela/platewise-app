// PW/Input: label above a sage field (15 px corners).

import { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type ViewStyle } from 'react-native';

import { colors, fonts, radius } from '@/src/theme';

type Props = TextInputProps & {
  label: string;
  error?: string | null;
  containerStyle?: StyleProp<ViewStyle>;
  /** Adds a Show / Hide switch for password fields. */
  password?: boolean;
};

export const Field = forwardRef<TextInputInstance, Props>(function Field(
  { label, error, containerStyle, password, editable = true, style, ...input },
  ref,
) {
  const [hidden, setHidden] = useState(true);
  return (
    <View style={[styles.wrap, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, !editable && styles.readOnly, error ? styles.fieldError : null]}>
        <TextInput
          ref={ref}
          placeholderTextColor={colors.muted}
          editable={editable}
          secureTextEntry={password ? hidden : input.secureTextEntry}
          style={[styles.input, style]}
          accessibilityLabel={label}
          {...input}
        />
        {password ? (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityRole="button">
            <Text style={styles.toggle}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontFamily: fonts.semibold, fontSize: 12, color: colors.label },
  field: {
    minHeight: 54,
    borderRadius: radius.card,
    backgroundColor: colors.sage,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  readOnly: { backgroundColor: '#D1D2BF' },
  fieldError: { borderWidth: 1.5, borderColor: colors.red },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.black, paddingVertical: 14 },
  toggle: { fontFamily: fonts.semibold, fontSize: 12, color: colors.green, paddingLeft: 8 },
  error: { fontFamily: fonts.medium, fontSize: 12, color: colors.red },
});

import { TextInput, type TextInputProps } from 'react-native';

import { Fonts, FontWeights, Typography } from '@/constants/theme';

export function AppTextInput({ style, ...props }: TextInputProps) {
  return (
    <TextInput
      {...props}
      style={[
        style,
        {
          fontFamily: Fonts.sans,
          fontSize: Typography.body,
          lineHeight: 20,
          fontWeight: FontWeights.regular,
          fontVariant: ['tabular-nums'],
        },
      ]}
    />
  );
}

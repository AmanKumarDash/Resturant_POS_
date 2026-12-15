import { Text, type TextProps } from 'react-native';

import { Fonts, FontWeights, Typography } from '@/constants/theme';

export function AppText({ style, ...props }: TextProps) {
  return <Text {...props} style={[{ fontFamily: Fonts.sans, fontSize: Typography.body, lineHeight: 20, fontWeight: FontWeights.regular, fontVariant: ['tabular-nums'] }, style]} />;
}

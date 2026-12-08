import { Text, type TextProps } from 'react-native';

import { Fonts, FontWeights, Typography } from '@/constants/theme';

export function AppText({ style, ...props }: TextProps) {
  return <Text {...props} style={[{ fontFamily: Fonts.sans, fontSize: Typography.body, lineHeight: 22, fontWeight: FontWeights.regular }, style]} />;
}

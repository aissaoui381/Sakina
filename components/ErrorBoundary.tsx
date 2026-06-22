import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon } from '@/components/ui/Icon';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError:   boolean;
  errorMsg:   string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: unknown): State {
    const msg = error instanceof Error ? error.message : String(error);
    return { hasError: true, errorMsg: msg };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMsg: '' });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <View style={styles.container}>
          <AppIcon name="moon" size={52} color={colors.teal.bright} strokeWidth={1.25} />
          <Text style={styles.title}>حدث خطأ</Text>
          <Text style={styles.subtitle}>Quelque chose s'est mal passé</Text>
          {__DEV__ && (
            <Text style={styles.devMsg} numberOfLines={4}>{this.state.errorMsg}</Text>
          )}
          <Pressable
            onPress={this.handleRetry}
            style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
          >
            <Text style={styles.btnText}>إعادة المحاولة</Text>
          </Pressable>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex:            1,
    backgroundColor: colors.bg.primary,
    alignItems:      'center',
    justifyContent:  'center',
    padding:         32,
    gap:             12,
  },
  emoji: { fontSize: 56 },
  title: {
    fontFamily: fonts.arabic,
    fontSize:   22,
    color:      colors.text.primary,
    lineHeight: 34,
    textAlign:  'center',
  },
  subtitle: {
    fontFamily: fonts.latin,
    fontSize:   14,
    color:      colors.text.secondary,
    textAlign:  'center',
  },
  devMsg: {
    fontFamily:      fonts.latin,
    fontSize:        11,
    color:           colors.error,
    backgroundColor: `${colors.error}15`,
    borderRadius:    8,
    padding:         10,
    marginTop:       8,
    textAlign:       'left',
    alignSelf:       'stretch',
  },
  btn: {
    marginTop:       16,
    backgroundColor: colors.teal.DEFAULT,
    paddingHorizontal: 28,
    paddingVertical:  14,
    borderRadius:    14,
    borderWidth:     1,
    borderColor:     colors.teal.bright,
  },
  btnPressed: { opacity: 0.75 },
  btnText: {
    fontFamily: fonts.arabic,
    fontSize:   16,
    color:      colors.teal.bright,
    lineHeight: 26,
    textAlign:  'center',
  },
});

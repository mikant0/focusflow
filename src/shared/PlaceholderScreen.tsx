import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from './theme';

type Props = {
  title: string;
  owner: string;
  requirements: string;
};

/** Modül sahibi kendi ekranını yazana kadar gösterilen yer tutucu. */
export function PlaceholderScreen({ title, owner, requirements }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.line}>Sorumlu: {owner}</Text>
      <Text style={styles.line}>Gereksinimler: {requirements}</Text>
      <Text style={styles.hint}>Bu ekran henüz yazılmadı.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  line: {
    fontSize: 15,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  hint: {
    fontSize: 13,
    color: colors.muted,
    marginTop: spacing.md,
  },
});

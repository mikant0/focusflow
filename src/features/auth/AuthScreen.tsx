import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { triggerSmoothLayout, useFadeSlideIn } from '../../shared/animations';
import { useAppTheme } from '../../shared/ThemeProvider';
import {
  pressScaleStyle,
  radii,
  resolveThemeColors,
  spacing,
  THEME_ACCENT_OPTIONS,
  type ThemeColors,
  type ThemeElevation,
  type ThemeMode,
  typography,
} from '../../shared/theme';
import { type AuthMode, type AuthUser, PASSWORD_MIN_LENGTH } from './authLogic';
import { type AuthGateway } from './authService';
import { type SyncSnapshot } from './syncLogic';
import { useOptionalSync } from './SyncProvider';
import { SyncStatusBanner } from './SyncStatusBanner';
import { TimerSettingsCard } from './TimerSettingsCard';
import { useAuth } from './useAuth';

type Props = {
  /** Testlerde sahte AuthGateway geçmek için opsiyonel bağımlılık. */
  gateway?: AuthGateway;
};

type AuthStyles = ReturnType<typeof createStyles>;

const THEME_OPTIONS: readonly { key: ThemeMode; label: string }[] = [
  { key: 'system', label: 'Sistem' },
  { key: 'light', label: 'Açık' },
  { key: 'dark', label: 'Koyu' },
];

function ThemeAccentRow({ styles }: { styles: AuthStyles }) {
  const { accent, isDark, colors, setAccent } = useAppTheme();
  return (
    <View style={styles.accentRow}>
      {THEME_ACCENT_OPTIONS.map((option) => {
        const preview = resolveThemeColors(isDark ? 'dark' : 'light', null, option.id).colors;
        const selected = accent === option.id;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`Renk teması: ${option.label}`}
            onPress={() => setAccent(option.id)}
            style={({ pressed }) => [
              styles.accentChip,
              {
                backgroundColor: preview.primaryContainer,
                borderColor: selected ? preview.primary : colors.border,
              },
              pressScaleStyle(pressed),
            ]}
          >
            <View style={[styles.accentDot, { backgroundColor: preview.primary }]} />
            <Text style={[styles.accentText, { color: preview.onPrimaryContainer }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function ThemeModeCard({ styles }: { styles: AuthStyles }) {
  const { mode, setMode } = useAppTheme();
  return (
    <View style={styles.themeCard}>
      <Text style={styles.sectionHeading}>Görünüm</Text>
      <Text style={styles.label}>Tema modu</Text>
      <View style={styles.modeTabs}>
        {THEME_OPTIONS.map((option) => {
          const selected = mode === option.key;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`Tema: ${option.label}`}
              onPress={() => setMode(option.key)}
              style={({ pressed }) => [
                styles.modeTab,
                selected && styles.modeTabActive,
                pressScaleStyle(pressed),
              ]}
            >
              <Text style={[styles.modeTabText, selected && styles.modeTabTextActive]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Renk teması</Text>
      <ThemeAccentRow styles={styles} />
    </View>
  );
}

type FeedbackProps = {
  styles: AuthStyles;
  error: string | null;
  notice: string | null;
};

function FeedbackBanner({ styles, error, notice }: FeedbackProps) {
  const animStyle = useFadeSlideIn(error ?? notice ?? 'empty', 8, 180);
  if (error) {
    return (
      <Animated.View style={[styles.errorBox, animStyle]}>
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Text>
      </Animated.View>
    );
  }
  if (notice) {
    return (
      <Animated.View style={[styles.noticeBox, animStyle]}>
        <Text style={styles.noticeText}>{notice}</Text>
      </Animated.View>
    );
  }
  return null;
}

type DeleteSectionProps = {
  styles: AuthStyles;
  colors: ThemeColors;
  submitting: boolean;
  onDeleteAccount: (password?: string) => void;
  onClearFeedback: () => void;
};

function DeleteAccountSection({
  styles,
  colors,
  submitting,
  onDeleteAccount,
  onClearFeedback,
}: DeleteSectionProps) {
  const [confirming, setConfirming] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');

  if (!confirming) {
    return (
      <Pressable
        testID="auth-open-delete-button"
        accessibilityRole="button"
        disabled={submitting}
        onPress={() => {
          triggerSmoothLayout();
          setConfirming(true);
        }}
        style={({ pressed }) => [styles.dangerOutlineButton, pressScaleStyle(pressed)]}
      >
        <Text style={styles.dangerOutlineText}>Hesabı ve Tüm Verileri Sil</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.dangerCard}>
      <Text style={styles.dangerTitle}>Hesabı kalıcı olarak sil</Text>
      <Text style={styles.dangerHint}>
        Görevleriniz, odak oturumlarınız ve alışkanlık kayıtlarınız geri alınamaz biçimde silinir.
      </Text>
      <TextInput
        accessibilityLabel="Mevcut parola (gerekirse)"
        autoCapitalize="none"
        placeholder="Mevcut parolanız"
        placeholderTextColor={colors.muted}
        secureTextEntry
        value={confirmPassword}
        onChangeText={(value) => {
          setConfirmPassword(value);
          onClearFeedback();
        }}
        style={styles.input}
      />
      <View style={styles.dangerActions}>
        <Pressable
          testID="auth-cancel-delete-button"
          accessibilityRole="button"
          disabled={submitting}
          onPress={() => {
            triggerSmoothLayout();
            setConfirming(false);
            setConfirmPassword('');
            onClearFeedback();
          }}
          style={({ pressed }) => [styles.cancelButton, pressScaleStyle(pressed)]}
        >
          <Text style={styles.cancelButtonText}>Vazgeç</Text>
        </Pressable>
        <Pressable
          testID="auth-confirm-delete-button"
          accessibilityRole="button"
          disabled={submitting}
          onPress={() => onDeleteAccount(confirmPassword || undefined)}
          style={({ pressed }) => [
            styles.dangerButton,
            submitting && styles.buttonDisabled,
            pressScaleStyle(pressed),
          ]}
        >
          <Text style={styles.dangerButtonText}>Kalıcı Olarak Sil</Text>
        </Pressable>
      </View>
    </View>
  );
}

type SignedInViewProps = {
  styles: AuthStyles;
  colors: ThemeColors;
  user: AuthUser;
  submitting: boolean;
  error: string | null;
  notice: string | null;
  syncSnapshot: SyncSnapshot | null;
  onRetrySync: () => void;
  onResendVerification: () => void;
  onSignOut: () => void;
  onDeleteAccount: (password?: string) => void;
  onClearFeedback: () => void;
};

function SignedInView({
  styles,
  colors,
  user,
  submitting,
  error,
  notice,
  syncSnapshot,
  onRetrySync,
  onResendVerification,
  onSignOut,
  onDeleteAccount,
  onClearFeedback,
}: SignedInViewProps) {
  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.headerBlock}>
        <Text style={styles.title}>Ayarlar</Text>
        <Text style={styles.subtitle}>Hesap, zamanlayıcı ve görünüm tercihleri</Text>
      </View>
      {syncSnapshot ? <SyncStatusBanner snapshot={syncSnapshot} onRetry={onRetrySync} /> : null}

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Hesap</Text>
        <Text style={styles.label}>Oturum açık</Text>
        <Text style={styles.emailValue}>{user.email ?? 'E-posta tanımlı değil'}</Text>
        <Text style={[styles.badge, user.emailVerified ? styles.badgeOk : styles.badgeWarn]}>
          {user.emailVerified ? 'E-posta doğrulandı' : 'E-posta henüz doğrulanmadı'}
        </Text>

        {!user.emailVerified ? (
          <Pressable
            accessibilityRole="button"
            disabled={submitting}
            onPress={onResendVerification}
            style={({ pressed }) => [styles.secondaryButton, pressScaleStyle(pressed)]}
          >
            <Text style={styles.secondaryButtonText}>Doğrulama e-postasını tekrar gönder</Text>
          </Pressable>
        ) : null}
      </View>

      <TimerSettingsCard />
      <ThemeModeCard styles={styles} />
      <FeedbackBanner styles={styles} error={error} notice={notice} />

      <View style={styles.bottomActions}>
        <Pressable
          testID="auth-signout-button"
          accessibilityRole="button"
          disabled={submitting}
          onPress={onSignOut}
          style={({ pressed }) => [
            styles.primaryButton,
            submitting && styles.buttonDisabled,
            pressScaleStyle(pressed),
          ]}
        >
          <Text style={styles.primaryButtonText}>Çıkış Yap</Text>
        </Pressable>

        <DeleteAccountSection
          styles={styles}
          colors={colors}
          submitting={submitting}
          onDeleteAccount={onDeleteAccount}
          onClearFeedback={onClearFeedback}
        />
      </View>
    </ScrollView>
  );
}

const MODE_LABELS: Record<AuthMode, { title: string; submit: string }> = {
  login: { title: 'Giriş Yap', submit: 'Giriş Yap' },
  register: { title: 'Kayıt Ol', submit: 'Hesap Oluştur' },
  reset: { title: 'Şifre Sıfırlama', submit: 'Sıfırlama Bağlantısı Gönder' },
};

type ModeTabsProps = {
  styles: AuthStyles;
  mode: AuthMode;
  onSelect: (mode: AuthMode) => void;
};

function ModeTabs({ styles, mode, onSelect }: ModeTabsProps) {
  if (mode === 'reset') {
    return null;
  }
  return (
    <View style={styles.modeTabs}>
      {(['login', 'register'] as const).map((tabMode) => {
        const selected = mode === tabMode;
        return (
          <Pressable
            key={tabMode}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelect(tabMode)}
            style={({ pressed }) => [
              styles.modeTab,
              selected && styles.modeTabActive,
              pressScaleStyle(pressed),
            ]}
          >
            <Text style={[styles.modeTabText, selected && styles.modeTabTextActive]}>
              {tabMode === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type AuthFormViewProps = {
  styles: AuthStyles;
  colors: ThemeColors;
  mode: AuthMode;
  email: string;
  password: string;
  submitting: boolean;
  error: string | null;
  notice: string | null;
  onChangeEmail: (value: string) => void;
  onChangePassword: (value: string) => void;
  onSwitchMode: (nextMode: AuthMode) => void;
  onSubmit: () => void;
};

function AuthFormView({
  styles,
  colors,
  mode,
  email,
  password,
  submitting,
  error,
  notice,
  onChangeEmail,
  onChangePassword,
  onSwitchMode,
  onSubmit,
}: AuthFormViewProps) {
  const labels = MODE_LABELS[mode];
  const isReset = mode === 'reset';

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.headerBlock}>
        <Text style={styles.title}>Ayarlar</Text>
        <Text style={styles.subtitle}>Hesap, zamanlayıcı ve görünüm tercihleri</Text>
      </View>
      <ModeTabs styles={styles} mode={mode} onSelect={onSwitchMode} />

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Hesap</Text>
        <Text style={styles.inputLabel}>E-posta</Text>
        <TextInput
          accessibilityLabel="E-posta"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          placeholder="ornek@focusflow.app"
          placeholderTextColor={colors.muted}
          value={email}
          onChangeText={onChangeEmail}
          style={styles.input}
        />

        {!isReset ? (
          <>
            <Text style={styles.inputLabel}>Parola (en az {PASSWORD_MIN_LENGTH} karakter)</Text>
            <TextInput
              accessibilityLabel="Parola"
              autoCapitalize="none"
              autoComplete="password"
              placeholder="••••••••"
              placeholderTextColor={colors.muted}
              secureTextEntry
              value={password}
              onChangeText={onChangePassword}
              onSubmitEditing={onSubmit}
              style={styles.input}
            />
          </>
        ) : null}

        <Pressable
          testID="auth-submit-button"
          accessibilityRole="button"
          disabled={submitting}
          onPress={onSubmit}
          style={({ pressed }) => [
            styles.primaryButton,
            submitting && styles.buttonDisabled,
            pressScaleStyle(pressed),
          ]}
        >
          <Text style={styles.primaryButtonText}>{labels.submit}</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => onSwitchMode(isReset ? 'login' : 'reset')}
          style={({ pressed }) => [styles.linkButton, pressScaleStyle(pressed)]}
        >
          <Text style={styles.linkText}>
            {isReset ? 'Giriş ekranına dön' : 'Şifremi unuttum'}
          </Text>
        </Pressable>
      </View>

      <FeedbackBanner styles={styles} error={error} notice={notice} />
      <TimerSettingsCard />
      <ThemeModeCard styles={styles} />
    </ScrollView>
  );
}

/** FR-01 Hesap ekranı: kayıt, giriş, çıkış, şifre sıfırlama ve hesap silme. */
export function AuthScreen({ gateway }: Props) {
  const sync = useOptionalSync();
  const { colors, elevation } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, elevation), [colors, elevation]);
  const {
    user,
    loading,
    submitting,
    error,
    notice,
    signIn,
    register,
    requestPasswordReset,
    signOut,
    resendVerification,
    deleteAccount,
    clearFeedback,
  } = useAuth(gateway);

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.loadingText}>Oturum kontrol ediliyor...</Text>
      </View>
    );
  }

  if (user) {
    return (
      <SignedInView
        styles={styles}
        colors={colors}
        user={user}
        submitting={submitting}
        error={error}
        notice={notice}
        syncSnapshot={sync?.snapshot ?? null}
        onRetrySync={() => {
          void sync?.retrySync();
        }}
        onResendVerification={() => {
          void resendVerification();
        }}
        onSignOut={() => {
          void signOut();
        }}
        onDeleteAccount={(currentPassword) => {
          void (async () => {
            const result = await deleteAccount(currentPassword);
            if (result.ok) {
              await sync?.clearLocalSync();
            }
          })();
        }}
        onClearFeedback={clearFeedback}
      />
    );
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    clearFeedback();
  };

  const handleSubmit = async () => {
    if (mode === 'reset') {
      await requestPasswordReset(email);
      return;
    }
    const result =
      mode === 'register' ? await register(email, password) : await signIn(email, password);
    if (result.ok) {
      setPassword('');
    }
  };

  return (
    <AuthFormView
      styles={styles}
      colors={colors}
      mode={mode}
      email={email}
      password={password}
      submitting={submitting}
      error={error}
      notice={notice}
      onChangeEmail={(value) => {
        setEmail(value);
        if (error || notice) clearFeedback();
      }}
      onChangePassword={(value) => {
        setPassword(value);
        if (error || notice) clearFeedback();
      }}
      onSwitchMode={switchMode}
      onSubmit={() => {
        void handleSubmit();
      }}
    />
  );
}

function createStyles(colors: ThemeColors, elevation: ThemeElevation) {
  return StyleSheet.create({
    container: {
      flexGrow: 1,
      padding: spacing.lg,
      paddingBottom: 108,
      backgroundColor: colors.background,
    },
    loadingContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
      backgroundColor: colors.background,
      gap: spacing.sm,
    },
    loadingText: {
      fontSize: 14,
      color: colors.muted,
    },
    headerBlock: {
      marginBottom: spacing.md,
      gap: 2,
    },
    title: {
      ...typography.headline,
      color: colors.text,
    },
    subtitle: {
      ...typography.body,
      color: colors.muted,
      fontWeight: '600',
    },
    sectionHeading: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text,
    },
    modeTabs: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceContainer,
      borderRadius: radii.pill,
      padding: spacing.xs,
      marginBottom: spacing.md,
    },
    modeTab: {
      flex: 1,
      paddingVertical: spacing.sm + 2,
      alignItems: 'center',
      borderRadius: radii.pill,
    },
    modeTabActive: {
      backgroundColor: colors.surfaceCard,
      ...elevation.card,
    },
    modeTabText: {
      fontSize: 14,
      color: colors.muted,
      fontWeight: '600',
    },
    modeTabTextActive: {
      color: colors.primary,
      fontWeight: '800',
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.xl,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
      gap: spacing.sm,
      ...elevation.card,
    },
    themeCard: {
      marginTop: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
      gap: spacing.sm,
    },
    accentRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.xs,
    },
    accentChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: spacing.xs + 2,
      borderRadius: radii.pill,
      borderWidth: 2,
    },
    accentDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    accentText: {
      fontSize: 12,
      fontWeight: '700',
    },
    bottomActions: {
      marginTop: 'auto',
      paddingTop: spacing.lg,
      gap: spacing.sm,
    },
    label: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.muted,
    },
    emailValue: {
      fontSize: 17,
      fontWeight: '800',
      color: colors.text,
    },
    badge: {
      alignSelf: 'flex-start',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs + 1,
      borderRadius: radii.pill,
      fontSize: 12,
      fontWeight: '700',
      overflow: 'hidden',
    },
    badgeOk: {
      backgroundColor: colors.tertiaryContainer,
      color: colors.onTertiaryContainer,
    },
    badgeWarn: {
      backgroundColor: colors.warningContainer,
      color: colors.onWarningContainer,
    },
    inputLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
    },
    input: {
      backgroundColor: colors.surfaceCard,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      color: colors.text,
      fontSize: 15,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: radii.pill,
      paddingVertical: spacing.md,
      alignItems: 'center',
      marginTop: spacing.xs,
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    primaryButtonText: {
      color: colors.onPrimary,
      fontWeight: '800',
      fontSize: 15,
    },
    secondaryButton: {
      borderWidth: 1,
      borderColor: colors.primary,
      backgroundColor: colors.primaryContainer,
      borderRadius: radii.pill,
      paddingVertical: spacing.sm + 2,
      alignItems: 'center',
      marginTop: spacing.xs,
    },
    secondaryButtonText: {
      color: colors.onPrimaryContainer,
      fontWeight: '700',
      fontSize: 14,
    },
    linkButton: {
      alignItems: 'center',
      paddingVertical: spacing.xs + 2,
    },
    linkText: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: '700',
    },
    errorBox: {
      marginTop: spacing.md,
      backgroundColor: colors.errorContainer,
      borderRadius: radii.md,
      padding: spacing.md,
    },
    errorText: {
      color: colors.onErrorContainer,
      fontSize: 14,
      fontWeight: '600',
    },
    noticeBox: {
      marginTop: spacing.md,
      backgroundColor: colors.tertiaryContainer,
      borderRadius: radii.md,
      padding: spacing.md,
    },
    noticeText: {
      color: colors.onTertiaryContainer,
      fontSize: 14,
      fontWeight: '600',
    },
    dangerOutlineButton: {
      borderWidth: 1,
      borderColor: colors.error,
      borderRadius: radii.pill,
      paddingVertical: spacing.sm + 2,
      alignItems: 'center',
      marginTop: spacing.xs,
    },
    dangerOutlineText: {
      color: colors.error,
      fontWeight: '700',
      fontSize: 14,
    },
    dangerCard: {
      marginTop: spacing.xs,
      borderWidth: 1,
      borderColor: colors.error,
      backgroundColor: colors.errorContainer,
      borderRadius: radii.lg,
      padding: spacing.md,
      gap: spacing.sm,
    },
    dangerTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.onErrorContainer,
    },
    dangerHint: {
      fontSize: 13,
      color: colors.onErrorContainer,
    },
    dangerActions: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginTop: spacing.xs,
    },
    cancelButton: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceCard,
      borderRadius: radii.pill,
      paddingVertical: spacing.sm + 2,
      alignItems: 'center',
    },
    cancelButtonText: {
      color: colors.text,
      fontWeight: '700',
      fontSize: 14,
    },
    dangerButton: {
      flex: 1,
      backgroundColor: colors.error,
      borderRadius: radii.pill,
      paddingVertical: spacing.sm + 2,
      alignItems: 'center',
    },
    dangerButtonText: {
      color: colors.onPrimary,
      fontWeight: '800',
      fontSize: 14,
    },
  });
}

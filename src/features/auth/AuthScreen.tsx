import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { colors, elevation, pressScaleStyle, radii, spacing, typography } from '../../shared/theme';
import { type AuthMode, type AuthUser, PASSWORD_MIN_LENGTH } from './authLogic';
import { type AuthGateway } from './authService';
import { useAuth } from './useAuth';

type Props = {
  /** Testlerde sahte AuthGateway geçmek için opsiyonel bağımlılık. */
  gateway?: AuthGateway;
};

type FeedbackProps = {
  error: string | null;
  notice: string | null;
};

function FeedbackBanner({ error, notice }: FeedbackProps) {
  if (error) {
    return (
      <View style={styles.errorBox}>
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Text>
      </View>
    );
  }
  if (notice) {
    return (
      <View style={styles.noticeBox}>
        <Text style={styles.noticeText}>{notice}</Text>
      </View>
    );
  }
  return null;
}

type DeleteSectionProps = {
  submitting: boolean;
  onDeleteAccount: (password?: string) => void;
  onClearFeedback: () => void;
};

function DeleteAccountSection({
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
          onPress={() => setConfirming(true)}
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
  user: AuthUser;
  submitting: boolean;
  error: string | null;
  notice: string | null;
  onResendVerification: () => void;
  onSignOut: () => void;
  onDeleteAccount: (password?: string) => void;
  onClearFeedback: () => void;
};

function SignedInView({
  user,
  submitting,
  error,
  notice,
  onResendVerification,
  onSignOut,
  onDeleteAccount,
  onClearFeedback,
}: SignedInViewProps) {
  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Hesap</Text>
      <View style={styles.card}>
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
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>Doğrulama e-postasını tekrar gönder</Text>
          </Pressable>
        ) : null}

        <Pressable
          testID="auth-signout-button"
          accessibilityRole="button"
          disabled={submitting}
          onPress={onSignOut}
          style={[styles.primaryButton, submitting && styles.buttonDisabled]}
        >
          <Text style={styles.primaryButtonText}>Çıkış Yap</Text>
        </Pressable>

        <DeleteAccountSection
          submitting={submitting}
          onDeleteAccount={onDeleteAccount}
          onClearFeedback={onClearFeedback}
        />
      </View>
      <FeedbackBanner error={error} notice={notice} />
    </ScrollView>
  );
}

const MODE_LABELS: Record<AuthMode, { title: string; submit: string }> = {
  login: { title: 'Giriş Yap', submit: 'Giriş Yap' },
  register: { title: 'Kayıt Ol', submit: 'Hesap Oluştur' },
  reset: { title: 'Şifre Sıfırlama', submit: 'Sıfırlama Bağlantısı Gönder' },
};

type ModeTabsProps = {
  mode: AuthMode;
  onSelect: (mode: AuthMode) => void;
};

function ModeTabs({ mode, onSelect }: ModeTabsProps) {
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
            style={[styles.modeTab, selected && styles.modeTabActive]}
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
      <Text style={styles.title}>{labels.title}</Text>
      <ModeTabs mode={mode} onSelect={onSwitchMode} />

      <View style={styles.card}>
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
          style={styles.linkButton}
        >
          <Text style={styles.linkText}>
            {isReset ? 'Giriş ekranına dön' : 'Şifremi unuttum'}
          </Text>
        </Pressable>
      </View>

      <FeedbackBanner error={error} notice={notice} />
    </ScrollView>
  );
}

/** FR-01 Hesap ekranı: kayıt, giriş, çıkış ve şifre sıfırlama. */
export function AuthScreen({ gateway }: Props) {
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
        user={user}
        submitting={submitting}
        error={error}
        notice={notice}
        onResendVerification={() => {
          void resendVerification();
        }}
        onSignOut={() => {
          void signOut();
        }}
        onDeleteAccount={(currentPassword) => {
          void deleteAccount(currentPassword);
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

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: spacing.lg,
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
  title: {
    ...typography.headline,
    color: colors.text,
    marginBottom: spacing.md,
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

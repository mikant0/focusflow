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

import { colors, spacing } from '../../shared/theme';
import { type AuthMode, type AuthUser, PASSWORD_MIN_LENGTH } from './authLogic';
import { type AuthGateway } from './authService';
import { type SyncSnapshot } from './syncLogic';
import { useOptionalSync } from './SyncProvider';
import { SyncStatusBanner } from './SyncStatusBanner';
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
};

function DeleteAccountSection({ submitting, onDeleteAccount }: DeleteSectionProps) {
  const [confirming, setConfirming] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');

  if (!confirming) {
    return (
      <Pressable
        testID="auth-open-delete-button"
        accessibilityRole="button"
        disabled={submitting}
        onPress={() => setConfirming(true)}
        style={styles.dangerOutlineButton}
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
        secureTextEntry
        value={confirmPassword}
        onChangeText={setConfirmPassword}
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
          }}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelButtonText}>Vazgeç</Text>
        </Pressable>
        <Pressable
          testID="auth-confirm-delete-button"
          accessibilityRole="button"
          disabled={submitting}
          onPress={() => onDeleteAccount(confirmPassword || undefined)}
          style={[styles.dangerButton, submitting && styles.buttonDisabled]}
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
  syncSnapshot: SyncSnapshot | null;
  onRetrySync: () => void;
  onResendVerification: () => void;
  onSignOut: () => void;
  onDeleteAccount: (password?: string) => void;
};

function SignedInView({
  user,
  submitting,
  error,
  notice,
  syncSnapshot,
  onRetrySync,
  onResendVerification,
  onSignOut,
  onDeleteAccount,
}: SignedInViewProps) {
  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Hesap</Text>
      {syncSnapshot ? <SyncStatusBanner snapshot={syncSnapshot} onRetry={onRetrySync} /> : null}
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

        <DeleteAccountSection submitting={submitting} onDeleteAccount={onDeleteAccount} />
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
          style={[styles.primaryButton, submitting && styles.buttonDisabled]}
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
  const sync = useOptionalSync();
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
      onChangeEmail={setEmail}
      onChangePassword={setPassword}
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
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.xs,
    marginBottom: spacing.md,
  },
  modeTab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: 6,
  },
  modeTabActive: {
    backgroundColor: colors.background,
  },
  modeTabText: {
    fontSize: 14,
    color: colors.muted,
    fontWeight: '600',
  },
  modeTabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  label: {
    fontSize: 13,
    color: colors.muted,
  },
  emailValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: '600',
    overflow: 'hidden',
  },
  badgeOk: {
    backgroundColor: '#DCFCE7',
    color: '#166534',
  },
  badgeWarn: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: 15,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: spacing.sm + 4,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  linkButton: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  linkText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  errorBox: {
    marginTop: spacing.md,
    backgroundColor: '#FEE2E2',
    borderRadius: 8,
    padding: spacing.sm,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
  },
  noticeBox: {
    marginTop: spacing.md,
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    padding: spacing.sm,
  },
  noticeText: {
    color: '#166534',
    fontSize: 14,
  },
  dangerOutlineButton: {
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 8,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  dangerOutlineText: {
    color: '#B91C1C',
    fontWeight: '600',
    fontSize: 14,
  },
  dangerCard: {
    marginTop: spacing.xs,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  dangerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#991B1B',
  },
  dangerHint: {
    fontSize: 12,
    color: '#7F1D1D',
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
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 14,
  },
  dangerButton: {
    flex: 1,
    backgroundColor: '#DC2626',
    borderRadius: 8,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  dangerButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});

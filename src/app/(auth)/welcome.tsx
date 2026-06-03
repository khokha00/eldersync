// app/(auth)/welcome.tsx
// Magic link sign-in screen. Shown to unauthenticated users.

import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useAuthStore } from '@/stores/authStore'
import { Colors, FontFamily, FontSize, Spacing, Radius } from '@/constants/theme'

export default function WelcomeScreen() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const { signInWithEmail, isLoading } = useAuthStore()

  const handleSend = async () => {
    if (!email.trim()) return
    const { error } = await signInWithEmail(email.trim().toLowerCase())
    if (error) {
      Alert.alert('Error', error)
    } else {
      setSent(true)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          {/* Logo area */}
          <View style={styles.logoArea}>
            <View style={styles.logoMark}>
              <Text style={styles.logoIcon}>🌿</Text>
            </View>
            <Text style={styles.logoText}>ElderSync</Text>
            <Text style={styles.tagline}>Care coordination for families</Text>
          </View>

          {!sent ? (
            <>
              <View style={styles.form}>
                <Text style={styles.label}>Your email address</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={Colors.slateL}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={[styles.btn, isLoading && styles.btnDisabled]}
                  onPress={handleSend}
                  disabled={isLoading || !email.trim()}
                >
                  <Text style={styles.btnText}>
                    {isLoading ? 'Sending…' : 'Send magic link'}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.hint}>
                No password needed. We'll email you a one-tap sign-in link.
              </Text>
            </>
          ) : (
            <View style={styles.sentBox}>
              <Text style={styles.sentEmoji}>📬</Text>
              <Text style={styles.sentTitle}>Check your email</Text>
              <Text style={styles.sentBody}>
                We sent a sign-in link to{'\n'}
                <Text style={styles.sentEmail}>{email}</Text>
              </Text>
              <TouchableOpacity onPress={() => setSent(false)}>
                <Text style={styles.resend}>Use a different email</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: Colors.paper },
  flex:         { flex: 1 },
  container:    { flex: 1, padding: Spacing.lg, justifyContent: 'center' },
  logoArea:     { alignItems: 'center', marginBottom: Spacing['2xl'] },
  logoMark:     {
    width: 72, height: 72, borderRadius: Radius.lg,
    backgroundColor: Colors.sageUltra,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.sagePale,
  },
  logoIcon:     { fontSize: 32 },
  logoText:     { fontFamily: FontFamily.display, fontSize: 32, color: Colors.slate, marginBottom: 6 },
  tagline:      { fontFamily: FontFamily.body, fontSize: FontSize.base, color: Colors.slateL },
  form:         { marginBottom: Spacing.md },
  label:        { fontFamily: FontFamily.bodyMed, fontSize: FontSize.sm, color: Colors.slateM, marginBottom: Spacing.sm },
  input:        {
    backgroundColor: Colors.white, borderRadius: Radius.sm,
    borderWidth: 0.5, borderColor: Colors.border,
    padding: Spacing.md, fontFamily: FontFamily.body,
    fontSize: FontSize.md, color: Colors.slate, marginBottom: Spacing.md,
  },
  btn:          {
    backgroundColor: Colors.sage, borderRadius: Radius.sm,
    padding: Spacing.md, alignItems: 'center',
  },
  btnDisabled:  { opacity: 0.5 },
  btnText:      { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.white },
  hint:         { fontFamily: FontFamily.body, fontSize: FontSize.sm, color: Colors.slateL, textAlign: 'center', lineHeight: 18 },
  sentBox:      { alignItems: 'center', padding: Spacing.lg },
  sentEmoji:    { fontSize: 48, marginBottom: Spacing.md },
  sentTitle:    { fontFamily: FontFamily.display, fontSize: FontSize['2xl'], color: Colors.slate, marginBottom: Spacing.sm },
  sentBody:     { fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slateM, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.lg },
  sentEmail:    { fontFamily: FontFamily.bodyMed, color: Colors.sage },
  resend:       { fontFamily: FontFamily.bodyMed, fontSize: FontSize.base, color: Colors.sage },
})

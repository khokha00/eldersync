// src/app/(auth)/onboarding.tsx
// Step 1 of onboarding: create a new family group or join one via invite code.
// Shown after sign-in when the user has no group yet.

import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  Alert, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { Colors, FontFamily, FontSize, Spacing, Radius } from '@/constants/theme'

type Mode = 'choose' | 'create' | 'join'

function generateInviteCode() {
  return Math.random().toString(36).substring(2, 10).toUpperCase()
}

export default function OnboardingScreen() {
  const [mode, setMode] = useState<Mode>('choose')
  const [familyName, setFamilyName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { refreshProfile } = useAuthStore()

  const handleCreate = async () => {
    if (!familyName.trim()) return
    setIsLoading(true)
    try {
      const code = generateInviteCode()
      const { data, error } = await supabase.rpc('create_family_group', {
        p_name: familyName.trim(),
        p_invite_code: code,
      })
      if (error) throw error
      await refreshProfile()
      router.replace('/(auth)/setup-parent')
    } catch (err: any) {
      Alert.alert('Error', err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleJoin = async () => {
    if (!inviteCode.trim()) return
    setIsLoading(true)
    try {
      const { error } = await supabase.rpc('join_family_group', {
        p_invite_code: inviteCode.trim().toUpperCase(),
      })
      if (error) throw error
      await refreshProfile()
      router.replace('/(family)/feed')
    } catch (err: any) {
      Alert.alert('Invalid code', err.message)
    } finally {
      setIsLoading(false)
    }
  }

  // ── Choose mode ─────────────────────────────────────────────────
  if (mode === 'choose') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          <View style={styles.logoArea}>
            <Text style={styles.logoIcon}>🌿</Text>
            <Text style={styles.title}>Welcome to ElderSync</Text>
            <Text style={styles.subtitle}>
              Set up your family group to get started
            </Text>
          </View>

          <TouchableOpacity
            style={styles.choiceCard}
            onPress={() => setMode('create')}
          >
            <Text style={styles.choiceIcon}>👨‍👩‍👧‍👦</Text>
            <View style={styles.choiceText}>
              <Text style={styles.choiceTitle}>Create a family group</Text>
              <Text style={styles.choiceSub}>
                I'm setting this up for my family
              </Text>
            </View>
            <Text style={styles.choiceArrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.choiceCard}
            onPress={() => setMode('join')}
          >
            <Text style={styles.choiceIcon}>🔗</Text>
            <View style={styles.choiceText}>
              <Text style={styles.choiceTitle}>Join a family group</Text>
              <Text style={styles.choiceSub}>
                I have an invite code from a family member
              </Text>
            </View>
            <Text style={styles.choiceArrow}>›</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  // ── Create group ─────────────────────────────────────────────────
  if (mode === 'create') {
    return (
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.container}>
            <TouchableOpacity onPress={() => setMode('choose')} style={styles.back}>
              <Text style={styles.backText}>← Back</Text>
            </TouchableOpacity>

            <Text style={styles.title}>Name your family group</Text>
            <Text style={styles.subtitle}>
              This is what your family members will see when they join
            </Text>

            <TextInput
              style={styles.input}
              value={familyName}
              onChangeText={setFamilyName}
              placeholder="e.g. The Johnson Family"
              placeholderTextColor={Colors.slateL}
              autoCapitalize="words"
              autoFocus
            />

            <TouchableOpacity
              style={[styles.btn, (!familyName.trim() || isLoading) && styles.btnDisabled]}
              onPress={handleCreate}
              disabled={!familyName.trim() || isLoading}
            >
              {isLoading
                ? <ActivityIndicator color={Colors.white} />
                : <Text style={styles.btnText}>Create group</Text>
              }
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    )
  }

  // ── Join group ────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          <TouchableOpacity onPress={() => setMode('choose')} style={styles.back}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Enter your invite code</Text>
          <Text style={styles.subtitle}>
            Ask a family member for their 8-character invite code
          </Text>

          <TextInput
            style={[styles.input, styles.codeInput]}
            value={inviteCode}
            onChangeText={setInviteCode}
            placeholder="e.g. CHEN1234"
            placeholderTextColor={Colors.slateL}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={8}
            autoFocus
          />

          <TouchableOpacity
            style={[styles.btn, (!inviteCode.trim() || isLoading) && styles.btnDisabled]}
            onPress={handleJoin}
            disabled={!inviteCode.trim() || isLoading}
          >
            {isLoading
              ? <ActivityIndicator color={Colors.white} />
              : <Text style={styles.btnText}>Join family group</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: Colors.paper },
  flex:         { flex: 1 },
  container:    { flex: 1, padding: Spacing.lg, justifyContent: 'center' },
  logoArea:     { alignItems: 'center', marginBottom: Spacing.xl },
  logoIcon:     { fontSize: 48, marginBottom: Spacing.md },
  title:        { fontFamily: FontFamily.display, fontSize: FontSize['2xl'], color: Colors.slate, marginBottom: Spacing.sm, textAlign: 'center' },
  subtitle:     { fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slateM, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xl },
  choiceCard:   { backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, borderWidth: 0.5, borderColor: Colors.border, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  choiceIcon:   { fontSize: 28 },
  choiceText:   { flex: 1 },
  choiceTitle:  { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.slate },
  choiceSub:    { fontFamily: FontFamily.body, fontSize: FontSize.sm, color: Colors.slateM, marginTop: 3 },
  choiceArrow:  { fontSize: 22, color: Colors.slateL },
  back:         { marginBottom: Spacing.xl },
  backText:     { fontFamily: FontFamily.bodyMed, fontSize: FontSize.base, color: Colors.sage },
  input:        { backgroundColor: Colors.white, borderRadius: Radius.sm, borderWidth: 0.5, borderColor: Colors.border, padding: Spacing.md, fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slate, marginBottom: Spacing.md },
  codeInput:    { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xl, letterSpacing: 4, textAlign: 'center' },
  btn:          { backgroundColor: Colors.sage, borderRadius: Radius.sm, padding: Spacing.md, alignItems: 'center' },
  btnDisabled:  { opacity: 0.5 },
  btnText:      { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.white },
})

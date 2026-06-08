// src/app/(auth)/setup-parent.tsx
// Step 2 of onboarding (after creating a group).
// The admin sets up the parent's profile — name and role assignment.
// They can also skip this and do it later from the Family screen.

import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  Alert, ActivityIndicator, ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { Colors, FontFamily, FontSize, Spacing, Radius } from '@/constants/theme'

export default function SetupParentScreen() {
  const [parentName, setParentName] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { session, refreshProfile } = useAuthStore()

  const handleSetup = async () => {
    if (!parentName.trim() || !session) return
    setIsLoading(true)
    try {
      const { error } = await supabase
        .from('parent_profiles')
        .insert({
          group_id:     session.group_id,
          display_name: parentName.trim(),
        })
      if (error) throw error
      router.replace('/(auth)/invite-members')
    } catch (err: any) {
      Alert.alert('Error', err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSkip = () => {
    router.replace('/(family)/feed')
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container}>

          {/* Progress indicator */}
          <View style={styles.progress}>
            <View style={[styles.progressDot, styles.progressDotDone]} />
            <View style={styles.progressLine} />
            <View style={[styles.progressDot, styles.progressDotActive]} />
            <View style={styles.progressLine} />
            <View style={styles.progressDot} />
          </View>

          <Text style={styles.step}>Step 2 of 3</Text>
          <Text style={styles.title}>Set up your parent's profile</Text>
          <Text style={styles.subtitle}>
            This is the name shown on the big button screen your parent will use
          </Text>

          {/* Preview of parent screen */}
          <View style={styles.preview}>
            <Text style={styles.previewLabel}>Preview</Text>
            <View style={styles.previewCard}>
              <Text style={styles.previewGreeting}>Good morning,</Text>
              <Text style={styles.previewName}>
                {parentName.trim() || 'Harold'}
              </Text>
              <View style={styles.previewPill}>
                <View style={styles.previewDot} />
                <Text style={styles.previewPillText}>Family is watching over you</Text>
              </View>
            </View>
          </View>

          <TextInput
            style={styles.input}
            value={parentName}
            onChangeText={setParentName}
            placeholder="Parent's first name (e.g. Harold)"
            placeholderTextColor={Colors.slateL}
            autoCapitalize="words"
            autoCorrect={false}
          />

          <TouchableOpacity
            style={[styles.btn, (!parentName.trim() || isLoading) && styles.btnDisabled]}
            onPress={handleSetup}
            disabled={!parentName.trim() || isLoading}
          >
            {isLoading
              ? <ActivityIndicator color={Colors.white} />
              : <Text style={styles.btnText}>Continue</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
            <Text style={styles.skipText}>Skip for now</Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:               { flex: 1, backgroundColor: Colors.paper },
  flex:               { flex: 1 },
  container:          { padding: Spacing.lg, paddingBottom: Spacing.xl },
  progress:           { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md },
  progressDot:        { width: 10, height: 10, borderRadius: Radius.full, backgroundColor: Colors.border },
  progressDotDone:    { backgroundColor: Colors.sage },
  progressDotActive:  { backgroundColor: Colors.sageLight, width: 12, height: 12 },
  progressLine:       { flex: 1, height: 1, backgroundColor: Colors.border, marginHorizontal: 4 },
  step:               { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.sage, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm },
  title:              { fontFamily: FontFamily.display, fontSize: FontSize['2xl'], color: Colors.slate, marginBottom: Spacing.sm },
  subtitle:           { fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slateM, lineHeight: 22, marginBottom: Spacing.lg },
  preview:            { marginBottom: Spacing.lg },
  previewLabel:       { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.slateL, textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: Spacing.sm },
  previewCard:        { backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.lg, borderWidth: 0.5, borderColor: Colors.border },
  previewGreeting:    { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.sage, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 },
  previewName:        { fontFamily: FontFamily.display, fontSize: 28, color: Colors.slate, marginBottom: Spacing.sm },
  previewPill:        { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.sageUltra, borderRadius: Radius.full, paddingVertical: 5, paddingHorizontal: 10, alignSelf: 'flex-start' },
  previewDot:         { width: 6, height: 6, borderRadius: Radius.full, backgroundColor: Colors.sageLight },
  previewPillText:    { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.sage },
  input:              { backgroundColor: Colors.white, borderRadius: Radius.sm, borderWidth: 0.5, borderColor: Colors.border, padding: Spacing.md, fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slate, marginBottom: Spacing.md },
  btn:                { backgroundColor: Colors.sage, borderRadius: Radius.sm, padding: Spacing.md, alignItems: 'center', marginBottom: Spacing.sm },
  btnDisabled:        { opacity: 0.5 },
  btnText:            { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.white },
  skipBtn:            { padding: Spacing.sm, alignItems: 'center' },
  skipText:           { fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slateL },
})

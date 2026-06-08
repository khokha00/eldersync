// src/app/(auth)/invite-members.tsx
// Step 3 of onboarding — share the invite code with family members.
// Shows the group's invite code with a share button.

import { useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  Share, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useAuthStore } from '@/stores/authStore'
import { Colors, FontFamily, FontSize, Spacing, Radius } from '@/constants/theme'

export default function InviteMembersScreen() {
  const { group } = useAuthStore()
  const [copied, setCopied] = useState(false)

  const inviteCode = group?.invite_code ?? '--------'

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join our family on ElderSync!\n\nUse invite code: ${inviteCode}\n\nDownload ElderSync and enter this code to join our family group.`,
        title: 'Join ElderSync',
      })
    } catch {
      Alert.alert('Could not open share sheet')
    }
  }

  const handleDone = () => {
    router.replace('/(family)/feed')
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        {/* Progress */}
        <View style={styles.progress}>
          <View style={[styles.progressDot, styles.progressDotDone]} />
          <View style={[styles.progressLine, styles.progressLineDone]} />
          <View style={[styles.progressDot, styles.progressDotDone]} />
          <View style={[styles.progressLine, styles.progressLineDone]} />
          <View style={[styles.progressDot, styles.progressDotActive]} />
        </View>

        <Text style={styles.step}>Step 3 of 3</Text>
        <Text style={styles.title}>Invite your family</Text>
        <Text style={styles.subtitle}>
          Share this code with up to 4 family members so they can join your group
        </Text>

        {/* Invite code display */}
        <View style={styles.codeCard}>
          <Text style={styles.codeLabel}>Your invite code</Text>
          <Text style={styles.code}>{inviteCode}</Text>
          <Text style={styles.codeHint}>
            Family members enter this code when they sign up
          </Text>
        </View>

        {/* How it works */}
        <View style={styles.steps}>
          <View style={styles.stepRow}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>1</Text></View>
            <Text style={styles.stepText}>Family member downloads ElderSync</Text>
          </View>
          <View style={styles.stepRow}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>2</Text></View>
            <Text style={styles.stepText}>They sign in with their email</Text>
          </View>
          <View style={styles.stepRow}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>3</Text></View>
            <Text style={styles.stepText}>They tap "Join a family group" and enter the code</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
          <Text style={styles.shareBtnText}>📤  Share invite code</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.doneBtn} onPress={handleDone}>
          <Text style={styles.doneBtnText}>Go to dashboard →</Text>
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:               { flex: 1, backgroundColor: Colors.paper },
  container:          { flex: 1, padding: Spacing.lg },
  progress:           { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md },
  progressDot:        { width: 10, height: 10, borderRadius: Radius.full, backgroundColor: Colors.border },
  progressDotDone:    { backgroundColor: Colors.sage },
  progressDotActive:  { backgroundColor: Colors.sageLight, width: 12, height: 12 },
  progressLine:       { flex: 1, height: 1, backgroundColor: Colors.border, marginHorizontal: 4 },
  progressLineDone:   { backgroundColor: Colors.sage },
  step:               { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.sage, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm },
  title:              { fontFamily: FontFamily.display, fontSize: FontSize['2xl'], color: Colors.slate, marginBottom: Spacing.sm },
  subtitle:           { fontFamily: FontFamily.body, fontSize: FontSize.md, color: Colors.slateM, lineHeight: 22, marginBottom: Spacing.lg },
  codeCard:           { backgroundColor: Colors.sageUltra, borderRadius: Radius.md, padding: Spacing.lg, alignItems: 'center', marginBottom: Spacing.lg, borderWidth: 1, borderColor: Colors.sagePale },
  codeLabel:          { fontFamily: FontFamily.bodyMed, fontSize: FontSize.xs, color: Colors.sage, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm },
  code:               { fontFamily: FontFamily.bodyMed, fontSize: 36, color: Colors.slate, letterSpacing: 6, marginBottom: Spacing.sm },
  codeHint:           { fontFamily: FontFamily.body, fontSize: FontSize.sm, color: Colors.slateM, textAlign: 'center' },
  steps:              { marginBottom: Spacing.lg },
  stepRow:            { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  stepNum:            { width: 26, height: 26, borderRadius: Radius.full, backgroundColor: Colors.sagePale, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepNumText:        { fontFamily: FontFamily.bodyMed, fontSize: FontSize.sm, color: Colors.sage },
  stepText:           { fontFamily: FontFamily.body, fontSize: FontSize.base, color: Colors.slateM, flex: 1, lineHeight: 20 },
  shareBtn:           { backgroundColor: Colors.sage, borderRadius: Radius.sm, padding: Spacing.md, alignItems: 'center', marginBottom: Spacing.sm },
  shareBtnText:       { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.white },
  doneBtn:            { padding: Spacing.sm, alignItems: 'center' },
  doneBtnText:        { fontFamily: FontFamily.bodyMed, fontSize: FontSize.md, color: Colors.sage },
})

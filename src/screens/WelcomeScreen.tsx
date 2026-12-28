import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import ScreenContainer from '@/components/ScreenContainer';
import PrimaryButton from '@/components/PrimaryButton';
import { useTheme } from '@/context/ThemeContext';
import colors from '@/constants/colors';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const featureItems: readonly { icon: IconName; title: string; subtitle: string }[] = [
  { icon: 'calendar-check', title: 'Plan', subtitle: 'Schedule tasks' },
  { icon: 'checkbox-marked-circle', title: 'Track', subtitle: 'Stay on target' },
  { icon: 'chart-line', title: 'Progress', subtitle: 'See your growth' },
];

export default function WelcomeScreen() {
  const { palette } = useTheme();
  return (
    <ScreenContainer style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.brand}>
          <View style={styles.logoMark}>
            <MaterialCommunityIcons name="school" size={27} color="#FFFFFF" />
          </View>
          <View>
            <Text style={[styles.logoText, { color: palette.text }]}>Study<Text style={[styles.blue, { color: palette.primary }]}>Track</Text></Text>
            <Text style={[styles.tagline, { color: palette.muted }]}>Plan today. Achieve tomorrow.</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.decorativeTop}>
            <View style={styles.decorativeDot} />
            <View style={[styles.decorativeDot, styles.decorativeDotSmall]} />
          </View>
          <View style={styles.heroIcon}>
            <MaterialCommunityIcons name="notebook-outline" size={62} color="#FFFFFF" />
          </View>
          <Text style={styles.heroTitle}>Make every study session count.</Text>
        </View>

        <View style={styles.intro}>
          <Text style={[styles.heading, { color: palette.text }]}>Your study journey starts here</Text>
          <Text style={[styles.description, { color: palette.muted }]}>
            Organize assignments, prepare for exams, and keep all of your study goals in one place.
          </Text>

          <View style={styles.features}>
            {featureItems.map(item => (
              <View key={item.title} style={[styles.feature, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                <View style={[styles.featureIcon, { backgroundColor: palette.lightBlue }]}>
                  <MaterialCommunityIcons name={item.icon} size={19} color={palette.primary} />
                </View>
                <Text style={[styles.featureTitle, { color: palette.text }]}>{item.title}</Text>
                <Text style={[styles.featureSubtitle, { color: palette.muted }]}>{item.subtitle}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.bottom}>
          <PrimaryButton title="Get Started" onPress={() => router.push('/register')} />

          <View style={styles.linkRow}>
            <Text style={[styles.signin, { color: palette.text }]}>Already have an account?</Text>
            <Link href="/login" asChild>
              <Pressable accessibilityRole="button" hitSlop={8}>
                <Text style={[styles.link, { color: palette.primary }]}>Sign In</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 12,
    paddingBottom: 16,
  },
  scrollContent: { flexGrow: 1 },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 4,
  },
  logoMark: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.text,
  },
  blue: {
    color: colors.primary,
  },
  tagline: {
    color: colors.muted,
    fontSize: 9,
    marginTop: 1,
  },
  hero: {
    height: 180,
    backgroundColor: colors.primary,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    overflow: 'hidden',
  },
  decorativeTop: {
    position: 'absolute',
    top: 18,
    right: 18,
    flexDirection: 'row',
    gap: 6,
  },
  decorativeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF', opacity: 0.75 },
  decorativeDotSmall: { width: 5, height: 5, marginTop: 2, opacity: 0.5 },
  heroIcon: {
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 9,
  },
  intro: {
    alignItems: 'center',
    paddingHorizontal: 10,
    marginTop: 20,
  },
  heading: {
    color: colors.text,
    fontSize: 23,
    fontWeight: '900',
    textAlign: 'center',
  },
  description: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 8,
  },
  features: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: 8,
    marginTop: 16,
  },
  feature: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  featureIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: { color: colors.text, fontSize: 10, fontWeight: '800', marginTop: 6 },
  featureSubtitle: { color: colors.muted, fontSize: 8, marginTop: 2, textAlign: 'center' },
  bottom: {
    gap: 13,
    marginTop: 22,
  },
  signin: {
    textAlign: 'center',
    fontSize: 11,
    color: colors.text,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  link: {
    color: colors.primary,
    fontWeight: '800',
  },
});

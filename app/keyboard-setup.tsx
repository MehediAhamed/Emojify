import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Linking,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

type OSTab = 'ios' | 'android';

export default function KeyboardSetupScreen() {
  const [activeTab, setActiveTab] = useState<OSTab>(
    Platform.OS === 'ios' ? 'ios' : 'android'
  );

  return (
    <LinearGradient colors={['#0F0F1A', '#1A1A2E']} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Add to Keyboard</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroEmoji}>⌨️</Text>
          <Text style={styles.heroTitle}>Use Your Emojis Everywhere</Text>
          <Text style={styles.heroSubtitle}>
            Follow the steps below to add your personal emoji stickers to your
            keyboard or messaging apps.
          </Text>
        </View>

        {/* OS Tab Selector */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'ios' && styles.tabActive]}
            onPress={() => setActiveTab('ios')}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'ios' && styles.tabTextActive,
              ]}
            >
               iOS
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'android' && styles.tabActive]}
            onPress={() => setActiveTab('android')}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'android' && styles.tabTextActive,
              ]}
            >
              🤖 Android
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'ios' ? <IOSInstructions /> : <AndroidInstructions />}

        {/* General tips */}
        <View style={styles.tipsSection}>
          <Text style={styles.tipsSectionTitle}>⚡ Quick Tips</Text>
          <TipCard
            emoji="📱"
            title="iMessage Stickers (iOS 16+)"
            description="Long-press any image in Messages → Tap 'Add Sticker' to instantly create a sticker from it."
          />
          <TipCard
            emoji="🔗"
            title="Share Directly"
            description="Open your emoji pack, tap any sticker, and share it directly into any chat app."
          />
          <TipCard
            emoji="📋"
            title="Copy & Paste"
            description="Tap any emoji sticker to copy it, then paste it anywhere you can share images."
          />
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

function IOSInstructions() {
  return (
    <View style={styles.instructionsContainer}>
      <Text style={styles.instructionsTitle}>Method 1: iMessage Stickers</Text>
      <Step
        number={1}
        title='Go back and tap "Save All"'
        description="Save your emoji pack to your Photos library first."
      />
      <Step
        number={2}
        title="Open Messages"
        description='Open iMessage and start or open a conversation. Tap the "+" button.'
      />
      <Step
        number={3}
        title="Tap Stickers"
        description='Select "Stickers" from the menu. Tap the "+" icon to add from your Photos.'
      />
      <Step
        number={4}
        title="Select Your Emojis"
        description="Browse to your saved emoji stickers in Photos and add them. They now appear in your sticker library!"
      />

      <View style={styles.divider} />

      <Text style={styles.instructionsTitle}>Method 2: Photos App Stickers</Text>
      <Step
        number={1}
        title="Open Photos"
        description="Find a saved emoji sticker in your Photos app."
      />
      <Step
        number={2}
        title="Long-press the image"
        description='Tap and hold the image until a menu appears. Select "Add Sticker".'
      />
      <Step
        number={3}
        title="Done!"
        description='Your sticker appears in the sticker picker in Messages, Mail, and any app that supports iOS 17+ stickers.'
      />

      <View style={styles.divider} />

      <Text style={styles.instructionsTitle}>Method 3: WhatsApp Stickers</Text>
      <Step
        number={1}
        title="Save emojis to Photos"
        description="Make sure your emoji stickers are saved to your Photos library."
      />
      <Step
        number={2}
        title="Use a Sticker Maker App"
        description="Download a WhatsApp sticker creator app from the App Store (e.g. 'Sticker Maker Studio')."
      />
      <Step
        number={3}
        title="Import & Send"
        description="Import your emoji images, create a sticker pack, and send to WhatsApp keyboard."
      />
    </View>
  );
}

function AndroidInstructions() {
  return (
    <View style={styles.instructionsContainer}>
      <Text style={styles.instructionsTitle}>Method 1: WhatsApp Stickers</Text>
      <Step
        number={1}
        title='Tap "Save All" to save your emojis'
        description="Save your entire emoji pack to your Gallery first."
      />
      <Step
        number={2}
        title="Install 'Personal Stickers for WA'"
        description="Download this free app from the Google Play Store."
      />
      <Step
        number={3}
        title="Import your emoji images"
        description="Open the app, create a new sticker pack, and import your saved emoji images."
      />
      <Step
        number={4}
        title="Add to WhatsApp"
        description="Tap 'Add to WhatsApp' in the app. Your emoji pack now appears in WhatsApp sticker keyboard!"
      />

      <View style={styles.divider} />

      <Text style={styles.instructionsTitle}>Method 2: Gboard GIFs & Stickers</Text>
      <Step
        number={1}
        title="Save emojis to Gallery"
        description="Save your generated emoji stickers to your device gallery."
      />
      <Step
        number={2}
        title="Open any chat"
        description="Open Gboard in any messaging app and tap the Emoji or Sticker button."
      />
      <Step
        number={3}
        title="Share via Image Picker"
        description="Tap the image icon (📎) in most chat apps to directly select and send your emoji from the gallery."
      />

      <View style={styles.divider} />

      <Text style={styles.instructionsTitle}>Method 3: Samsung Emoji (One UI)</Text>
      <Step
        number={1}
        title="Open Samsung Keyboard"
        description="In any text field, open the Samsung Keyboard."
      />
      <Step
        number={2}
        title="Tap the Sticker icon"
        description='Tap the sticker/emoji icon and select "My Stickers".'
      />
      <Step
        number={3}
        title="Add from Gallery"
        description='Tap "+" to add images from your Gallery as custom stickers.'
      />
    </View>
  );
}

function Step({
  number,
  title,
  description,
}: {
  number: number;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.step}>
      <LinearGradient
        colors={['#A855F7', '#EC4899']}
        style={styles.stepNumber}
      >
        <Text style={styles.stepNumberText}>{number}</Text>
      </LinearGradient>
      <View style={styles.stepContent}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepDescription}>{description}</Text>
      </View>
    </View>
  );
}

function TipCard({
  emoji,
  title,
  description,
}: {
  emoji: string;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.tipCard}>
      <Text style={styles.tipCardEmoji}>{emoji}</Text>
      <View style={styles.tipCardContent}>
        <Text style={styles.tipCardTitle}>{title}</Text>
        <Text style={styles.tipCardDescription}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    paddingBottom: 56,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  hero: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingBottom: 32,
  },
  heroEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    lineHeight: 23,
  },
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 28,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#A855F7',
  },
  tabText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 15,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  instructionsContainer: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  instructionsTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  step: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 14,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 2,
  },
  stepNumberText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  stepDescription: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 13,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 24,
  },
  tipsSection: {
    paddingHorizontal: 20,
  },
  tipsSectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    gap: 14,
  },
  tipCardEmoji: {
    fontSize: 28,
  },
  tipCardContent: {
    flex: 1,
  },
  tipCardTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  tipCardDescription: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 13,
    lineHeight: 20,
  },
});

import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
  Image,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { usePackStore } from '../store/packStore';
import { vlmRunService } from '../services/vlmrun';
import { EMOJI_EXPRESSIONS } from '../constants/expressions';
import * as FileSystem from 'expo-file-system/legacy';

// Camera is native-only
type CameraType = 'front' | 'back';
const { CameraView, useCameraPermissions } =
  Platform.OS !== 'web'
    ? // eslint-disable-next-line @typescript-eslint/no-var-requires
      (require('expo-camera') as typeof import('expo-camera'))
    : { CameraView: null as any, useCameraPermissions: () => [null, async () => ({ granted: false })] as any };

const { width, height } = Dimensions.get('window');

export default function CameraScreen() {
  if (Platform.OS === 'web') {
    return (
      <LinearGradient colors={['#0F0F1A', '#1A1A2E']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <Text style={{ fontSize: 64, marginBottom: 24 }}>📱</Text>
        <Text style={{ fontSize: 26, fontWeight: '800', color: '#FFFFFF', textAlign: 'center', marginBottom: 12 }}>
          Mobile Only
        </Text>
        <Text style={{ fontSize: 15, color: 'rgba(255,255,255,0.55)', textAlign: 'center', lineHeight: 24 }}>
          EmojiPack requires a phone camera.{'\n'}Scan the QR code with Expo Go on your iOS or Android device.
        </Text>
      </LinearGradient>
    );
  }
  return <NativeCameraScreen />;
}

function NativeCameraScreen() {
  const [facing, setFacing] = useState<CameraType>('front');
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const cameraRef = useRef<any>(null);
  const createPack = usePackStore((s) => s.createPack);
  const updateStickerStatus = usePackStore((s) => s.updateStickerStatus);
  const finalizePack = usePackStore((s) => s.finalizePack);

  const flipCamera = useCallback(() => {
    setFacing((prev) => (prev === 'back' ? 'front' : 'back'));
  }, []);

  const handleCapture = useCallback(async () => {
    if (!cameraRef.current || isCapturing) return;
    setIsCapturing(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        base64: false,
        skipProcessing: false,
      });

      if (!photo?.uri) {
        Alert.alert('Error', 'Failed to capture photo. Please try again.');
        return;
      }

      // Create a pack and navigate to generating screen
      const pack = createPack(photo.uri);
      router.push({ pathname: '/generating', params: { packId: pack.id } });

      // Start generating emojis in the background
      generateEmojiPack(pack.id, photo.uri);
    } catch (err) {
      Alert.alert('Error', 'Could not take photo. Please try again.');
      console.error(err);
    } finally {
      setIsCapturing(false);
    }
  }, [isCapturing, createPack]);

  const generateEmojiPack = async (packId: string, photoUri: string) => {
    const outputDir = `${FileSystem.documentDirectory}packs/${packId}/`;
    await FileSystem.makeDirectoryAsync(outputDir, { intermediates: true });

    for (const expression of EMOJI_EXPRESSIONS) {
      updateStickerStatus(packId, expression.id, 'generating');
      try {
        const uri = await vlmRunService.generateEmojiSticker(
          photoUri,
          expression,
          outputDir
        );
        updateStickerStatus(packId, expression.id, 'done', uri);
      } catch (err) {
        console.error(`Failed to generate ${expression.id}:`, err);
        updateStickerStatus(packId, expression.id, 'error');
      }
    }

    finalizePack(packId);
  };

  if (!permission) {
    return (
      <LinearGradient colors={['#0F0F1A', '#1A1A2E']} style={styles.container}>
        <Text style={styles.permissionText}>Checking camera permissions...</Text>
      </LinearGradient>
    );
  }

  if (!permission.granted) {
    return (
      <LinearGradient colors={['#0F0F1A', '#1A1A2E']} style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionEmoji}>📸</Text>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionSubtitle}>
            EmojiPack needs camera access to take your selfie and create a
            personalized emoji pack.
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={requestPermission}
          >
            <LinearGradient
              colors={['#A855F7', '#EC4899']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.permissionButtonGradient}
            >
              <Text style={styles.permissionButtonText}>Grant Access</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  return (
    <View style={styles.container}>
      {/* Camera */}
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
      />

      {/* Top gradient overlay */}
      <LinearGradient
        colors={['rgba(15,15,26,0.85)', 'transparent']}
        style={styles.topOverlay}
        pointerEvents="none"
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => router.push('/gallery')}
        >
          <Text style={styles.headerButtonText}>My Packs</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>EmojiPack</Text>
        <TouchableOpacity style={styles.headerButton} onPress={flipCamera}>
          <Text style={styles.headerButtonIcon}>🔄</Text>
        </TouchableOpacity>
      </View>

      {/* Face guide circle */}
      <View style={styles.guideContainer} pointerEvents="none">
        <View style={styles.guideCircle} />
        <Text style={styles.guideText}>Position your face here</Text>
      </View>

      {/* Bottom controls */}
      <LinearGradient
        colors={['transparent', 'rgba(15,15,26,0.95)']}
        style={styles.bottomOverlay}
        pointerEvents="none"
      />
      <View style={styles.bottomControls}>
        <TouchableOpacity
          style={styles.galleryThumb}
          onPress={() => router.push('/gallery')}
        >
          <Text style={styles.galleryThumbIcon}>🗂</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.captureButton, isCapturing && styles.captureButtonActive]}
          onPress={handleCapture}
          disabled={isCapturing}
        >
          <LinearGradient
            colors={
              isCapturing ? ['#666', '#999'] : ['#A855F7', '#EC4899']
            }
            style={styles.captureButtonInner}
          >
            <Text style={styles.captureIcon}>
              {isCapturing ? '⏳' : '📸'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.flipButtonBottom}
          onPress={flipCamera}
        >
          <Text style={styles.flipButtonIcon}>
            {facing === 'front' ? '🤳' : '📷'}
          </Text>
          <Text style={styles.flipButtonLabel}>
            {facing === 'front' ? 'Front' : 'Back'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 140,
    zIndex: 10,
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 200,
    zIndex: 10,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 16,
    zIndex: 20,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  headerButton: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    minWidth: 70,
    alignItems: 'center',
  },
  headerButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  headerButtonIcon: {
    fontSize: 20,
  },
  guideContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  guideCircle: {
    width: width * 0.72,
    height: width * 0.72,
    borderRadius: width * 0.36,
    borderWidth: 2,
    borderColor: 'rgba(168,85,247,0.6)',
    borderStyle: 'dashed',
  },
  guideText: {
    marginTop: 16,
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    fontWeight: '500',
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: 48,
    paddingHorizontal: 32,
    zIndex: 20,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.3)',
    overflow: 'hidden',
  },
  captureButtonActive: {
    borderColor: 'rgba(255,255,255,0.5)',
    opacity: 0.8,
  },
  captureButtonInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureIcon: {
    fontSize: 32,
  },
  galleryThumb: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryThumbIcon: {
    fontSize: 24,
  },
  flipButtonBottom: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flipButtonIcon: {
    fontSize: 20,
  },
  flipButtonLabel: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '600',
    marginTop: 1,
  },
  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  permissionEmoji: {
    fontSize: 80,
    marginBottom: 24,
  },
  permissionTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionSubtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  permissionButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  permissionButtonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 48,
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  permissionText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    textAlign: 'center',
  },
});

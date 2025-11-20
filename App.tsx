import { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import { StatusBar } from 'expo-status-bar';

export default function App() {
  const [faceRegistered, setFaceRegistered] = useState(false);
  const [registeredImage, setRegisteredImage] = useState(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [mode, setMode] = useState('menu'); // 'menu' | 'register' | 'login'
  const cameraRef = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={{ color: '#fff', marginBottom: 10 }}>Permissão para usar a câmera</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Permitir câmera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleCapture = async () => {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.6 });

    // Reduz e simplifica imagem para comparação
    const resized = await ImageManipulator.manipulateAsync(
      photo.uri,
      [{ resize: { width: 100, height: 100 } }],
      { base64: true }
    );

    if (mode === 'register') {
      setRegisteredImage(resized.base64);
      setFaceRegistered(true);
      setMode('menu');
      Alert.alert('Cadastro facial', 'Rosto cadastrado com sucesso!');
    } else if (mode === 'login') {
      if (!registeredImage) {
        Alert.alert('Erro', 'Nenhum rosto cadastrado ainda.');
        setMode('menu');
        return;
      }

      const similarity = await compareImages(registeredImage, resized.base64);
      if (similarity >= 0.8) {
        Alert.alert('Sucesso', `Autenticação bem-sucedida! (Similaridade: ${(similarity * 100).toFixed(1)}%)`);
      } else {
        Alert.alert('Falha', `Rosto não reconhecido. Similaridade: ${(similarity * 100).toFixed(1)}%`);
      }
      setMode('menu');
    }
  };

  /**
   * Compara duas imagens base64 calculando uma "assinatura visual" 10x10 (tons de cinza)
   */
  const compareImages = async (imgBase1, imgBase2) => {
    try {
      // Converte cada imagem para uma grade 10x10 pixels
      const img1 = await ImageManipulator.manipulateAsync(`data:image/jpg;base64,${imgBase1}`, [
        { resize: { width: 10, height: 10 } }
      ]);
      const img2 = await ImageManipulator.manipulateAsync(`data:image/jpg;base64,${imgBase2}`, [
        { resize: { width: 10, height: 10 } }
      ]);

      // Extrai os bytes das imagens pequenas
      const bytes1 = await fetch(img1.uri).then(res => res.arrayBuffer());
      const bytes2 = await fetch(img2.uri).then(res => res.arrayBuffer());

      const arr1 = new Uint8Array(bytes1);
      const arr2 = new Uint8Array(bytes2);

      const len = Math.min(arr1.length, arr2.length);
      let diffSum = 0;

      for (let i = 0; i < len; i++) {
        diffSum += Math.abs(arr1[i] - arr2[i]);
      }

      const maxDiff = 255 * len;
      const similarity = 1 - diffSum / maxDiff;
      return similarity;
    } catch (e) {
      console.log('Erro ao comparar imagens:', e);
      return 0;
    }
  };

  if (mode === 'register' || mode === 'login') {
    return (
      <View style={styles.container}>
        <CameraView
          style={styles.camera}
          facing="front"
          ref={cameraRef}
          onCameraReady={() => setCameraReady(true)}
        />
        <TouchableOpacity
          style={styles.captureButton}
          onPress={handleCapture}
          disabled={!cameraReady}
        >
          <Text style={styles.captureText}>📸 Capturar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Menu principal
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Motorista Amigo</Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => setMode('login')}
        disabled={!faceRegistered}
      >
        <Text style={styles.buttonText}>
          {faceRegistered ? 'Entrar com Reconhecimento Facial' : 'Cadastre o rosto primeiro'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={() => setMode('register')}>
        <Text style={styles.buttonText}>Cadastrar Rosto</Text>
      </TouchableOpacity>

      {registeredImage && (
        <Image
          source={{ uri: 'data:image/png;base64,' + registeredImage }}
          style={styles.preview}
        />
      )}

      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a237e',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20
  },
  title: {
    fontSize: 26,
    color: '#ffd700',
    marginBottom: 30,
    fontWeight: 'bold',
    textAlign: 'center'
  },
  button: {
    width: 250,
    height: 45,
    backgroundColor: '#ffd700',
    borderRadius: 8,
    marginBottom: 15,
    justifyContent: 'center',
    alignItems: 'center'
  },
  buttonText: {
    fontSize: 16,
    color: '#1a237e',
    fontWeight: 'bold',
    textAlign: 'center'
  },
  camera: {
    width: '100%',
    height: '80%',
    borderRadius: 20
  },
  captureButton: {
    backgroundColor: '#ffd700',
    padding: 15,
    borderRadius: 10,
    position: 'absolute',
    bottom: 50
  },
  captureText: {
    color: '#1a237e',
    fontWeight: 'bold',
    fontSize: 18
  },
  preview: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginTop: 20
  }
});








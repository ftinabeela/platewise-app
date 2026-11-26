import { View, Text, TouchableOpacity, StyleSheet, Image, Alert } from 'react-native'
import React, {useRef, useState} from 'react'
import {Ionicons} from "@expo/vector-icons"
import { CameraView, useCameraPermissions } from 'expo-camera'
import Slider from '@react-native-community/slider'
import {router} from "expo-router"

export default function scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<"back" | "front">("back")
  const [zoom, setZoom] = useState(0) 
  const [lastPhotoUri, setLastPhotouri] = useState<String | null>(null)
  const [isCapturing, setIsCapturing] = useState(false)
  const cameraRef = useRef<CameraView>(null)

  //Permission not yet determined
  if (!permission){
    return <View style={styles.container}/>

  }

  //Permission denied - need to ask again
  if(!permission.granted){
     return (
       <View style={styles.permissionContainer}>
         <Text style={styles.permissionText}>Platewise needs camera access to scan your meals.</Text>
         <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>
            Grant Permission
          </Text>
         </TouchableOpacity>
       </View>
     );
  }

  const toggleFacing = () => {
    setFacing((prev) => (prev === "back" ? "front" : "back"))
  }

  // const takePicture = async () => {
  //   if (!cameraRef.current || isCapturing) return

  //   try{
  //     setIsCapturing(true)
  //     const photo = await cameraRef.current.takePictureAsync({
  //       quality: 1,
  //       base64: false
  //     })

  //     if (photo?.uri){
  //       setLastPhotoUri(photo.uri)
  //       await saveMealScan(photo.uri)
  //     }
  //   } catch (error){
  //     console.error("Failed to capture photo:", error)
  //     Alert.alert("Error", "Couldn't take the picture. Try again.")

  //   } finally {
  //     setIsCapturing(false)
  //   }
  // }

  // === Plug the real databse here ===
  const saveMealScan = async (uri: string) => {
    try{
      // Simulate saving the meal scan to the database
      // Example structure — replace with your actual backend call.
      // Option A: Firebase Storage + Firestore
      // Option B: Supabase Storage + table insert
      // Option C: Your own API endpoint (multipart/form-data upload)
      //
      // const formData = new FormData();
      // formData.append("image", { uri, name: "meal.jpg", type: "image/jpeg" } as any);
      // await fetch("https://your-api.com/scans", { method: "POST", body: formData });
      
      console.log("Photo saved successfully:", uri)

      // Once saved, navigate to a results/detail screen
      // router.push({ pathname: "/scan-result", params: { uri } });
    } catch (error){
      console.error("Failed to save meal scan:", error)
      Alert.alert("Save failed", "Couldn't save the meal scan. Please try again.")
    }
  }

  return (
    <View>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        zoom={zoom}
      >
        {/*Top Bar */}
        <View>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#ffff" />
          </TouchableOpacity>
          <Text>Scanner</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Scan frame with corner brackets*/}
        <View>
          <View>

          </View>
        </View>










      </CameraView>
    </View>
  );
 
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000"
  },
   camera: {flex: 1},

   permissionContainer:{
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
    backgroundColor: "#f8dddd"
   },

   permissionText: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 20,
    color: "#333"
   },

   permissionButton:{
    backgroundColor: "#aec5af",
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 30
   },

   permissionButtonText:{
    color: "#fff",
    fontWeight: "600",
   }
})
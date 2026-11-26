import { StyleSheet, Text, View, TouchableOpacity } from 'react-native'
import React from 'react'
import { Ionicons } from "@expo/vector-icons"
import { title } from 'node:process'

export default function Header() {
  return (
    <View style={styles.wrapper}>
        <TouchableOpacity onPress={() => {/*open menu later*/}}>
            <Ionicons name='menu-outline' size={26} color="#333"/>
        </TouchableOpacity>


      <Text style={styles.title}>PlateWise</Text>

      <View style={styles.rightIcons}>
        <TouchableOpacity onPress={() => {/*go to notification*/}}>
            <Ionicons name='notifications-outline' size={24} color="#333"/>
        </TouchableOpacity>
        {/* <TouchableOpacity onPress={() => {}}>
            <Ionicons name='person-circle-outline' size={26} color="#333"/>
        </TouchableOpacity>*/}
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
    wrapper: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingTop: 45,
        paddingBottom: 15,
        backgroundColor: '#fcfcfc'

    },
    title: {
        fontSize: 18,
        fontWeight: 700,
        color: "#252525",
        
    },
    rightIcons: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    }
})
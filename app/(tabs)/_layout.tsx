import React from 'react'
import { Tabs } from 'expo-router'
import CustomTabBar from '../../components/customTabBar'
import Header from '../../components/Header'

const TabLayout = () => {
  return (
    <Tabs
    tabBar={(props) => <CustomTabBar {...props} />} screenOptions ={{ header : () => <Header />, headerTitleAlign: 'center'}}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="favorite" />
      <Tabs.Screen name="scan" options={{headerShown: false}}/>
      <Tabs.Screen name="chat" />
      <Tabs.Screen name="profile" />   
    </Tabs>
  )
}

export default TabLayout
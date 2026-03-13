import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { colors, fontSize } from '../config/theme';

// Auth Screens
import LoginScreen from '../screens/auth/LoginScreen';
import SignUpScreen from '../screens/auth/SignUpScreen';
import SetupBusinessScreen from '../screens/auth/SetupBusinessScreen';
import AcceptInvitationScreen from '../screens/auth/AcceptInvitationScreen';

// Cellar Screens
import CellarScreen from '../screens/cellar/CellarScreen';
import ProductDetailScreen from '../screens/cellar/ProductDetailScreen';
import AddProductScreen from '../screens/cellar/AddProductScreen';

// Check In/Out Screens
import CheckInOutScreen from '../screens/checkinout/CheckInOutScreen';

// Inventory Screens
import InventoryScreen from '../screens/inventory/InventoryScreen';
import NewSessionScreen from '../screens/inventory/NewSessionScreen';
import SessionDetailScreen from '../screens/inventory/SessionDetailScreen';
import LocationCountScreen from '../screens/inventory/LocationCountScreen';
import SessionReportScreen from '../screens/inventory/SessionReportScreen';

// Settings Screens
import SettingsScreen from '../screens/settings/SettingsScreen';
import ManageUsersScreen from '../screens/settings/ManageUsersScreen';
import ManageLocationsScreen from '../screens/settings/ManageLocationsScreen';
import MovementHistoryScreen from '../screens/settings/MovementHistoryScreen';
import SubscriptionScreen from '../screens/settings/SubscriptionScreen';

const AuthStack = createNativeStackNavigator();
const CellarStack = createNativeStackNavigator();
const CheckInOutStack = createNativeStackNavigator();
const InventoryStack = createNativeStackNavigator();
const SettingsStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const screenOptions = {
  headerStyle: { backgroundColor: colors.white },
  headerTintColor: colors.text,
  headerTitleStyle: { fontWeight: '600' as const },
  headerShadowVisible: false,
};

function CellarNavigator() {
  return (
    <CellarStack.Navigator screenOptions={screenOptions}>
      <CellarStack.Screen name="CellarHome" component={CellarScreen} options={{ title: 'Cellar' }} />
      <CellarStack.Screen
        name="ProductDetail"
        component={ProductDetailScreen}
        options={{ title: 'Product Details' }}
      />
      <CellarStack.Screen
        name="AddProduct"
        component={AddProductScreen}
        options={{ title: 'Add Product' }}
      />
    </CellarStack.Navigator>
  );
}

function CheckInOutNavigator() {
  return (
    <CheckInOutStack.Navigator screenOptions={screenOptions}>
      <CheckInOutStack.Screen
        name="CheckInOutHome"
        component={CheckInOutScreen}
        options={{ title: 'Check In/Out' }}
      />
    </CheckInOutStack.Navigator>
  );
}

function InventoryNavigator() {
  return (
    <InventoryStack.Navigator screenOptions={screenOptions}>
      <InventoryStack.Screen
        name="InventoryHome"
        component={InventoryScreen}
        options={{ title: 'Inventory' }}
      />
      <InventoryStack.Screen
        name="NewSession"
        component={NewSessionScreen}
        options={{ title: 'New Session' }}
      />
      <InventoryStack.Screen
        name="SessionDetail"
        component={SessionDetailScreen}
        options={{ title: 'Session' }}
      />
      <InventoryStack.Screen
        name="LocationCount"
        component={LocationCountScreen}
        options={{ title: 'Count' }}
      />
      <InventoryStack.Screen
        name="SessionReport"
        component={SessionReportScreen}
        options={{ title: 'Report' }}
      />
    </InventoryStack.Navigator>
  );
}

function SettingsNavigator() {
  return (
    <SettingsStack.Navigator screenOptions={screenOptions}>
      <SettingsStack.Screen
        name="SettingsHome"
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />
      <SettingsStack.Screen
        name="ManageUsers"
        component={ManageUsersScreen}
        options={{ title: 'Team' }}
      />
      <SettingsStack.Screen
        name="ManageLocations"
        component={ManageLocationsScreen}
        options={{ title: 'Locations' }}
      />
      <SettingsStack.Screen
        name="MovementHistory"
        component={MovementHistoryScreen}
        options={{ title: 'Movement History' }}
      />
      <SettingsStack.Screen
        name="SubscriptionManagement"
        component={SubscriptionScreen}
        options={{ title: 'Subscription' }}
      />
    </SettingsStack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'help-circle';
          switch (route.name) {
            case 'Cellar':
              iconName = focused ? 'wine' : 'wine-outline';
              break;
            case 'CheckInOut':
              iconName = focused ? 'swap-horizontal' : 'swap-horizontal-outline';
              break;
            case 'Inventory':
              iconName = focused ? 'clipboard' : 'clipboard-outline';
              break;
            case 'Settings':
              iconName = focused ? 'settings' : 'settings-outline';
              break;
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textLight,
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          paddingBottom: 4,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: fontSize.xs,
          fontWeight: '600',
        },
      })}
    >
      <Tab.Screen name="Cellar" component={CellarNavigator} />
      <Tab.Screen
        name="CheckInOut"
        component={CheckInOutNavigator}
        options={{ title: 'Check In/Out' }}
      />
      <Tab.Screen name="Inventory" component={InventoryNavigator} />
      <Tab.Screen name="Settings" component={SettingsNavigator} />
    </Tab.Navigator>
  );
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ ...screenOptions, headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="SignUp" component={SignUpScreen} />
      <AuthStack.Screen name="SetupBusiness" component={SetupBusinessScreen} />
      <AuthStack.Screen name="AcceptInvitation" component={AcceptInvitationScreen} />
    </AuthStack.Navigator>
  );
}

export default function AppNavigator() {
  const { session, user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {session && user ? <MainTabs /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import DashboardScreen from '../screens/DashboardScreen';
import AnalyzerScreen from '../screens/AnalyzerScreen';
import ThresholdsScreen from '../screens/ThresholdsScreen';
import SensorsScreen from '../screens/SensorsScreen';
import ChatbotScreen from '../screens/ChatbotScreen';
import { colors, fontSizes, fontWeights, spacing } from '../../constants/theme';

const Tab = createBottomTabNavigator();

const TabIcon = ({ icon, label, focused }) => {
  const scale = useSharedValue(focused ? 1.12 : 1);

  React.useEffect(() => {
    scale.value = withSpring(focused ? 1.12 : 1, { damping: 12 });
  }, [focused]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[tabStyles.tab, animStyle]}>
      <Text style={tabStyles.icon}>{icon}</Text>
      <Text style={[tabStyles.label, focused && tabStyles.labelActive]}>{label}</Text>
      {/* Green dot underline for active tab */}
      <View style={[tabStyles.dot, focused && tabStyles.dotActive]} />
    </Animated.View>
  );
};

const tabStyles = StyleSheet.create({
  tab: { alignItems: 'center', paddingTop: 4 },
  icon: { fontSize: 20 },
  label: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: fontWeights.medium,
  },
  labelActive: {
    color: colors.primary,
    fontWeight: fontWeights.bold,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 3,
    backgroundColor: 'transparent',
  },
  dotActive: {
    backgroundColor: colors.primary,
  },
});

const TabNavigator = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarStyle: {
        backgroundColor: colors.surface,
        borderTopColor: colors.border,
        borderTopWidth: 1,
        height: 62,
        paddingBottom: 6,
      },
      tabBarShowLabel: false,
    }}
  >
    <Tab.Screen
      name="Dashboard"
      component={DashboardScreen}
      options={{ tabBarIcon: ({ focused }) => <TabIcon icon="🏠" label="Home" focused={focused} /> }}
    />
    <Tab.Screen
      name="Analyzer"
      component={AnalyzerScreen}
      options={{ tabBarIcon: ({ focused }) => <TabIcon icon="📊" label="Analyzer" focused={focused} /> }}
    />
    <Tab.Screen
      name="Thresholds"
      component={ThresholdsScreen}
      options={{ tabBarIcon: ({ focused }) => <TabIcon icon="🌿" label="Thresholds" focused={focused} /> }}
    />
    <Tab.Screen
      name="Sensors"
      component={SensorsScreen}
      options={{ tabBarIcon: ({ focused }) => <TabIcon icon="🔬" label="Sensors" focused={focused} /> }}
    />
    <Tab.Screen
      name="Chat"
      component={ChatbotScreen}
      options={{ tabBarIcon: ({ focused }) => <TabIcon icon="💬" label="Chat" focused={focused} /> }}
    />
  </Tab.Navigator>
);

export default TabNavigator;

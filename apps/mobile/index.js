import { registerRootComponent } from 'expo';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationBar } from 'expo-navigation-bar';

import App from './App';
import { TimersProvider } from './hooks/useTimers';
import { AuthProvider } from './hooks/useAuth';

const Root = () => (
  <SafeAreaProvider>
    <NavigationBar style="dark" />
    <AuthProvider>
      <TimersProvider>
        <App />
      </TimersProvider>
    </AuthProvider>
  </SafeAreaProvider>
);

// registerRootComponent calls AppRegistry.registerComponent('main', () => Root);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(Root);

// Entry: register the Android home-screen widget handler, then start Expo Router.
import { registerWidgetTaskHandler } from 'react-native-android-widget';
import { widgetTaskHandler } from './src/widget/widget-task-handler';

registerWidgetTaskHandler(widgetTaskHandler);

import 'expo-router/entry';

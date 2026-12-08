'use no memo';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

// Home-screen widget: one tap opens the quick idea box, the other opens the page scanner.
export function QuickCaptureWidget() {
  return (
    <FlexWidget
      style={{ height: 'match_parent', width: 'match_parent', flexDirection: 'row', backgroundColor: '#FBF7EE', borderRadius: 18, padding: 8 }}
    >
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: 'kurip://capture' }}
        style={{ flex: 2, height: 'match_parent', backgroundColor: '#E4572E', borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 6 }}
      >
        <TextWidget text="＋ Idea" style={{ fontSize: 20, color: '#FFFFFF', fontWeight: 'bold' }} />
      </FlexWidget>
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: 'kurip://scan' }}
        style={{ flex: 1, height: 'match_parent', backgroundColor: '#1F2A44', borderRadius: 14, justifyContent: 'center', alignItems: 'center' }}
      >
        <TextWidget text="📷" style={{ fontSize: 22, color: '#FFFFFF' }} />
      </FlexWidget>
    </FlexWidget>
  );
}

import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { QuickCaptureWidget } from './QuickCaptureWidget';

const widgets: Record<string, () => React.JSX.Element> = {
  QuickCapture: () => <QuickCaptureWidget />,
};

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const render = widgets[props.widgetInfo.widgetName];
  if (!render) return;
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      props.renderWidget(render());
      break;
    default:
      break;
  }
}

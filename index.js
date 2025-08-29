/**
 * @format
 */
import "react-native-gesture-handler";
import { AppRegistry } from "react-native";
import App from "./App";
import { name as appName } from "./app.json";
import Root from "./app/src/Root";
import "./app/res/Languages/i18n";
AppRegistry.registerComponent(appName, () => Root);

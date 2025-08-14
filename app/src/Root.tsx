import App from "./App";
import { Component } from "react";
import ThemeContextProvider from "../res/Theme/ThemeContext";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
class Root extends Component {
  render() {
    return (
      <KeyboardProvider>
        <ThemeContextProvider>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <BottomSheetModalProvider>
              <App />
            </BottomSheetModalProvider>
          </GestureHandlerRootView>
        </ThemeContextProvider>
      </KeyboardProvider>
    );
  }
}

export default Root;

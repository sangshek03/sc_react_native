import App from './App';
import { Component } from 'react';
import ThemeContextProvider from '../res/Theme/ThemeContext';
import { KeyboardProvider } from 'react-native-keyboard-controller';

class Root extends Component {
  render() {
    return (
      <KeyboardProvider>
        <ThemeContextProvider>
          <App />
        </ThemeContextProvider>
      </KeyboardProvider>
    );
  }
}

export default Root;

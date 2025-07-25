import {Dimensions, Keyboard, Platform} from 'react-native';
const {width, height} = Dimensions.get('window');

const isLogEnabled: boolean = true;

export const isIOS: boolean = Platform.OS === 'ios';

export const isAndroid: boolean = Platform.OS === 'android';

export const dismissKeyboard = (): void => Keyboard.dismiss();

export const Logger = {
  log: (...args: any[]): void => {
    if (isLogEnabled) console.log(...args);
  },
};

export const phoneWidth: number = width;
export const phoeHeight: number = height;

import {Platform} from 'react-native';
interface IResponse {
  code: number;
  error: string;
  message: string;
  errorStatus?: number;
  _isDeactivated?: number;
}

const responseHandler = (response: IResponse, apiUrl: string) => {
  console.log('error', response, apiUrl);
};

const commonHeader = {
  currentversion: '1.00',
  devicetype: Platform.OS === 'android' ? 'android' : 'ios',
  apptype: 'app',
};

export {responseHandler, commonHeader};

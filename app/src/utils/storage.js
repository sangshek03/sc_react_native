import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Set_Encrypted_AsyncStorage,
  Get_Encrypted_AsyncStorage,
} from 'react-native-encrypted-asyncstorage';
import {Logger} from '../../res/Helper';

export async function _storeData(type, key, data, encryptionKey) {
  if (__DEV__) console.log(type, key, data, encryptionKey);
  try {
    await Set_Encrypted_AsyncStorage(type, key, data, encryptionKey);
  } catch (error) {
    // There was an error on the native side
  }
}

export async function _retrieveData(type, key, encryptionKey, callback) {
  await Get_Encrypted_AsyncStorage(type, key, encryptionKey).then(response => {
    if (__DEV__) console.log(response);
    callback(response);
    return response;
  });
}

export const saveData = async (key, data, msg) => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    if (__DEV__) console.log(error);
  }
};

export const getData = async key => {
  try {
    const value = await AsyncStorage.getItem(key);
    if (value !== null) {
      return JSON.parse(value);
    }
  } catch (error) {}
};

export const removeData = async key => {
  try {
    await AsyncStorage.removeItem(`${key}`);
  } catch (e) {
    Logger.log(`Error in removing ${key} from localstotage.`);
  }
};

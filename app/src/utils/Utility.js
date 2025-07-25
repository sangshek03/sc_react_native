import { Platform, ToastAndroid } from 'react-native';
import Toast from 'react-native-root-toast';
import RNFS from 'react-native-fs';
import { isAndroid, Logger } from '../../res/Helper';
import { PermissionsAndroid } from 'react-native';
export default class Utility {
  static sharedInstance =
    Utility.sharedInstance == null ? new Utility() : Utility.sharedInstance;
  HOC = undefined;

  showToast(message) {
    if (Platform.OS === 'ios') {
      let toast = Toast.show(message, {
        duration: Toast.durations.LONG,
        position: -50,
        shadow: true,
        animation: true,
        hideOnPress: true,
        containerStyle: {
          zIndex: 9999, // Ensure it appears above the modal
        },
        delay: 0,
        onShow: () => {},
        onShown: () => {},
        onHide: () => {},
        onHidden: () => {},
      });
      setTimeout(function () {
        Toast.hide(toast);
      }, 5000);
    } else {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    }
  }

  validateMobileNumber = fieldValue => {
    const regEx = /^\d{7,9}$/;
    if (regEx.test(fieldValue)) {
      return true;
    } else {
      this.showToast('Please enter valid mobile number');
      return false;
    }
  };

  validatePassword = password => {
    const regEx =
      /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[!"#$%&'()*+,-./:;<=>?@\\[\]^_`{|}~]).{8,20}$/;
    if (regEx.test(password)) {
      return true;
    } else {
      this.showToast(
        'Password at least contain 8 characters, a capital alphabet,a lowercase alphabte, a number & a symbol',
      );
      return false;
    }
  };

  validateMobileNumberCode = fieldValue => {
    const regEx = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,9}$/;

    if (regEx.test(fieldValue)) {
      return true;
    } else {
      this.showToast('Please enter valid mobile number');
      return false;
    }
  };

  validateEmptyField = (fieldValue, errorText) => {
    if (fieldValue == '') {
      this.showToast(errorText);
      return false;
    }
    return true;
  };

  validateRegex = (regex, text) => regex.test(text);

  validateEmailAddress = (email, msg) => {
    const regEx =
      /^([A-Za-z0-9\+_\-]+)(\.[a-z0-9\+_\-]+)*@([a-z0-9\-]+\.)+[a-z]{2,3}$/;
    if (!this.validateRegex(regEx, email)) {
      this.showToast(msg);
      return false;
    }
    return true;
  };

  validateNote = fieldValue => {
    const regEx = /^[a-zA-Z ]$/;
    if (regEx.test(fieldValue)) {
      return true;
    } else {
      this.showToast('Please enter valid note');
      return false;
    }
  };

  validateFullName = (fieldValue, msg) => {
    const regEx = /^[a-zA-Z .\-:/]{1,30}$/;
    if (regEx.test(fieldValue)) {
      return true;
    } else {
      this.showToast(msg);
      return false;
    }
  };

  download = async item => {
    try {
      if (!item.image) return;

      // Extract filename from URL
      const url = new URL(item.image);
      const fileName = url.pathname.split('/').pop();
      Logger.log('fileName', fileName);
      if (!fileName) {
        Utility.sharedInstance.showToast('Could not get file name');
        return;
      }

      // Determine file type based on item.type
      let subFolder = 'other';
      
      if (item.type) {
        if (item.type === 'image') {
          subFolder = 'images';
        } else if (item.type === 'video') {
          subFolder = 'videos';
        } else if (item.type === 'audio') {
          subFolder = 'audio';
        } else if (item.type === 'document') {
          subFolder = 'documents';
        }
      }
      const sdkVersion = parseInt(Platform.Version);
      // Request storage permissions for Android
      if (isAndroid) {
        try {
          // Check Android version

          if (sdkVersion >= 33) {
            // For Android 13 (API 33) and above
            const granted = await PermissionsAndroid.requestMultiple([
              PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
              PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
            ]);
            if (
              granted['android.permission.READ_MEDIA_IMAGES'] ===
                PermissionsAndroid.RESULTS.GRANTED &&
              granted['android.permission.READ_MEDIA_VIDEO'] ===
                PermissionsAndroid.RESULTS.GRANTED
              // Check READ_MEDIA_AUDIO if requested
            ) {
              console.log('Media permissions granted');
              // Proceed with downloading
            } else {
              console.log('Media permissions denied');
              Utility.sharedInstance.showToast(
                'Storage permission denied. Please grant storage permissions in app settings to download files',
              );
              return;
              // Handle denied permissions
            }
          } else {
            // For Android below 13
            const granted = await PermissionsAndroid.request(
              'android.permission.READ_EXTERNAL_STORAGE',
              {
                title: 'Storage Permission',
                message: 'HiAstro needs access to your storage to save files',
                buttonNeutral: 'Ask Me Later',
                buttonNegative: 'Cancel',
                buttonPositive: 'OK',
              },
            );

            if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
              Utility.sharedInstance.showToast(
                'Storage permission denied. Please grant storage permissions in app settings to download files',
              );
              return;
            }

            const grantedWrite = await PermissionsAndroid.request(
              'android.permission.WRITE_EXTERNAL_STORAGE',
              {
                title: 'Storage Permission',
                message: 'HiAstro needs access to your storage to save files',
                buttonNeutral: 'Ask Me Later',
                buttonNegative: 'Cancel',
                buttonPositive: 'OK',
              },
            );

            if (grantedWrite !== PermissionsAndroid.RESULTS.GRANTED) {
              Utility.sharedInstance.showToast(
                'Storage permission denied. Please grant storage permissions in app settings to download files',
              );
              return;
            }
          }
        } catch (err) {
          Logger.log('Permission request error:', err);
          Utility.sharedInstance.showToast(
            'Error requesting storage permissions. Please check app settings',
          );
          return;
        }
      }

      // Create HiAstro folder path based on platform
      const hiAstroFolder = Platform.select({
        ios: `${RNFS.DocumentDirectoryPath}/HiAstro`,
        android:
          sdkVersion >= 33
            ? `${RNFS.ExternalDirectoryPath}/HiAstro`
            : `${RNFS.ExternalStorageDirectoryPath}/HiAstro`,
      });

      // Create HiAstro folder and subfolder
      try {
        // Create main folder
        await RNFS.mkdir(hiAstroFolder);

        // Create subfolder
        const subFolderPath = `${hiAstroFolder}/${subFolder}`;
        await RNFS.mkdir(subFolderPath);

        // Download to appropriate subfolder
        const localPath = `${subFolderPath}/${fileName}`;
        Logger.log('Downloading to:', localPath);

        // Download the file
        const result = await RNFS.downloadFile({
          fromUrl: item.image,
          toFile: localPath,
        }).promise;

        if (result.statusCode === 200) {
          // On Android, we need to scan the file to make it visible
          if (isAndroid) {
            await RNFS.scanFile(localPath);
          }
          Utility.sharedInstance.showToast(
            `File downloaded to HiAstro/${subFolder} folder`,
          );
          return;
        } else {
          Utility.sharedInstance.showToast('Failed to download file');
          return;
        }
      } catch (error) {
        Logger.log('Error creating folders or downloading:', error);
        Utility.sharedInstance.showToast(
          'Error creating folders or downloading file',
        );
        return;
      }
    } catch (e) {
      Logger.log('Error in download function:', e);
      Utility.sharedInstance.showToast('Error downloading file');
      return;
    }
  };
}

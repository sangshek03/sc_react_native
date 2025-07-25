import React, { useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
} from 'react-native';
import {
  AppBackgroundImage,
  AppButton,
  AppImage,
  AppInput,
  AppText,
  AppView,
  AuthHeader,
  ImagePickerBottomSheet,
} from '../../../res/components/commonComponents';
import { useForm, useWatch } from 'react-hook-form';
import { emailRegex, nameRegex, phoneNumberRegEx } from '../../utils/constant';
import { AuthStackParamList } from '../../../res/navigation/authNavigator';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { phoneWidth } from '../../../res/Helper';
import { apptheme } from '../../../res/Theme/theme';
import { ThemeContext } from '../../../res/Theme/ThemeContext';
import { RouteNames } from '../../../res/navigation/routenames';
import ProfileHolder from '../../../res/assets/svg/profileholder.svg';
import Camera from '../../../res/assets/svg/camera.svg';
import User from '../../../res/assets/svg/user.svg';
import Email from '../../../res/assets/svg/email.svg';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Info from '../../../res/assets/svg/info.svg';
import EyeClose from '../../../res/assets/svg/eyeclose.svg';
import EyeOpen from '../../../res/assets/svg/eyeopen.svg';
import PasswordOTP from '../../../res/components/PasswordOTP';
import FlowerMask from '../../../res/components/FlowerMask';
interface FormData {
  name: string;
  email: string;
  password1: string;
  confirmPassword1: string;
  password2: string;
  confirmPassword2: string;
}

const SignUpDetails = ({ navigation }: any) => {
  const { control, handleSubmit, reset } = useForm<FormData>({
    defaultValues: {
      name: '',
      email: '',
      password1: '',
      confirmPassword1: '',
      password2: '',
      confirmPassword2: '',
    },
  });
  const { t } = useTranslation();
  const theme = useContext(ThemeContext);

  const [isImagePickerVisible, setIsImagePickerVisible] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const password1 = useWatch({ control, name: 'password1' });
  const password2 = useWatch({ control, name: 'password2' });
  const validatePasswordMatch = (value: string) => {
    return (
      value === password1 || 'Confirm Password 1 do not match with Password 1'
    );
  };
  const validatePasswordMatch2 = (value: string) => {
    return (
      value === password2 || 'Confirm Password 2 do not match with Password 2'
    );
  };

  const onSubmit = (data: FormData): void => {
    console.log(data);
    navigation.navigate(RouteNames.bottomTab);
  };

  const handleImagePicked = (result: any) => {
    if (result) {
      setProfileImage(result.path);
    }
    setIsImagePickerVisible(false);
  };

  return (
    <AppBackgroundImage>
      <AppView style={{ flex: 1 }}>
        <AuthHeader
          title={t('enteryourdetails')}
          children={
            <TouchableOpacity
              onPress={() => setIsImagePickerVisible(true)}
              style={{
                alignItems: 'center',
                width: 114,
                height: 114,
                alignSelf: 'center',
                marginHorizontal: 20,
              }}
            >
              {profileImage ? (
                <FlowerMask imageUri={profileImage} />
              ) : (
                <>
                  <ProfileHolder />
                  <AppView
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      top: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Camera />
                  </AppView>
                </>
              )}
            </TouchableOpacity>
          }
        />
        <KeyboardAwareScrollView contentContainerStyle={{ paddingBottom: 20 }}>
          <AppInput
            style={{ marginTop: phoneWidth * 0.06 }}
            control={control}
            leftIcon={<User />}
            placeholder={t('entername')}
            name={'name'}
            label={t('name')}
            rules={{
              required: t('nameisrequired'),
              pattern: {
                value: nameRegex,
                message: t('evn'),
              },
            }}
          />

          <AppInput
            style={{ marginTop: phoneWidth * 0.06 }}
            control={control}
            leftIcon={<Email />}
            placeholder={t('enteremail')}
            name={'email'}
            label={t('email')}
            rules={{
              required: t('emailisrequired'),
              pattern: {
                value: emailRegex,
                message: t('entervalidemail'),
              },
            }}
          />

          <PasswordOTP
            label={`${t('password')} 1`}
            control={control}
            name={'password1'}
            secureTextEntry={true}
            rules={{
              required: t('password1required'),
            }}
          />
          <PasswordOTP
            label={`${t('confirmPassword')} 1`}
            control={control}
            name={'confirmPassword1'}
            secureTextEntry={true}
            rules={{
              required: t('confirmPassword1required'),
              validate: validatePasswordMatch,
            }}
          />

          <PasswordOTP
            label={`${t('password')} 2`}
            control={control}
            name={'password2'}
            secureTextEntry={true}
            rules={{
              required: t('password2required'),
            }}
          />
          <PasswordOTP
            label={`${t('confirmPassword')} 2`}
            control={control}
            name={'confirmPassword2'}
            secureTextEntry={true}
            rules={{
              required: t('confirmPassword2required'),
              validate: validatePasswordMatch2,
            }}
          />

          <AppButton
            style={{ marginTop: 40 }}
            onPress={handleSubmit(onSubmit)}
          />
        </KeyboardAwareScrollView>
        <ImagePickerBottomSheet
          visible={isImagePickerVisible}
          onClose={() => setIsImagePickerVisible(false)}
          onImagePicked={handleImagePicked}
        />
      </AppView>
    </AppBackgroundImage>
  );
};

export default SignUpDetails;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  heading: {
    fontSize: 24,
    marginBottom: 20,
    alignSelf: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    marginBottom: 15,
    borderRadius: 6,
  },
});

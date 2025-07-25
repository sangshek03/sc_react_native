import React, { useContext, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import {
  AppBackgroundImage,
  AppButton,
  AppInput,
  AppText,
  AppView,
  AuthHeader,
} from '../../../res/components/commonComponents';
import { useForm } from 'react-hook-form';
import { phoneNumberRegEx } from '../../utils/constant';
import { AuthStackParamList } from '../../../res/navigation/authNavigator';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { phoneWidth } from '../../../res/Helper';
import { apptheme } from '../../../res/Theme/theme';
import { ThemeContext } from '../../../res/Theme/ThemeContext';
import Mobile from '../../../res/assets/svg/mobile.svg';
import { RouteNames } from '../../../res/navigation/routenames';
interface FormData {
  phoneNumber: string;
}

const SignUpScreen = ({ navigation }: any) => {
  const { control, handleSubmit, reset } = useForm<FormData>();
  const { t } = useTranslation();
  const theme = useContext(ThemeContext);
  const onSubmit = (data: FormData): void => {
    console.log(data);
    navigation.navigate(RouteNames.otp);
  };

  return (
    <AppBackgroundImage>
      <AppView style={{ flex: 1 }}>
        <AuthHeader
          title={t('signup')}
          children={
            <AppView
              isRow
              style={{
                marginTop: phoneWidth * 0.08,
                alignItems: 'center',

                marginHorizontal: 20,
                width: '78%',
              }}
            >
              <AppText
                style={{ ...apptheme.h23_400, color: theme.primaryBlack }}
              >
                {t('letsstart')}
                <AppText style={{ ...apptheme.h23, color: theme.color8C }}>
                  {t('yournumber')}
                </AppText>
              </AppText>
            </AppView>
          }
        />

        <AppInput
          style={{ marginTop: phoneWidth * 0.06 }}
          control={control}
          leftIcon={<Mobile />}
          placeholder={t('enterphonenumber')}
          name={'phoneNumber'}
          label={t('mobilenumber')}
          maxLength={10}
          keyboardType="phone-pad"
          rules={{
            required: t('phonenorequired'),
            pattern: {
              value: phoneNumberRegEx,
              message: t('evpn'),
            },
          }}
        />

        <AppButton
          style={{ marginTop: 40 }}
          text={t('getotp')}
          onPress={handleSubmit(onSubmit)}
        />
        <AppView
          isRow
          style={{ marginTop: phoneWidth * 0.1, alignSelf: 'center' }}
        >
          <AppText style={{ ...apptheme.h16_400, color: theme.primaryBlack }}>
            {t('alreadyhaveaccount') + ' '}
          </AppText>
          <TouchableOpacity
            onPress={() => navigation.navigate(RouteNames.login)}
          >
            <AppText style={{ ...apptheme.h16_600, color: theme.themeColor }}>
              {t('signin').toUpperCase()}
            </AppText>
          </TouchableOpacity>
        </AppView>
      </AppView>
    </AppBackgroundImage>
  );
};

export default SignUpScreen;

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

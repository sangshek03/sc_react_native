/* eslint-disable react-native/no-inline-styles */
import React, { useContext, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
} from "react-native";
import {
  AppBackgroundImage,
  AppButton,
  AppInput,
  AppText,
  AppView,
  AuthHeader,
} from "../../../res/components/commonComponents";
import { passwordRegEx, phoneNumberRegEx } from "../../utils/constant";
import { useForm } from "react-hook-form";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthStackParamList } from "../../../res/navigation/authNavigator";
import { useTranslation } from "react-i18next";
import { apptheme } from "../../../res/Theme/theme";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import Mobile from "../../../res/assets/svg/mobile.svg";
import Password from "../../../res/assets/svg/password.svg";
import EyeClose from "../../../res/assets/svg/eyeclose.svg";
import EyeOpen from "../../../res/assets/svg/eyeopen.svg";
import Info from "../../../res/assets/svg/info.svg";
import { phoneWidth } from "../../../res/Helper";
import { RouteNames } from "../../../res/navigation/routenames";
type FormData = {
  phoneNumber: string;
  password: string;
};

const LoginScreen: React.FC<
  NativeStackScreenProps<AuthStackParamList, "Login">
> = ({ navigation }) => {
  const { control, handleSubmit, reset } = useForm<FormData>({
    defaultValues: {
      phoneNumber: "9971907806",
      password: "1234",
    },
  });
  const { t } = useTranslation();
  const theme = useContext(ThemeContext);
  const [isSecureTextEntry, setIsSecureTextEntry] = useState(true);
  const onSubmit = (data: FormData): void => {
    console.log(data);
    navigation.navigate(RouteNames.bottomTab);
    reset();
  };

  return (
    <AppBackgroundImage>
      <AppView style={{ flex: 1 }}>
        <AuthHeader
          title={t("signin")}
          children={
            <AppView
              isRow
              style={{
                marginTop: phoneWidth * 0.08,
                alignItems: "center",
                flexWrap: "wrap",
                marginHorizontal: 20,
              }}
            >
              <AppText
                style={{ ...apptheme.h23_400, color: theme.primaryBlack }}
              >
                {t("hi")}
              </AppText>
              <AppText style={{ ...apptheme.h23, color: theme.color8C }}>
                {t("welcomeback")}
              </AppText>
              <AppText
                style={{ ...apptheme.h23_400, color: theme.primaryBlack }}
              >
                {t("youhave")}
              </AppText>
              <AppText
                style={{ ...apptheme.h23_400, color: theme.primaryBlack }}
              >
                {t("beenmissed")}
              </AppText>
            </AppView>
          }
        />

        <AppInput
          style={{ marginTop: phoneWidth * 0.06 }}
          control={control}
          leftIcon={<Mobile />}
          placeholder={t("enterphonenumber")}
          name={"phoneNumber"}
          label={t("mobilenumber")}
          maxLength={10}
          keyboardType="phone-pad"
          rules={{
            required: t("phonenorequired"),
          }}
        />

        <AppInput
          style={{ marginTop: phoneWidth * 0.06 }}
          control={control}
          leftIcon={<Password />}
          placeholder={t("enterpassword")}
          name={"password"}
          maxLength={4}
          secureTextEntry={isSecureTextEntry}
          label={t("password")}
          sublefticon={<Info />}
          rightIcon={
            <TouchableOpacity
              onPress={() => setIsSecureTextEntry(!isSecureTextEntry)}
            >
              {isSecureTextEntry ? <EyeClose /> : <EyeOpen />}
            </TouchableOpacity>
          }
          rules={{
            required: t("passwordrequired"),
          }}
        />

        <AppButton
          style={{ marginTop: 40 }}
          text={t("signin")}
          onPress={handleSubmit(onSubmit)}
        />
        <AppView
          isRow
          style={{ marginTop: phoneWidth * 0.1, alignSelf: "center" }}
        >
          <AppText style={{ ...apptheme.h16_400, color: theme.primaryBlack }}>
            {t("donthaveaccount") + " "}
          </AppText>
          <TouchableOpacity
            onPress={() => navigation.navigate(RouteNames.signup)}
          >
            <AppText style={{ ...apptheme.h16_600, color: theme.themeColor }}>
              {t("signup").toUpperCase()}
            </AppText>
          </TouchableOpacity>
        </AppView>
      </AppView>
    </AppBackgroundImage>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  heading: {
    fontSize: 24,
    marginBottom: 20,
    alignSelf: "center",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 12,
    marginBottom: 15,
    borderRadius: 6,
  },
});

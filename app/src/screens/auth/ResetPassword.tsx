import { StyleSheet, Text, View } from "react-native";
import React from "react";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import PasswordOTP from "../../../res/components/PasswordOTP";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useWatch } from "react-hook-form";
import {
  AppBackgroundImage,
  AppButton,
  AppView,
  AuthHeader,
} from "../../../res/components/commonComponents";
import useStore from "../../zustand/store";
import NetworkManager from "../../../res/Network/NetworkManager";
import { CHANGE_PASSWORD, RESET_PASSWORD } from "../../../res/Network/URL";
import { Logger } from "../../../res/Helper";
import Utility from "../../utils/Utility";
import { reset } from "../../../res/navigation/rootNavigation";
import { RouteNames } from "../../../res/navigation/routenames";
interface FormData {
  password1: string;
  confirmPassword1: string;
}

const ResetPassword = ({ navigation, route }: any) => {
  const { fromSetting, changePassword, changeSecretCode } = route.params;
  const { t } = useTranslation();
  const { control, handleSubmit } = useForm<FormData>();
  const { userId } = useStore();
  const password1 = useWatch({ control, name: "password1" });
  const validatePasswordMatch = (value: string) => {
    return (
      value === password1 ||
      (changeSecretCode ? t("newsecretcodematch") : t("newpasswordmatch"))
    );
  };

  const onSubmit = async (data: any) => {
    console.log(data);
    const body = {
      password: data.password1,
      userId: userId,
    };
    const changePasswordBody = {
      type: "login",
      loginPass: data.password1,
    };
    const changeSecretCodeBody = {
      type: "secret",
      secretPass: data.password1,
    };
    try {
      const res = await NetworkManager.networkManagerInstance?.patch(
        fromSetting ? CHANGE_PASSWORD : RESET_PASSWORD,
        fromSetting
          ? changePassword
            ? changePasswordBody
            : changeSecretCodeBody
          : body,
        true
      );
      Logger.log("reset password res", res);
      if (res?.code === 200) {
        Utility.sharedInstance.showToast(res?.message);
        fromSetting ? navigation.goBack() : reset(RouteNames.login);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };
  return (
    <AppBackgroundImage>
      <AppView style={{ flex: 1 }}>
        <AuthHeader
          onBackPress={() =>
            fromSetting
              ? navigation.goBack()
              : navigation.replace(RouteNames.signup)
          }
          title={
            fromSetting
              ? changePassword
                ? t("changepassword")
                : t("changesecretcode")
              : t("resetpassword")
          }
        />
        <KeyboardAwareScrollView contentContainerStyle={{ paddingBottom: 20 }}>
          <PasswordOTP
            label={
              changeSecretCode ? `${t("newsecretcode")}` : `${t("newpassword")}`
            }
            control={control}
            name={"password1"}
            secureTextEntry={true}
            rules={{
              required: changeSecretCode
                ? t("newsecretcoderequired")
                : t("newpasswordrequired"),
            }}
          />
          <PasswordOTP
            label={
              changeSecretCode
                ? `${t("confirmnewsecretcode")}`
                : `${t("newconfirmpassword")}`
            }
            control={control}
            name={"confirmPassword1"}
            secureTextEntry={true}
            rules={{
              required: changeSecretCode
                ? t("confirmnewsecretcoderequired")
                : t("newconfirmpasswordrequired"),
              validate: validatePasswordMatch,
            }}
          />

          <AppButton
            style={{ marginTop: 40 }}
            onPress={handleSubmit(onSubmit)}
          />
        </KeyboardAwareScrollView>
      </AppView>
    </AppBackgroundImage>
  );
};

export default ResetPassword;

const styles = StyleSheet.create({});

import React, { useContext } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import {
  AppBackgroundImage,
  AppButton,
  AppInput,
  AppText,
  AppView,
  AuthHeader,
} from "../../../res/components/commonComponents";
import { useForm } from "react-hook-form";
import { phoneNumberRegEx } from "../../utils/constant";
import { useTranslation } from "react-i18next";
import { Logger, phoneWidth } from "../../../res/Helper";
import { apptheme } from "../../../res/Theme/theme";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import Mobile from "../../../res/assets/svg/mobile.svg";
import { RouteNames } from "../../../res/navigation/routenames";
import auth from "@react-native-firebase/auth";
import NetworkManager from "../../../res/Network/NetworkManager";
import { CHECKUSER, SEND_OTP } from "../../../res/Network/URL";
import Utility, { addQueryParamsToUrl } from "../../utils/Utility";
import useStore from "../../zustand/store";
import AppPhoneInput from "../../../res/components/AppPhoneInput";
import {
  getCountryByCca2,
  isValidPhoneNumber,
} from "react-native-international-phone-number";
interface FormData {
  phonenumber: {
    phoneNumber: string;
    callingCode?: string;
    countryCode?: string;
  };
}

const SignUpScreen = ({ navigation, route }: any) => {
  const fromForgot = route?.params?.fromForgot;
  const { control, handleSubmit, reset } = useForm<FormData>();
  const { t } = useTranslation();
  const theme = useContext(ThemeContext);
  const { setUserId, userId } = useStore();

  // Handle sending OTP
  const sendOTP = async (
    phoneNumber: string,
    callingCode: any,
    userId: string,
  ) => {
    Logger.log("sendOTP", phoneNumber, callingCode);
    try {
      const res = await NetworkManager.networkManagerInstance?.post(
        `${SEND_OTP}?phoneNumber=${phoneNumber.replace(
          /\D/g,
          "",
        )}&userId=${userId}`,
        undefined,
        true,
      );
      Logger.log("sendOTP res", res);
      if (res?.code == 200) {
        Utility.sharedInstance.showToast(res?.message);
        navigation.navigate(RouteNames.otp, {
          phoneNumber: phoneNumber,
          callingCode: callingCode,
          fromForgot: fromForgot,
          userId: userId,
        });
      }
    } catch (error) {
      Logger.log("error", error);
    }
    // Utility.sharedInstance.HOC.showHideProgressBar(true);
    // try {
    //   const formattedPhoneNumber = `${callingCode}${phoneNumber.replace(
    //     /\D/g,
    //     ""
    //   )}`; // Assuming Indian numbers, adjust country code as needed
    //   Logger.log("formattedPhoneNumber", formattedPhoneNumber);
    //   // Trigger the OTP verification
    //   const confirmation = await auth().signInWithPhoneNumber(
    //     formattedPhoneNumber
    //   );
    //   Utility.sharedInstance.HOC.showHideProgressBar(false);
    //   Logger.log("confirmation", confirmation);
    //   //Navigate to OTP verification screen with the confirmation
    //   navigation.navigate(RouteNames.otp, {
    //     confirmation,
    //     phoneNumber: phoneNumber,
    //     callingCode: callingCode,
    //     fromForgot: fromForgot,
    //   });
    // } catch (error: any) {
    //   Logger.log("error", error);
    //   Utility.sharedInstance.HOC.showHideProgressBar(false);
    //   Utility.sharedInstance.showToast(error?.message);
    //   //console.error("Error sending OTP:", error);
    // }
  };

  const onSubmit = async (data: FormData) => {
    const params = {
      countryCode: data.phonenumber.callingCode?.replace("+", ""),
      phoneNumber: data.phonenumber.phoneNumber?.replace(/\D/g, ""),
    };

    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        addQueryParamsToUrl(CHECKUSER, params),
        undefined,
        true,
      );
      Logger.log("check user res", res);
      if (res != undefined) {
        if (res?.userExists) {
          setUserId(res?.userDetails?._id);
          fromForgot
            ? sendOTP(
                data.phonenumber.phoneNumber,
                data.phonenumber.callingCode,
                res?.userDetails?._id,
              )
            : Alert.alert("Already an account exists with this number");
        } else {
          // navigation.navigate(RouteNames.otp, {
          //   phoneNumber: data.phoneNumber,
          // });
          fromForgot
            ? Utility.sharedInstance.showToast("Account not found")
            : sendOTP(
                data.phonenumber.phoneNumber,
                data.phonenumber.callingCode,
                res?.userDetails?._id,
              );
        }
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  return (
    <AppBackgroundImage>
      <AppView style={{ flex: 1 }}>
        <AuthHeader
          onBackPress={() => navigation.navigate(RouteNames.login)}
          title={fromForgot ? t("forgotpassword") : t("signup")}
          children={
            fromForgot ? (
              <AppView
                isRow
                style={{
                  marginTop: phoneWidth * 0.08,
                  alignItems: "center",

                  marginHorizontal: 20,
                  width: "78%",
                }}
              >
                <AppText
                  style={{ ...apptheme.h23_400, color: theme.themeColor }}
                >
                  {t("forgotyourpassword") + " ?"}
                </AppText>
              </AppView>
            ) : (
              <AppView
                isRow
                style={{
                  marginTop: phoneWidth * 0.08,
                  alignItems: "center",

                  marginHorizontal: 20,
                  width: "78%",
                }}
              >
                <AppText
                  style={{ ...apptheme.h23_400, color: theme.primaryBlack }}
                >
                  {t("letsstart")}
                  <AppText style={{ ...apptheme.h23, color: theme.color8C }}>
                    {t("yournumber")}
                  </AppText>
                </AppText>
              </AppView>
            )
          }
        />

        <AppPhoneInput
          style={{ marginTop: phoneWidth * 0.06 }}
          name="phonenumber"
          label={t("mobilenumber")}
          control={control}
          rules={{
            required: t("phonenorequired"),
            validate: (v: {
              phoneNumber?: string;
              callingCode?: string;
              countryCode?: string;
            }) => {
              Logger.log("v", v);
              if (!v?.phoneNumber) return t("phonenorequired");

              // Clean up spaces, dashes, etc.
              const cleanNumber = v.phoneNumber.replace(/\D/g, "");

              // Try to find country object using the country code
              const country = v?.countryCode
                ? getCountryByCca2(v.countryCode)
                : undefined;

              // Combine calling code + cleaned number for validation
              const formattedNumber = v.callingCode
                ? `${v.callingCode}${cleanNumber}`
                : cleanNumber;
              Logger.log("formattedNumber", formattedNumber, country);
              if (country) {
                return (
                  isValidPhoneNumber(cleanNumber, country) || t("phoneerror")
                );
              }

              // fallback if no country found
              return cleanNumber.length >= 7 || t("phoneerror");
            },
          }}
          placeholder={t("enterphonenumber")}
          valueMode="object"
        />

        {/* <AppInput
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
            pattern: {
              value: phoneNumberRegEx,
              message: t("evpn"),
            },
          }}
        /> */}

        <AppButton
          style={{ marginTop: 40 }}
          text={t("getotp")}
          onPress={handleSubmit(onSubmit)}
        />

        {fromForgot ? null : (
          <AppView
            isRow
            style={{ marginTop: phoneWidth * 0.1, alignSelf: "center" }}
          >
            <AppText style={{ ...apptheme.h16_400, color: theme.primaryBlack }}>
              {t("alreadyhaveaccount") + " "}
            </AppText>
            <TouchableOpacity
              onPress={() => navigation.navigate(RouteNames.login)}
            >
              <AppText style={{ ...apptheme.h16_600, color: theme.themeColor }}>
                {t("signin").toUpperCase()}
              </AppText>
            </TouchableOpacity>
          </AppView>
        )}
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

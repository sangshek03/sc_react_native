// screens/OTPScreen.tsx
import React, { useContext, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  TouchableOpacity,
} from "react-native";
import { useForm, Controller } from "react-hook-form";
import {
  AppBackgroundImage,
  AppButton,
  AppText,
  AppView,
  AuthHeader,
} from "../../../res/components/commonComponents";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AuthStackParamList } from "../../../res/navigation/authNavigator";
import { Logger, phoneWidth } from "../../../res/Helper";
import { apptheme } from "../../../res/Theme/theme";
import { useTranslation } from "react-i18next";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import {
  POPPINS_MEDIUM,
  POPPINS_REGULAR,
} from "../../../res/assets/fonts/fonts";
import { RouteNames } from "../../../res/navigation/routenames";
import CountdownTimer from "../../../res/components/OtpTimer";
import Utility from "../../utils/Utility";
import auth from "@react-native-firebase/auth";
import { SEND_OTP, VERIFY_OTP } from "../../../res/Network/URL";
import NetworkManager from "../../../res/Network/NetworkManager";

type FormValues = {
  digit1: string;
  digit2: string;
  digit3: string;
  digit4: string;
  digit5: string;
  digit6: string;
};

export default function OTPScreen({ navigation, route }: any) {
  Logger.log("route", route);
  const [confirmation, setConfirmation] = useState(route?.params?.confirmation);
  const fromForgot = route?.params?.fromForgot;

  const { control, handleSubmit, setValue } = useForm<FormValues>({
    defaultValues: {
      digit1: "",
      digit2: "",
      digit3: "",
      digit4: "",
      digit5: "",
      digit6: "",
    },
  });
  const [timeLeft, setTimeLeft] = useState<number>(600);
  const [startTimer, setStartTimer] = useState(false);

  const digit1Ref = useRef<TextInput>(null);
  const digit2Ref = useRef<TextInput>(null);
  const digit3Ref = useRef<TextInput>(null);
  const digit4Ref = useRef<TextInput>(null);
  const digit5Ref = useRef<TextInput>(null);
  const digit6Ref = useRef<TextInput>(null);

  const { t } = useTranslation();
  const theme = useContext(ThemeContext);

  const onSubmit = async (data: FormValues) => {
    const otp =
      data.digit1 +
      data.digit2 +
      data.digit3 +
      data.digit4 +
      data.digit5 +
      data.digit6;

    if (otp.length != 6) {
      Alert.alert("Please enter all 6 digits.");
      return;
    }
    try {
      const res = await NetworkManager.networkManagerInstance?.post(
        `${VERIFY_OTP}?phoneNumber=${route?.params?.callingCode?.replace(
          "+",
          ""
        )}${route?.params?.phoneNumber?.replace(/\D/g, "")}&code=${otp}`,
        undefined,
        true
      );
      Logger.log("verify otp res", res);
      if (res?.code == 200) {
        Utility.sharedInstance.showToast(res?.message);

        //const result = await confirmation.confirm(otp);
        //Logger.log("User verified:", result.user);
        fromForgot
          ? navigation.navigate(RouteNames.resetpassword, {
              phoneNumber: route?.params?.phoneNumber,
            })
          : navigation.navigate(RouteNames.signupdetails, {
              phoneNumber: route?.params?.phoneNumber?.replace(/\D/g, ""),
              callingCode: route?.params?.callingCode,
            });
      }
    } catch (err: any) {
      setValue("digit1", "");
      setValue("digit2", "");
      setValue("digit3", "");
      setValue("digit4", "");
      setValue("digit5", "");
      setValue("digit6", "");
    }
  };

  const handleChange = (
    name: keyof FormValues,
    value: string,
    nextRef: React.RefObject<TextInput | null> | null,
    prevRef: React.RefObject<TextInput | null> | null,
    isBackspace = false
  ) => {
    setValue(name, value);

    if (value.length === 1 && nextRef?.current && !isBackspace) {
      nextRef.current.focus();
    }
  };

  const handleKeyPress = (
    e: any,
    name: keyof FormValues,
    value: string,
    prevRef: React.RefObject<TextInput | null> | null
  ) => {
    if (e.nativeEvent.key === "Backspace" && !value && prevRef?.current) {
      prevRef.current.focus();
    }
  };

  const _resendOTP = async () => {
    setStartTimer(!startTimer);
    setValue("digit1", "");
    setValue("digit2", "");
    setValue("digit3", "");
    setValue("digit4", "");
    setValue("digit5", "");
    setValue("digit6", "");
    Logger.log("phoneNumber", route?.params?.phoneNumber);
    try {
      const res = await NetworkManager.networkManagerInstance?.post(
        `${SEND_OTP}?phoneNumber=${route?.params?.callingCode.replace(
          "+",
          ""
        )}${route?.params?.phoneNumber.replace(/\D/g, "")}`,
        undefined,
        true
      );
      Logger.log("resendOTP res", res);
      if (res?.code == 200) {
        Utility.sharedInstance.showToast(res?.message);
      }
    } catch (error) {
      Logger.log("error", error);
    }
    // try {
    //   const formattedPhoneNumber = `${route?.params?.callingCode}${route?.params?.phoneNumber}`; // Assuming Indian numbers, adjust country code as needed

    //   // Trigger the OTP verification
    //   const confirmation = await auth().signInWithPhoneNumber(
    //     formattedPhoneNumber
    //   );
    //   setConfirmation(confirmation);
    //   Utility.sharedInstance.HOC.showHideProgressBar(false);
    //   Logger.log("confirmation", confirmation);
    //   Utility.sharedInstance.HOC.showHideProgressBar(false);
    //   Utility.sharedInstance.showToast("OTP sent successfully");
    // } catch (error: any) {
    //   Utility.sharedInstance.HOC.showHideProgressBar(false);
    //   Utility.sharedInstance.showToast(error?.message);
    // }
  };

  return (
    <AppBackgroundImage>
      <AppView style={{ flex: 1 }}>
        <AuthHeader
          title={t("otpverification")}
          children={
            <AppView
              isRow
              style={{
                marginTop: phoneWidth * 0.08,
                alignItems: "center",

                marginHorizontal: 20,
                width: "72%",
              }}
            >
              <AppText
                style={{ ...apptheme.h23_400, color: theme.primaryBlack }}
              >
                {t("verifyyour") + " "}
                <AppText style={{ ...apptheme.h23, color: theme.color8C }}>
                  {t("phonenumber")}
                </AppText>
              </AppText>
            </AppView>
          }
        />
        <AppText
          style={{
            ...apptheme.h15_400,
            color: theme.primaryBlack,
            marginHorizontal: 20,
          }}
        >
          {t("enterotpcodehere")}
        </AppText>
        <View style={styles.otpContainer}>
          {["digit1", "digit2", "digit3", "digit4", "digit5", "digit6"].map(
            (field, index) => {
              const refs = [
                digit1Ref,
                digit2Ref,
                digit3Ref,
                digit4Ref,
                digit5Ref,
                digit6Ref,
              ];

              const nextRef = index < refs.length - 1 ? refs[index + 1] : null;
              const prevRef = index > 0 ? refs[index - 1] : null;
              const inputRef = refs[index];

              return (
                <Controller
                  key={field}
                  control={control}
                  name={field as keyof FormValues}
                  rules={{
                    required: "Please enter otp",
                  }}
                  render={({ field: { value }, fieldState: { error } }) => (
                    <>
                      <TextInput
                        ref={inputRef}
                        autoFocus={index === 0}
                        style={[
                          styles.input,

                          {
                            color: theme.primaryBlack,
                            backgroundColor: theme.colorFB,
                          },
                        ]}
                        keyboardType="numeric"
                        maxLength={1}
                        value={value}
                        onChangeText={(text) =>
                          handleChange(
                            field as keyof FormValues,
                            text,
                            nextRef,
                            prevRef,
                            false
                          )
                        }
                        onKeyPress={(e) =>
                          handleKeyPress(
                            e,
                            field as keyof FormValues,
                            value,
                            prevRef
                          )
                        }
                      />
                      {error && (
                        <Text
                          style={{
                            color: "red",
                            fontSize: 12,
                            position: "absolute",
                            top: phoneWidth * 0.2,
                            fontFamily: POPPINS_REGULAR,
                          }}
                        >
                          {error.message}
                        </Text>
                      )}
                    </>
                  )}
                />
              );
            }
          )}
        </View>
        <CountdownTimer
          onTimeLeftChange={(time: number) => setTimeLeft(time)}
          startTimer={startTimer}
        />
        {timeLeft == 0 && (
          <AppView
            isRow
            style={{ marginTop: phoneWidth * 0.06, alignSelf: "center" }}
          >
            <AppText style={{ ...apptheme.h16_300, color: theme.color89 }}>
              {t("dontreceivetheotp")}
            </AppText>
            <TouchableOpacity
              onPress={() => {
                _resendOTP();
              }}
            >
              <AppText style={{ ...apptheme.h16_500, color: theme.color89 }}>
                {t("resend").toUpperCase()}
              </AppText>
            </TouchableOpacity>
          </AppView>
        )}
        <AppButton
          style={{ marginTop: 40 }}
          onPress={handleSubmit(onSubmit)}
          text={t("verify")}
        />
      </AppView>
    </AppBackgroundImage>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    marginBottom: 20,
    textAlign: "center",
  },
  otpContainer: {
    marginTop: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
    marginHorizontal: 20,
  },
  input: {
    width: 46,
    height: 64,
    fontSize: 14,
    fontFamily: POPPINS_MEDIUM,
    borderRadius: 8,
    alignSelf: "center",
    textAlign: "center",
  },
});

/* eslint-disable react-native/no-inline-styles */
import React, { useContext, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  Alert,
  Linking,
  Platform,
} from "react-native";
import {
  AppBackgroundImage,
  AppButton,
  AppInput,
  AppText,
  AppView,
  AuthHeader,
} from "../../../res/components/commonComponents";
import {
  asyncStorageKey,
  encryptionKey,
  passwordRegEx,
  phoneNumberRegEx,
} from "../../utils/constant";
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
import { Logger, phoneWidth } from "../../../res/Helper";
import { RouteNames } from "../../../res/navigation/routenames";
import NetworkManager from "../../../res/Network/NetworkManager";
import { SIGNIN, SOCKET_URL } from "../../../res/Network/URL";
import { reset } from "../../../res/navigation/rootNavigation";
import Utility, { deleteHiAstroFolders } from "../../utils/Utility";
import { _storeData, getData, removeData, saveData } from "../../utils/storage";
import useStore from "../../zustand/store";
import { useRealm } from "@realm/react";
import { initSocket } from "../../utils/socket";
import { Socket } from "socket.io-client";
import AppPhoneInput from "../../../res/components/AppPhoneInput";
import {
  getCountryByCca2,
  isValidPhoneNumber,
} from "react-native-international-phone-number";

type FormData = {
  phonenumber: {
    phoneNumber: string;
    callingCode?: string;
    countryCode?: string;
  };
  password: string;
};

const LoginScreen = ({ navigation }: any) => {
  const { control, handleSubmit, setValue } = useForm<FormData>({
    defaultValues: {},
  });
  const { setUser } = useStore();
  const { t } = useTranslation();
  const theme = useContext(ThemeContext);
  const [isSecureTextEntry, setIsSecureTextEntry] = useState(true);
  const [storePhoneNumber, setStorePhoneNumber] = useState("");
  const [storeCountryCode, setStoreCountryCode] = useState("");

  const [isOnboardingCompleted, setIsOnboardingCompleted] = useState(false);
  const realm = useRealm();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    getData("phonenumber").then((res) => {
      if (res) {
        setStorePhoneNumber(res?.phoneNumber);
        setStoreCountryCode(res?.countryCode);
        setValue(
          "phonenumber",
          {
            phoneNumber: res?.phoneNumber,
            callingCode: res?.countryCode,
            countryCode: res?.countryCode,
          },
          {
            shouldValidate: false,
          }
        );
      }
    });

    getData("isOnboardingCompleted").then((res) => {
      if (res) {
        setIsOnboardingCompleted(true);
      }
    });
  }, []);

  const onSubmit = async (data: FormData): Promise<void> => {
    const params = {
      countryCode: storeCountryCode
        ? storeCountryCode
        : data?.phonenumber?.callingCode,
      phoneNumber: storePhoneNumber
        ? storePhoneNumber
        : data.phonenumber.phoneNumber.replace(/\D/g, ""),
      password: data.password,
    };
    try {
      const res = await NetworkManager.networkManagerInstance?.post(
        SIGNIN,
        params,
        true
      );
      Logger.log("signin res", res);
      if (res != undefined) {
        if (res?.code == 200) {
          removeData("localRoomData");
          saveData("loginTimeStamp", String(Date.now() / 1000));
          NetworkManager.networkManagerInstance!.token = res?.data?.accessToken;
          // const socket = initSocket(`${SOCKET_URL}?userId=${res?.data?._id}`);
          // socketRef.current = socket;

          // socket.on("connect", () => {
          //   Logger.log("Socket connected!");
          //   Logger.log("socket id", socket.id);
          //   socket.emit("heartbeat", { userId: res?.data?._id });
          // });
          // const data = {
          //   roomId: res?.data?._id,
          // };
          //socket.emit("join_global_room", data);
          if (res?.data?.version?.isandroidVersion_status_normal) {
            Alert.alert(
              "New version available",
              "Please update your app to the latest version",
              [
                {
                  text: "Update",
                  onPress: () => {
                    const storeUrl = Platform.select({
                      ios: "https://apps.apple.com/app/",
                      android:
                        "https://play.google.com/store/apps/details?id=com.hiastro",
                    });
                    Linking.openURL(storeUrl!);
                  },
                },
                {
                  text: "Cancel",
                  onPress: () => {},
                },
              ]
            );
          }
          if (res?.data?.version?.isiosVersion_status_normal) {
            Alert.alert(
              "New version available",
              "Please update your app to the latest version",
              [
                {
                  text: "Update",
                  onPress: () => {
                    const storeUrl = Platform.select({
                      ios: "https://apps.apple.com/app/",
                      android:
                        "https://play.google.com/store/apps/details?id=com.hiastro",
                    });
                    Linking.openURL(storeUrl!);
                  },
                },
                {
                  text: "Cancel",
                  onPress: () => {},
                },
              ]
            );
          }
          if (res?.data?.loginKey && res?.data?.loginKey == 2) {
            try {
              // Safely clear all Realm data while instance is open
              realm.write(() => {
                realm.deleteAll();
              });
            } catch (e) {
              Logger.log("Realm wipe error", e);
            }
          }
          setUser(res?.data);
          _storeData(
            "text",
            asyncStorageKey.access_token,
            res?.data?.accessToken,
            encryptionKey
          );
          _storeData(
            "text",
            asyncStorageKey.refresh_token,
            res?.data?.refreshToken,
            encryptionKey
          );
          const data = {
            phoneNumber: res?.data?.phoneNumber,
            countryCode: res?.data?.countryCode,
          };
          saveData("phonenumber", data);

          saveData("userData", res?.data);
          reset(RouteNames.bottomTab);
        } else {
          Utility.sharedInstance.showToast(res?.message);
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
          title={t("signin")}
          storePhoneNumner={isOnboardingCompleted ? true : false}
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
        <AppPhoneInput
          editable={storePhoneNumber ? false : true}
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
          phoneInputStyles={{
            container: {
              opacity: storePhoneNumber ? 0.4 : 1,
            },
          }}
        />
        {/* <AppInput
          style={{ marginTop: phoneWidth * 0.06 }}
          control={control}
          textInputContainer={{
            opacity: storePhoneNumber ? 0.4 : 1,
          }}
          labelstyle={{ opacity: storePhoneNumber ? 0.4 : 1 }}
          disabled={storePhoneNumber ? true : false}
          editable={storePhoneNumber ? false : true}
          leftIcon={<Mobile />}
          placeholder={t("enterphonenumber")}
          name={"phoneNumber"}
          label={t("mobilenumber")}
          maxLength={10}
          keyboardType="phone-pad"
          rules={{
            required: t("phonenorequired"),
          }}
        /> */}

        <AppInput
          style={{ marginTop: phoneWidth * 0.06 }}
          control={control}
          leftIcon={<Password />}
          placeholder={t("enterpassword")}
          name={"password"}
          maxLength={4}
          secureTextEntry={isSecureTextEntry}
          label={t("password")}
          keyboardType="number-pad"
          //sublefticon={<Info />}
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
        <TouchableOpacity
          onPress={() =>
            navigation.navigate(RouteNames.signup, { fromForgot: true })
          }
          style={{
            marginTop: phoneWidth * 0.03,
            alignSelf: "flex-end",
            marginRight: 20,
          }}
        >
          <AppText
            style={{
              ...apptheme.h14_600,
              color: theme.themeColor,
              textDecorationLine: "underline",
            }}
          >
            {`${t("forgotyourpassword")} ?`}
          </AppText>
        </TouchableOpacity>

        <AppButton
          style={{ marginTop: 40 }}
          text={t("signin")}
          onPress={handleSubmit(onSubmit)}
        />
        {storePhoneNumber ? null : (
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
        )}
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

import React, { useContext, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  Keyboard,
} from "react-native";
import {
  AppBackgroundImage,
  AppButton,
  AppIcon,
  AppImage,
  AppInput,
  AppText,
  AppView,
  AuthHeader,
  ImagePickerBottomSheet,
} from "../../../res/components/commonComponents";
import { useForm, useWatch } from "react-hook-form";
import {
  asyncStorageKey,
  emailRegex,
  encryptionKey,
  nameRegex,
  phoneNumberRegEx,
} from "../../utils/constant";
import { AuthStackParamList } from "../../../res/navigation/authNavigator";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { Logger, phoneWidth } from "../../../res/Helper";
import { apptheme } from "../../../res/Theme/theme";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { RouteNames } from "../../../res/navigation/routenames";
import ProfileHolder from "../../../res/assets/svg/profileholder.svg";
import Camera from "../../../res/assets/svg/camera.svg";
import User from "../../../res/assets/svg/user.svg";
import Email from "../../../res/assets/svg/email.svg";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import PasswordOTP from "../../../res/components/PasswordOTP";
import FlowerMask from "../../../res/components/FlowerMask";
import NetworkManager from "../../../res/Network/NetworkManager";
import { SIGNUP, SOCKET_URL } from "../../../res/Network/URL";
import { reset } from "../../../res/navigation/rootNavigation";
import DatePicker from "react-native-date-picker";
import { dobIcon } from "../../../res/assets/Assets";
import { _storeData, saveData } from "../../utils/storage";
import keys from "../../utils/keys";
import moment from "moment";
import { initSocket } from "../../utils/socket";
import { Socket } from "socket.io-client";
import Utility from "../../utils/Utility";
import useStore from "../../zustand/store";

interface FormData {
  name: string;
  email: string;
  dob: string;
  password1: string;
  confirmPassword1: string;
  password2: string;
  confirmPassword2: string;
}

const SignUpDetails = ({ navigation, route }: any) => {
  const { control, handleSubmit, setValue } = useForm<FormData>({
    defaultValues: {
      name: "",
      email: "",
      dob: "",
      password1: "",
      confirmPassword1: "",
      password2: "",
      confirmPassword2: "",
    },
  });
  const { t } = useTranslation();
  const theme = useContext(ThemeContext);
  const [date, setDate] = useState(new Date());
  const [open, setOpen] = useState(false);
  const [dob, setDob] = useState("");
  const [isImagePickerVisible, setIsImagePickerVisible] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [imageType, setImageType] = useState<string | null>(null);
  const [backendDob, setBackendDob] = useState("");
  const [displayDob, setDisplayDob] = useState("");
  const password1 = useWatch({ control, name: "password1" });
  const password2 = useWatch({ control, name: "password2" });
  const socketRef = useRef<Socket | null>(null);
  const { setUser } = useStore();
  const validatePasswordMatch = (value: string) => {
    return value === password1 || "Confirm Password do not match with Password";
  };

  const validateSecretCodeMatch = (value: string) => {
    return value !== password1 || "Secret code should not be same as Password";
  };
  const validatePasswordMatch2 = (value: string) => {
    return (
      value === password2 || "Confirm Secret code do not match with Secret code"
    );
  };
  Logger.log("fcmtoken", keys.fcmtoken);
  const onSubmit = async (data: FormData): Promise<void> => {
    Utility.sharedInstance.HOC.showHideProgressBar(true);

    console.log(data);
    const formData = new FormData();
    const profileImageFile = {
      uri: profileImage,
      type: imageType,
      name: imageName,
    };
    if (profileImage) {
      formData.append("image", profileImageFile);
    }
    formData.append("name", data.name);
    formData.append("email", data.email);
    formData.append("dob", backendDob);
    formData.append("countryCode", "91");
    formData.append("phoneNumber", route?.params?.phoneNumber);
    formData.append("password1", data.password1);
    formData.append("password2", data.password2);
    try {
      const res = await NetworkManager.networkManagerInstance?.multipartPost(
        SIGNUP,
        formData,
        true
      );
      Logger.log("signup res", res);
      if (res?.code == 201) {
        NetworkManager.networkManagerInstance!.token = res?.data?.accessToken;
        saveData("loginTimeStamp", String(Date.now() / 1000));

        const socket = initSocket(`${SOCKET_URL}?userId=${res?.data?._id}`);
        socketRef.current = socket;

        socket.on("connect", () => {
          Logger.log("Socket connected!");
        });
        const data = {
          roomId: res?.data?._id,
        };
        socket.emit("join_global_room", data);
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
        saveData("phonenumber", res?.data?.phoneNumber);
        saveData("userData", res?.data);
        setUser(res?.data);
        reset(RouteNames.bottomTab);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const handleImagePicked = async (result: any) => {
    Logger.log("result", result);
    if (result) {
      const fileUri = result.path;
      const fileType = result.mime;
      const fileName = result.filename;
      setProfileImage(result.path);
      setImageName(result.filename);
      setImageType(result.mime);
    }
    setIsImagePickerVisible(false);
  };

  return (
    <AppBackgroundImage>
      <AppView style={{ flex: 1 }}>
        <AuthHeader
          title={t("enteryourdetails")}
          children={
            <TouchableOpacity
              onPress={() => setIsImagePickerVisible(true)}
              style={{
                alignItems: "center",
                width: 114,
                height: 114,
                alignSelf: "center",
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
                      position: "absolute",
                      bottom: 0,
                      left: 0,
                      right: 0,
                      top: 0,
                      alignItems: "center",
                      justifyContent: "center",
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
            placeholder={t("entername")}
            name={"name"}
            label={t("name")}
            rules={{
              required: t("nameisrequired"),
              pattern: {
                value: nameRegex,
                message: t("evn"),
              },
            }}
          />
          <AppInput
            style={{ marginTop: phoneWidth * 0.06 }}
            control={control}
            leftIcon={<Email />}
            placeholder={t("enteremail")}
            name={"email"}
            label={t("email")}
            rules={{
              required: t("emailisrequired"),
              pattern: {
                value: emailRegex,
                message: t("entervalidemail"),
              },
            }}
          />

          <AppInput
            onPressIn={() => setOpen(true)}
            editable={false}
            style={{ marginTop: phoneWidth * 0.06 }}
            control={control}
            name={"dob"}
            leftIcon={
              <AppIcon source={dobIcon} iconstyle={{ width: 24, height: 24 }} />
            }
            placeholder={t("selectdateofbirth")}
            label={t("dateofbirth")}
            rules={{
              required: t("dobrequired"),
            }}
            defaultValue={dob}
          />

          <DatePicker
            modal
            mode="date"
            open={open}
            date={date}
            maximumDate={new Date()}
            onConfirm={(selectedDate) => {
              setOpen(false);
              const backendDate = moment(selectedDate).format("YYYY-MM-DD");
              const displayDate = moment(selectedDate).format("DD-MM-YYYY");
              setDisplayDob(displayDate);
              setBackendDob(backendDate);
              setValue("dob", displayDate, { shouldValidate: true });
            }}
            onCancel={() => {
              setOpen(false);
            }}
          />
          <PasswordOTP
            label={`${t("password")}`}
            control={control}
            name={"password1"}
            secureTextEntry={true}
            rules={{
              required: t("password1required"),
            }}
          />
          <PasswordOTP
            label={`${t("confirmPassword")}`}
            control={control}
            name={"confirmPassword1"}
            secureTextEntry={true}
            rules={{
              required: t("confirmPasswordrequired"),
              validate: validatePasswordMatch,
            }}
          />
          <PasswordOTP
            label={`${t("secretcode")}`}
            control={control}
            name={"password2"}
            secureTextEntry={true}
            rules={{
              required: t("secretcoderequired"),
              validate: validateSecretCodeMatch,
            }}
          />
          <PasswordOTP
            label={`${t("confirmSecretcode")}`}
            control={control}
            name={"confirmPassword2"}
            secureTextEntry={true}
            rules={{
              required: t("confirmSecretcoderequired"),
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
          onClose={() => {
            setIsImagePickerVisible(false);
            Keyboard.dismiss();
          }}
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
  dateInputContainer: {
    width: "100%",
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

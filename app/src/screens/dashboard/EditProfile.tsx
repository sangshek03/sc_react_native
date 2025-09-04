import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import React, { useCallback, useContext, useEffect, useState } from "react";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { formatDisplayDate, Logger, phoneWidth } from "../../../res/Helper";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { apptheme } from "../../../res/Theme/theme";
import { dobIcon } from "../../../res/assets/Assets";
import {
  AppButton,
  AppIcon,
  AppInput,
  AppSafeArea,
  AppText,
  AppView,
  AuthHeader,
  ImagePickerBottomSheet,
} from "../../../res/components/commonComponents";
import FlowerMask from "../../../res/components/FlowerMask";
import ProfileHolder from "../../../res/assets/svg/profileholder.svg";
import Mobile from "../../../res/assets/svg/mobile.svg";
import Email from "../../../res/assets/svg/email.svg";
import User from "../../../res/assets/svg/user.svg";
import DatePicker from "react-native-date-picker";
import { ASSET_URL, EDITPROFILE } from "../../../res/Network/URL";
import NetworkManager from "../../../res/Network/NetworkManager";
import Camera from "../../../res/assets/svg/camera.svg";
import useStore from "../../zustand/store";
import { useUpload } from "../../../res/hooks/useUpload";
import moment from "moment";
import { emailRegex, nameRegex } from "../../utils/constant";
import Utility from "../../utils/Utility";

interface FormData {
  name: string;
  email: string;
  dob: string;
}

let imageUrl = "";

const EditProfile = ({ navigation }: any) => {
  const { setUser, user, clearUser } = useStore();
  const { name, email, phoneNumber, dob, image } = user || {};

  const [backendDob, setBackendDob] = useState("");
  const [displayDob, setDisplayDob] = useState("");

  const { control, setValue, handleSubmit } = useForm<FormData>({
    defaultValues: {
      name: name,
      email: email,
      dob: formatDisplayDate(dob),
    },
  });
  const theme = useContext(ThemeContext);
  const { t } = useTranslation();
  const [profileImage, setProfileImage] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(new Date());
  const [isImagePickerVisible, setIsImagePickerVisible] = useState(false);
  const [imageName, setImageName] = useState<string | null>(null);
  const [imageType, setImageType] = useState<string | null>(null);
  //const [imageUrl, setImageUrl] = useState<string | null>(null);
  const { uploadImage, uploadedUrl, upload_Url } = useUpload();

  useEffect(() => {
    if (user) {
      // setValue("name", user.name);
      // setValue("email", user.email);

      setBackendDob(dob);
      setDisplayDob(formatDisplayDate(dob));
    }
  }, []);

  const handleImagePicked = async (result: any) => {
    Logger.log("result", result);
    if (result) {
      setProfileImage(result.path);
      setImageName(result.filename);
      setImageType(result.mime);
    }

    setIsImagePickerVisible(false);
  };

  const onSubmit = async (data: FormData): Promise<void> => {
    if (profileImage) {
      const uploadedPath = await uploadImage({
        fileUri: profileImage || "",
        fileName: imageName || "",
        fileType: imageType || "",
        mediaType: "image",
        type: "profle-image",
        userId: user?._id,
      });
      Logger.log("uploadedPath", uploadedPath);
      imageUrl = uploadedPath || "";
    }

    console.log(data);
    const params: any = {
      name: data.name,
      email: data.email,
      dob: backendDob,
    };
    Logger.log("imageurl", imageUrl);
    // Only add image to params if uploadedUrl is available
    if (imageUrl || image) {
      params.image = imageUrl || image;
    }
    try {
      const res = await NetworkManager.networkManagerInstance?.put(
        EDITPROFILE,
        params,
        true
      );
      Logger.log("editprofile res", res);
      if (res != undefined) {
        Utility.sharedInstance.showToast("Profile updated successfully");
        setUser({ ...res?.data, image: profileImage || image });
        navigation.goBack();
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
      {/* <AppText
        style={{
          ...apptheme.h18,
          color: theme.primaryBlack,
          textAlign: "center",
          marginTop: 20,
        }}
      >
        {t("editprofile")}
      </AppText> */}
            <AuthHeader title={t("editprofile")}></AuthHeader>

      <KeyboardAwareScrollView>
        <TouchableOpacity
          onPress={() => setIsImagePickerVisible(true)}
          style={{
            alignItems: "center",
            width: 114,
            height: 114,
            alignSelf: "center",
            marginHorizontal: 20,
            marginTop: 20,
          }}
        >
          {profileImage || image ? (
            <>
              <FlowerMask
                imageUri={
                  profileImage
                    ? profileImage
                    : image?.startsWith("file") || image?.startsWith("/Users")
                    ? image
                    : ASSET_URL + `${image}`
                }
              />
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
        <AppInput
          editable={false}
          disabled={true}
          style={{ marginTop: phoneWidth * 0.06 }}
          control={control}
          leftIcon={<Mobile />}
          labelstyle={{ opacity: 0.4 }}
          name={"phoneNumber"}
          label={t("mobilenumber")}
          maxLength={10}
          defaultValue={phoneNumber}
          keyboardType="phone-pad"
          textInputContainer={{
            opacity: 0.4,
          }}
        />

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
          style={{ marginTop: phoneWidth * 0.06 }}
          control={control}
          name={"dob"}
          leftIcon={
            <AppIcon source={dobIcon} iconstyle={{ width: 24, height: 24 }} />
          }
          editable={false}
          placeholder={t("selectdateofbirth")}
          label={t("dateofbirth")}
          defaultValue={displayDob}
        />

        <DatePicker
          modal
          mode="date"
          open={open}
          date={date}
          maximumDate={new Date()}
          onConfirm={(selectedDate) => {
            setOpen(false);
            if (selectedDate) {
              const backendDate = moment(selectedDate).format("YYYY-MM-DD");
              const displayDate = moment(selectedDate).format("DD-MM-YYYY");
              setDisplayDob(displayDate);
              setBackendDob(backendDate);
              setValue("dob", displayDate, { shouldValidate: true });
            }
          }}
          onCancel={() => {
            setOpen(false);
          }}
        />
        <AppButton
          onPress={handleSubmit(onSubmit)}
          style={{ marginTop: phoneWidth * 0.1 }}
          text={t("save")}
        />
      </KeyboardAwareScrollView>
      <ImagePickerBottomSheet
        visible={isImagePickerVisible}
        onClose={() => setIsImagePickerVisible(false)}
        onImagePicked={handleImagePicked}
      />
    </AppSafeArea>
  );
};

export default EditProfile;

const styles = StyleSheet.create({});

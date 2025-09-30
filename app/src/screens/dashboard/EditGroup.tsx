import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import React from "react";
import {
  AppButton,
  AppInput,
  AppSafeArea,
  AppText,
  AppView,
  AuthHeader,
  ImagePickerBottomSheet,
} from "../../../res/components/commonComponents";
import { useTranslation } from "react-i18next";
import { isIOS, Logger, phoeHeight, phoneWidth } from "../../../res/Helper";
import { apptheme } from "../../../res/Theme/theme";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { useContext } from "react";
import { useState } from "react";
import FlowerMask from "../../../res/components/FlowerMask";
import ProfileHolder from "../../../res/assets/svg/profileholder.svg";
import Camera from "../../../res/assets/svg/camera.svg";
import BackIcon from "../../../res/assets/svg/backblue.svg";
import { useForm } from "react-hook-form";
import ContactIcon from "../../../res/assets/svg/contactpic.svg";
import SelectContact from "../../../res/assets/svg/selectcontact.svg";
import {
  ASSET_URL,
  CREATE_GROUP,
  UPDATE_GROUP,
} from "../../../res/Network/URL";
import NetworkManager from "../../../res/Network/NetworkManager";
import { RouteNames } from "../../../res/navigation/routenames";
import useStore from "../../zustand/store";

type FormData = {
  groupName: string;
};
const EditGroup = ({ navigation, route }: any) => {
  const { t } = useTranslation();
  const { groupName, image, uniqueId, _id } = route?.params?.roomDetails;
  const { setIsNotificationReceived } = useStore();
  const { control, handleSubmit, setValue } = useForm<FormData>({
    defaultValues: {
      groupName,
    },
  });

  const theme = useContext(ThemeContext);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [isImagePickerVisible, setIsImagePickerVisible] = useState(false);
  const [imageName, setImageName] = useState<string | null>(null);
  const [imageType, setImageType] = useState<string | null>(null);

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
    Logger.log("data", data);
    const formData = new FormData();
    const profileImageFile = {
      uri: profileImage,
      type: imageType,
      name: imageName,
    };
    if (profileImage) {
      formData.append("image", profileImageFile);
    }
    formData.append("groupName", data.groupName);
    formData.append("roomId", _id);
    try {
      const res = await NetworkManager.networkManagerInstance?.multipartPut(
        UPDATE_GROUP,
        formData,
        true
      );
      Logger.log("edit  group res", res);
      if (res?.code == 200) {
        setIsNotificationReceived(true);

        navigation.goBack();
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  return (
    <AppSafeArea style={{ flex: 1 }}>
      <AppView style={{ marginTop: isIOS ? 0 : 10 }}>
        <AppView isRow style={{ marginHorizontal: 20, alignItems: "center" }}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <BackIcon />
          </TouchableOpacity>
          <AppText
            style={{
              ...apptheme.h15,
              color: theme.primaryBlack,
              marginLeft: 20,
            }}
          >
            Edit Group
          </AppText>
        </AppView>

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
            <FlowerMask
              imageUri={profileImage ? profileImage : `${ASSET_URL}${image}`}
            />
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
          style={{ marginTop: phoneWidth * 0.06 }}
          control={control}
          placeholder={"Enter your group name"}
          name={"groupName"}
          label={"Group Name"}
          rules={{
            required: "Group name is required",
            validate: (value: string) =>
              value.trim().length === 0
                ? "Group name cannot be only spaces"
                : /^\S.*$/.test(value) ||
                  "Group name cannot start with a space",
          }}
        />
      </AppView>

      <AppButton
        text={"Edit Group"}
        onPress={handleSubmit(onSubmit)}
        style={{ position: "absolute", bottom: 40 }}
      />
      <ImagePickerBottomSheet
        visible={isImagePickerVisible}
        onClose={() => setIsImagePickerVisible(false)}
        onImagePicked={handleImagePicked}
      />
    </AppSafeArea>
  );
};

export default EditGroup;

const styles = StyleSheet.create({
  selectedContactItem: {
    alignItems: "center",
    marginRight: 12,
    width: 60,
  },
  selectedContactCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FFE9DE",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
});

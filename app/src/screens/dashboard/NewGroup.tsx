import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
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
import { CREATE_GROUP } from "../../../res/Network/URL";
import NetworkManager from "../../../res/Network/NetworkManager";
import { RouteNames } from "../../../res/navigation/routenames";
import { reset } from "../../../res/navigation/rootNavigation";
import { useRealm } from "@realm/react";
import { useChatRooms } from "../../hooks/useChatRooms";
import useStore from "../../zustand/store";
import {
  getChatRoomById,
  ParticipantData,
  ParticipantDetailsData,
  updateChatRoomMessage,
} from "../../realm/chatRoomUtils";
import { useUpload } from "../../../res/hooks/useUpload";
import Utility from "../../utils/Utility";

type FormData = {
  groupName: string;
};
let imageUrl = "";

const NewGroup = ({ navigation, route }: any) => {
  const { t } = useTranslation();
  const { control, handleSubmit, setValue } = useForm<FormData>();

  const theme = useContext(ThemeContext);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [isImagePickerVisible, setIsImagePickerVisible] = useState(false);
  const [imageName, setImageName] = useState<string | null>(null);
  const [imageType, setImageType] = useState<string | null>(null);

  const realm = useRealm();
  const { user } = useStore();
  const { createGroupRoom } = useChatRooms(realm, user?._id || "");
  const { uploadImage } = useUpload();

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
    Utility.sharedInstance.HOC.showHideProgressBar(true);
    Logger.log("data", data);

    const participantIds = route?.params?.selectedContacts?.map(
      (item: any) => item._id
    );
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
    formData.append("participantIds", participantIds);
    try {
      const res = await NetworkManager.networkManagerInstance?.multipartPost(
        CREATE_GROUP,
        formData,
        true
      );
      Logger.log("create group res", res);
      if (res?.code == 201) {
        const selected = route?.params?.selectedContacts || [];
        const participants: ParticipantData[] = selected.map((item: any) => {
          const details: ParticipantDetailsData = {
            _id: String(item._id),
            name: String(item.name || ""),
            countryCode: String(item.countryCode || ""),
            phoneNumber: String(item.number || ""),
            onlineStatus: Boolean(item.onlineStatus ?? false),
            isDelete: Boolean(item.isDelete ?? false),
            image: String(item.image || ""),
          };
          return {
            _id: String(item._id),
            isBlocked: Boolean(item.isBlocked ?? false),
            participant_details: details,
          };
        });
        const existing = getChatRoomById(realm, res?.data?.uniqueId);
        if (!existing) {
          const created = await createGroupRoom(
            realm,
            data.groupName,
            participants,
            res?.data?.image || "",
            res?.data?.uniqueId,
            res?.data?.chat_encryptedId,
            res?.data?.created_by
          );
          Logger.log("realm group created", created?._id);
        }

        reset(RouteNames.bottomTab);
      }
    } catch (error) {
      Logger.log("create group error", error);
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
            New Group
          </AppText>
        </AppView>
        <ScrollView contentContainerStyle={{ paddingBottom: 150 }}>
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

          <AppView
            style={{
              marginTop: 40,
              backgroundColor: theme.colorFB,
              //height: phoeHeight,
            }}
          >
            <AppText
              style={{ color: theme.color9B, marginLeft: 20, marginTop: 10 }}
            >
              {"Member: "}
              <AppText>{route?.params?.selectedContacts?.length}</AppText>
            </AppText>

            <AppView
              isRow
              style={{ marginTop: 20, marginHorizontal: 10, flexWrap: "wrap" }}
            >
              {route?.params?.selectedContacts.map((item: any) => (
                <AppView key={item._id} style={styles.selectedContactItem}>
                  <AppView style={styles.selectedContactCircle}>
                    <ContactIcon />
                  </AppView>
                  <AppText
                    style={{ textAlign: "center", color: theme.primaryBlack }}
                  >
                    {item.name}
                  </AppText>
                </AppView>
              ))}
            </AppView>
          </AppView>
        </ScrollView>
      </AppView>
      <AppButton
        text={"Create Group"}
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

export default NewGroup;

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

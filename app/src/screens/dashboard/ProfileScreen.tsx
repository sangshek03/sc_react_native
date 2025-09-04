import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import React, { useCallback, useEffect } from "react";
import {
  AppIcon,
  AppInput,
  AppSafeArea,
  AuthHeader,
} from "../../../res/components/commonComponents";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { useTranslation } from "react-i18next";
import { apptheme } from "../../../res/Theme/theme";
import { useContext } from "react";
import { AppText } from "../../../res/components/commonComponents";
import { AppView } from "../../../res/components/commonComponents";
import { useState } from "react";
import ProfileHolder from "../../../res/assets/svg/profileholder.svg";
import FlowerMask from "../../../res/components/FlowerMask";
import { formatDisplayDate, phoneWidth } from "../../../res/Helper";
import { useForm } from "react-hook-form";
import Mobile from "../../../res/assets/svg/mobile.svg";
import { dobIcon } from "../../../res/assets/Assets";
import Email from "../../../res/assets/svg/email.svg";
import User from "../../../res/assets/svg/user.svg";
import EditProfileBT from "../../../res/assets/svg/editprofileBT.svg";
import { RouteNames } from "../../../res/navigation/routenames";
import { useFocusEffect } from "@react-navigation/native";
import NetworkManager from "../../../res/Network/NetworkManager";
import { ASSET_URL, BASE_URL, USERDETAILS } from "../../../res/Network/URL";
import { Logger } from "../../../res/Helper";
import useStore from "../../zustand/store";
import { useImagePreview } from "../../../res/HOC/withImagePreview";
import BackIcon from '../../../res/assets/svg/circleback.svg'

const ProfileScreen = ({ navigation }: any) => {
  const { control } = useForm();
  const { setUser, user, clearUser } = useStore();
  const theme = useContext(ThemeContext);
  const { t } = useTranslation();
  const { name, email, phoneNumber, dob, image } = user || {};
  const { showImagePreview } = useImagePreview();
  const _getUserDetails = async () => {
    try {
      const response = await NetworkManager.networkManagerInstance?.get(
        USERDETAILS,
        undefined,
        false
      );
      if (response != undefined) {
        setUser(response?.data);
      }
    } catch (error) {
      Logger.log(error);
    }
  };
  Logger.log("image", image);
  const profileImage =
    image?.startsWith("file") || image?.startsWith("/Users")
      ? image
      : image?.startsWith("/")
      ? ASSET_URL + image
      : ASSET_URL + `/${image}`;
      const onBack = () => {
        navigation.goBack();
      };   
  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
      {/* <AppView isRow> 
      <TouchableOpacity
            onPress={onBack}
            // style={styles.headerLeft}
          >
            <BackIcon />
          </TouchableOpacity>
      <AppText
        style={{
          ...apptheme.h18,
          color: theme.primaryBlack,
          textAlign: "center",
          //marginTop: 20,
        }}
      >
        {t("myprofile")}
      </AppText> 
      </AppView> */}
       
      <AuthHeader title={t("myprofile")}></AuthHeader>
      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        <AppView
          style={{
            alignItems: "center",
            width: 114,
            height: 114,
            alignSelf: "center",
            marginHorizontal: 20,
            marginTop: 20,
          }}
        >
          {image ? (
            <TouchableOpacity onPress={() => showImagePreview(profileImage)}>
              <FlowerMask imageUri={profileImage} />
            </TouchableOpacity>
          ) : (
            <>
              <ProfileHolder />
            </>
          )}
        </AppView>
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
          editable={false}
          style={{ marginTop: phoneWidth * 0.06 }}
          control={control}
          leftIcon={<User />}
          placeholder={t("entername")}
          name={"name"}
          label={t("name")}
          defaultValue={name}
        />
        <AppInput
          editable={false}
          style={{ marginTop: phoneWidth * 0.06 }}
          control={control}
          leftIcon={<Email />}
          placeholder={t("enteremail")}
          name={"email"}
          defaultValue={email}
          label={t("email")}
        />

        <AppInput
          editable={false}
          style={{ marginTop: phoneWidth * 0.06 }}
          control={control}
          name={"dob"}
          leftIcon={
            <AppIcon source={dobIcon} iconstyle={{ width: 24, height: 24 }} />
          }
          placeholder={t("selectdateofbirth")}
          label={t("dateofbirth")}
          defaultValue={formatDisplayDate(dob)}
        />
        <TouchableOpacity
          onPress={() => navigation.navigate(RouteNames.editprofile)}
          activeOpacity={0.5}
          style={{ marginTop: phoneWidth * 0.1, alignSelf: "center" }}
        >
          <EditProfileBT />
        </TouchableOpacity>
      </ScrollView>
    </AppSafeArea>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({});

/* eslint-disable react-native/no-inline-styles */
import React, { useState, forwardRef, useEffect, useContext } from "react";
import {
  View,
  TextInput,
  Text,
  Dimensions,
  TouchableOpacity,
  Platform,
  Modal,
  StyleSheet,
  TouchableWithoutFeedback,
  Image,
  FlatList,
  SectionList,
  ViewStyle,
  TextStyle,
  ImageStyle,
  ImageSourcePropType,
  RefreshControl,
  ListRenderItem,
  Keyboard,
  KeyboardAvoidingView,
  SafeAreaView,
  StyleProp,
  KeyboardTypeOptions,
  SectionListRenderItem,
  SectionListData,
  DefaultSectionT,
  FlatListProps,
  SectionListProps,
  ImageBackground,
  StatusBar,
  Touchable,
  Alert,
  Linking,
} from "react-native";

import { Controller, Control } from "react-hook-form";
import ImageCropPicker, {
  Image as PickerImage,
} from "react-native-image-crop-picker";
//import CountryPicker, {Country} from 'react-native-country-picker-modal';
import { isAndroid, Logger, phoneWidth } from "../Helper";
import FastImage, {
  FastImageProps,
  FastImageStaticProperties,
  Source,
} from "react-native-fast-image";
import { apptheme } from "../Theme/theme";
import { ThemeContext } from "../Theme/ThemeContext";
import { useNavigation } from "@react-navigation/native";
import BackIcon from "../assets/svg/circleback.svg";
import LinearGradient from "react-native-linear-gradient";
import { POPPINS_MEDIUM, POPPINS_REGULAR } from "../assets/fonts/fonts";
import { buttonBG, dobIcon } from "../assets/Assets";
import Buttonbg from "../assets/svg/buttonbg.svg";
import Chatback from "../assets/svg/chatback.svg";
import {
  DocumentPickerResponse,
  pick,
  types,
} from "@react-native-documents/picker";
import DatePicker from "react-native-date-picker";
import { useTranslation } from "react-i18next";
import { t } from "i18next";

const { width } = Dimensions.get("window");

interface AppSafeArea {
  children: React.ReactNode;
  style: ViewStyle;
}

export const AppSafeArea: React.FC<AppSafeArea> = ({ children, style }) => {
  return (
    <SafeAreaView
      style={[{ flex: 1, width: phoneWidth, backgroundColor: "white" }, style]}
    >
      {children}
    </SafeAreaView>
  );
};

interface AppViewProps {
  children?: React.ReactNode;
  style?: ViewStyle;
  isRow?: boolean;
}

export const AppView: React.FC<AppViewProps> = ({ children, style, isRow }) => {
  return (
    <View style={[{ flexDirection: isRow ? "row" : "column" }, style]}>
      {children}
    </View>
  );
};

interface AppTextProps {
  children: React.ReactNode;
  style?: TextStyle;
  onPress?: () => void;
  numberOfLines?: number;
  textDecorationLine?: "underline" | "none";
}

export const AppText: React.FC<AppTextProps> = ({
  children,
  style,
  onPress,
  numberOfLines,
  textDecorationLine,
  ...props
}) => {
  const theme = useContext(ThemeContext);
  return (
    <Text
      {...props}
      onPress={onPress}
      allowFontScaling={false}
      style={[
        apptheme.h14,
        {
          color: theme.black,
        },
        style,
      ]}
      numberOfLines={numberOfLines}
    >
      {children}
    </Text>
  );
};

interface TouchableTextProps {
  children: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  onPress?: () => void;
}

export const TouchableText: React.FC<TouchableTextProps> = ({
  children,
  style,
  onPress,
}) => {
  return (
    <TouchableOpacity style={{}} onPress={onPress}>
      <Text style={[{}, style]}>{children}</Text>
    </TouchableOpacity>
  );
};

interface AppIconProps {
  source: ImageSourcePropType;
  style?: ViewStyle;
  iconstyle?: ImageStyle;
  onPress?: () => void;
  onLongPress?: () => void;
}

export const AppIcon: React.FC<AppIconProps> = ({
  source,
  style,
  iconstyle,
  onPress,
  onLongPress,
  ...props
}) => {
  return (
    <Image
      {...props}
      source={source}
      resizeMode={"contain"}
      style={iconstyle}
    />
  );
};

export const AppIconTouchable: React.FC<AppIconProps> = ({
  source,
  style,
  iconstyle,
  onPress,
  onLongPress,
  ...props
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.5}
      onPress={onPress}
      onLongPress={onLongPress}
      style={style}
    >
      <Image
        {...props}
        source={source}
        resizeMode={"contain"}
        style={iconstyle}
      />
    </TouchableOpacity>
  );
};
export const AppFastImage = (props: any) => {
  const { resizeMode, source, loadingIndicatorSource } = props;

  return (
    <FastImage
      loadingIndicatorSource={loadingIndicatorSource}
      resizeMode={resizeMode}
      source={source}
      {...props}
    />
  );
};

export const AppImage = (props: any) => {
  const { resizeMode, source, style } = props;

  return (
    <Image resizeMode={resizeMode} source={source} style={style} {...props} />
  );
};

export const AppBackgroundImage = (props: any) => {
  const { children, source } = props;
  return (
    <ImageBackground
      source={source || require("../../res/assets/png/bg.png")}
      style={{
        flex: 1,
        backgroundColor: "white",
      }}
    >
      {children}
    </ImageBackground>
  );
};

interface AppListProps {
  refreshControl?: React.ReactElement<RefreshControl & { refreshing: boolean }>;
  isSection?: boolean;
  data: any[];
  contentContainerStyle?: StyleProp<ViewStyle>;
  bounces?: boolean;
  ItemSeparatorComponent?: React.ComponentType<any>;
  initialNumToRender?: number;
  inverted?: boolean;
  extraData?: any;
  onEndReachedThreshold?: number;
  onEndReached?: (() => void) | null;
  onScroll?: (event: any) => void;
  scrollEventThrottle?: number;
  // Pass-through for RN FlatList's maintainVisibleContentPosition to stabilize inverted lists
  maintainVisibleContentPosition?: any;
  maxToRenderPerBatch?: number;
  windowSize?: number;
  removeClippedSubviews?: boolean;
  renderItem: ListRenderItem<any> | SectionListRenderItem<any>;
  sections?: readonly SectionListData<any, DefaultSectionT>[];
  ListFooterComponent?: React.ComponentType<any>;
  ListHeaderComponent?: React.ComponentType<any>;
  numColumns?: number;
  ListEmptyComponent?: React.ComponentType<any>;
  initialScrollIndex?: number;
  getItemLayout?: (
    data: any,
    index: any,
  ) => { length: number; offset: number; index: number };
  horizontal?: boolean;
}

type AppListRef = FlatList | SectionList<any>;

export const AppList = React.forwardRef<AppListRef, AppListProps>(
  (
    {
      refreshControl,
      isSection,
      data,
      ItemSeparatorComponent,
      inverted,
      contentContainerStyle,
      bounces,
      initialNumToRender,
      extraData,
      onEndReachedThreshold,
      onEndReached,
      onScroll,
      scrollEventThrottle,
      maintainVisibleContentPosition,
      maxToRenderPerBatch,
      windowSize,
      removeClippedSubviews,
      sections,
      renderItem,
      ListFooterComponent,
      ListHeaderComponent,
      numColumns,
      ListEmptyComponent,
      initialScrollIndex,
      getItemLayout,
      horizontal,
      ...props
    },
    ref,
  ) => {
    const _keyExtractor = (item: any, index: number) => index.toString();

    const ITEM_HEIGHT = 65;
    const getSectionItemLayout = (
      sectionData: SectionListData<any, DefaultSectionT>[] | null,
      index: number,
    ) => {
      return {
        length: ITEM_HEIGHT,
        offset: ITEM_HEIGHT * (sectionData?.length || 0),
        index,
      };
    };

    if (isSection) {
      const sectionListProps: SectionListProps<any, DefaultSectionT> = {
        ...props,
        sections: sections || [],
        stickySectionHeadersEnabled: false,
        showsVerticalScrollIndicator: false,
        showsHorizontalScrollIndicator: false,
        keyExtractor: _keyExtractor,
        getItemLayout: getSectionItemLayout,
        renderItem: renderItem as SectionListRenderItem<any>,
        ListFooterComponent,
      };

      return (
        <SectionList
          ref={ref as React.RefObject<SectionList<any>>}
          {...sectionListProps}
        />
      );
    }

    const flatListProps: FlatListProps<any> = {
      ...props,
      onEndReachedThreshold: onEndReachedThreshold || 0.2,
      onEndReached,
      onScroll,
      scrollEventThrottle,
      maintainVisibleContentPosition,
      maxToRenderPerBatch,
      windowSize,
      removeClippedSubviews,
      data,
      inverted,
      scrollEnabled: bounces,
      refreshControl,
      bounces: bounces || true,
      extraData,
      contentContainerStyle,
      showsVerticalScrollIndicator: false,
      initialNumToRender,
      showsHorizontalScrollIndicator: false,
      keyExtractor: _keyExtractor,
      renderItem: renderItem as ListRenderItem<any>,
      ItemSeparatorComponent,
      ListFooterComponent,
      ListHeaderComponent,
      numColumns,
      ListEmptyComponent,
      initialScrollIndex,
      getItemLayout,
      horizontal,
    };

    return (
      <FlatList ref={ref as React.RefObject<FlatList>} {...flatListProps} />
    );
  },
);

AppList.displayName = "AppList";

interface AppInputProps {
  isDOB?: boolean;
  style?: ViewStyle;
  name: string;
  label: string;
  editable?: boolean;
  isPhoneNumber?: boolean;
  control: Control<any>;
  defaultwidth?: number;
  rules?: object;
  placeholder?: string;
  maxLength?: number;
  keyboardType?: KeyboardTypeOptions;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  sublefticon?: React.ReactNode;
  secureTextEntry?: boolean;
  defaultValue?: string;
  onPressIn?: () => void;
  textInputContainer?: ViewStyle;
  labelstyle?: TextStyle;
  disabled?: boolean;
}

export const AppInput: React.FC<AppInputProps> = ({
  isDOB,
  style,
  name,
  label,
  editable,
  isPhoneNumber,
  control,
  defaultwidth,
  rules,
  placeholder,
  maxLength,
  keyboardType,
  leftIcon,
  rightIcon,
  sublefticon,
  secureTextEntry,
  defaultValue,
  onPressIn,
  textInputContainer,
  labelstyle,
  disabled,
  ...props
}) => {
  const defaultTextInputWidth = defaultwidth || width - 30;
  const theme = useContext(ThemeContext);
  const { t } = useTranslation();
  return (
    <View style={style}>
      <AppView isRow style={{ alignItems: "center" }}>
        <AppText
          style={{ color: theme.color9B, marginLeft: 20, ...labelstyle }}
        >
          {label}
        </AppText>
        <AppView style={{ marginLeft: 10 }}>{sublefticon}</AppView>
      </AppView>

      <Controller
        control={control}
        name={name}
        rules={rules}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <TouchableOpacity
            disabled={disabled}
            activeOpacity={1}
            onPress={onPressIn}
            style={[
              styles.textInputContainer,
              {
                zIndex: 1,
                width: defaultTextInputWidth,
                borderColor: error ? "red" : theme.colorE0,
              },
              textInputContainer,
            ]}
          >
            <AppView
              isRow
              style={{
                alignItems: "center",
                marginLeft: 10,
              }}
            >
              {leftIcon}

              <TextInput
                {...props}
                onPressIn={onPressIn}
                cursorColor={theme.themeColor}
                style={{
                  ...apptheme.h16_400,
                  color: theme.primaryBlack,
                  marginLeft: 10,
                  flex: 0.95,
                  height: 48,
                  top: isAndroid ? 2 : 0,
                }}
                allowFontScaling={false}
                editable={editable}
                placeholderTextColor={theme.color9B}
                onChangeText={onChange}
                value={value || defaultValue}
                secureTextEntry={secureTextEntry}
                placeholder={placeholder}
                maxLength={maxLength}
                keyboardType={keyboardType}
              />

              {rightIcon}
            </AppView>
            {error && (
              <Text
                style={{
                  color: "red",
                  fontSize: 12,
                  paddingTop: 3,
                  fontFamily: POPPINS_REGULAR,
                }}
              >
                {error.message}
              </Text>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

export const DOB = (props: any) => {
  const { label, defaultwidth, value, onConfirm } = props;
  const theme = useContext(ThemeContext);
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(new Date());
  const [dob, setDob] = useState(value);
  const defaultTextInputWidth = defaultwidth || width - 30;

  return (
    <>
      <AppText
        style={{
          color: theme.color9B,
          marginLeft: 20,
          marginTop: phoneWidth * 0.06,
        }}
      >
        {t("dateofbirth")}
      </AppText>
      <TouchableOpacity
        activeOpacity={0.5}
        onPress={() => setOpen(true)}
        style={[
          styles.textInputContainer,
          {
            width: defaultTextInputWidth,
            borderColor: theme.colorE0,
          },
        ]}
      >
        <AppView
          isRow
          style={{
            alignItems: "center",
            marginLeft: 10,
            flex: 1,
          }}
        >
          <AppIcon source={dobIcon} iconstyle={{ width: 24, height: 24 }} />
          <AppText
            style={{
              ...apptheme.h16_400,
              color: dob ? theme.primaryBlack : theme.color9B,
              marginLeft: 10,
            }}
          >
            {dob || t("selectdateofbirth")}
          </AppText>
        </AppView>
      </TouchableOpacity>
      {dob == "" && (
        <Text
          style={{
            color: "red",
            fontSize: 12,
            fontFamily: POPPINS_REGULAR,
            marginLeft: 20,
          }}
        >
          {t("dobrequired")}
        </Text>
      )}
      <DatePicker
        modal
        mode="date"
        open={open}
        date={date}
        maximumDate={new Date()}
        onConfirm={(date) => {
          setOpen(false);
          setDob(date.toISOString().split("T")[0]);
          setDate(date);
          onConfirm(date.toISOString().split("T")[0]);
        }}
        onCancel={() => {
          setOpen(false);
        }}
      />
    </>
  );
};

interface AppButtonProps {
  text?: string;
  buttonWidth?: number;
  style?: ViewStyle;
  onPress?: () => void;
}

export const AppButton: React.FC<AppButtonProps> = ({
  text,
  buttonWidth,
  style,
  ...props
}) => {
  const defaultButtonWidth = buttonWidth || width - 30;
  const theme = useContext(ThemeContext);
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      style={[{ alignSelf: "center" }, style]}
      {...props}
    >
      <Buttonbg width={defaultButtonWidth} />
      {/* <Image
        source={buttonBG}
        resizeMode="contain"
        style={{ width: defaultButtonWidth }}
      /> */}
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
        <AppText style={{ ...apptheme.h16_600, color: theme.white }}>
          {text || "Submit"}
        </AppText>
      </AppView>
    </TouchableOpacity>
  );
};

interface AppPopUpProps {
  visible: boolean;
  title?: string;
  message?: string;
  onClose: () => void;
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
}

export const AppPopUp: React.FC<AppPopUpProps> = ({
  visible,
  title = "Notice",
  message = "",
  onClose,
  onConfirm,
  confirmText = "Yes",
  cancelText = "Cancel",
}) => {
  const theme = useContext(ThemeContext);
  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.buttons}>
            <TouchableOpacity
              style={[styles.button, styles.cancel]}
              onPress={onClose}
            >
              <Text style={styles.buttonText}>{cancelText}</Text>
            </TouchableOpacity>
            {onConfirm && (
              <TouchableOpacity
                style={[styles.button, { backgroundColor: theme.themeColor }]}
                onPress={onConfirm}
              >
                <Text style={styles.buttonText}>{confirmText}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

interface ImagePickerBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  type?: string;
  onImagePicked?: (result: PickerImage) => void;
  onImagePickedVideo?: (result: DocumentPickerResponse[]) => void;
  onDocumentPicked?: (result: DocumentPickerResponse[]) => void;
  isDocument?: boolean;
}

export const ImagePickerBottomSheet: React.FC<ImagePickerBottomSheetProps> = ({
  visible,
  onClose,
  type,
  onImagePicked,
  onImagePickedVideo,
  onDocumentPicked,
  isDocument = false,
}) => {
  const handleCamera = async () => {
    try {
      const result = await ImageCropPicker.openCamera({
        mediaType: "photo",
        cropping: true,
        width: 400,
        height: 400,
      });
      onImagePicked?.(result);
    } catch (error) {
      Logger.log("error", error);
      // Handle cancellation or error
      const message = error;
      if (message?.toString().includes("User did not grant camera")) {
        Alert.alert(
          "Permission Needed",
          "Please enable camera permission in Settings to continue.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: () => Linking.openSettings() },
          ],
        );
      }
    }
    onClose();
  };

  const handleGallery = async () => {
    try {
      const result = await ImageCropPicker.openPicker({
        mediaType: "photo",
        cropping: true,
        width: 400,
        height: 400,
      });
      onImagePicked?.(result);
    } catch (error) {
      Logger.log("error", error);
      // Handle cancellation or error
    }
    onClose();
  };

  const pickImageVideo = async () => {
    try {
      const pickerResult = await pick({
        allowMultiSelection: true,
        type: [types.images, types.video],
        cropping: true,
      });
      console.log(pickerResult);
      onImagePickedVideo?.(pickerResult);
    } catch (error) {
      // Handle cancellation or error
    }
    onClose();
  };

  const pickDocument = async () => {
    try {
      const pickerResult = await pick({
        allowMultiSelection: true,
        type: [
          types.doc,
          types.pdf,
          types.docx,
          types.xlsx,
          types.xls,
          types.csv,
          types.plainText,
        ],
      });
      console.log(pickerResult);
      onDocumentPicked?.(pickerResult);
    } catch (error) {
      // Handle cancellation or error
    }
    onClose();
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay_picker}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity style={styles.container} activeOpacity={1}>
          <AppText style={{ ...apptheme.h16_600 }}>Select From</AppText>
          <TouchableOpacity style={styles.option} onPress={handleCamera}>
            <AppText style={styles.optionText}>📷 Camera</AppText>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.option}
            onPress={type == "chat" ? pickImageVideo : handleGallery}
          >
            <AppText style={styles.optionText}>🖼️ Gallery</AppText>
          </TouchableOpacity>

          {isDocument && (
            <TouchableOpacity style={styles.option} onPress={pickDocument}>
              <AppText style={styles.optionText}>Documents</AppText>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.cancel_picker} onPress={onClose}>
            <AppText style={styles.cancelText}>Cancel</AppText>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  type?: string;
  children?: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  onClose,

  children,
}) => {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={[styles.overlay_picker, { backgroundColor: "#00000099" }]}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity style={[styles.container, {}]} activeOpacity={1}>
          {children}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

// interface PhoneInputProps {
//   onChange: (fullNumber: string, phone: string, country: Country) => void;
// }

// export const PhoneInput: React.FC<PhoneInputProps> = ({ onChange }) => {
//   const [country, setCountry] = useState<Country>({
//     cca2: 'US',
//     callingCode: ['91'],
//     name: 'India',
//   });

//   const [phone, setPhone] = useState('');

//   const handleSelect = (selectedCountry: Country) => {
//     setCountry(selectedCountry);
//     onChange(
//       `+${selectedCountry.callingCode[0]}${phone}`,
//       phone,
//       selectedCountry,
//     );
//   };

//   const handlePhoneChange = (text: string) => {
//     setPhone(text);
//     onChange(`+${country.callingCode[0]}${text}`, text, country);
//   };

//   return (
//     <View style={styles.phoneinputcontainer}>
//       {/* <CountryPicker
//         withFilter
//         withFlag
//         withCallingCode
//         countryCode={country.cca2}
//         onSelect={handleSelect}
//         containerButtonStyle={styles.countryPicker}
//       /> */}
//       <Text style={styles.code}>+{country.callingCode[0]}</Text>
//       <TextInput
//         style={styles.input}
//         keyboardType="phone-pad"
//         placeholder="Phone number"
//         value={phone}
//         onChangeText={handlePhoneChange}
//       />
//     </View>
//   );
// };

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const Card: React.FC<CardProps> = ({ children, style }) => {
  return <View style={[styles.card, style]}>{children}</View>;
};
interface CommonHeaderProps {
  title: string;
  isRightButtonVisible: boolean;
  onBackPress?: () => void;
  onRightPress?: () => void;
}

export const CommonHeader: React.FC<CommonHeaderProps> = ({
  title,
  onBackPress,
  isRightButtonVisible,
  onRightPress,
}) => {
  const navigation = useNavigation();
  const onBack = () => {
    navigation.goBack();
  };
  const theme = useContext(ThemeContext);

  return (
    <AppView isRow style={{ marginLeft: 10 }}>
      <AppView
        style={{
          flex: 0.5,
          justifyContent: "flex-start",
          alignItems: "flex-start",
          marginTop: 10,
          marginLeft: 10,
        }}
      >
        <TouchableOpacity onPress={onBackPress || onBack}>
          <Chatback />
        </TouchableOpacity>
      </AppView>

      <AppText
        style={{
          flex: 1,
          ...apptheme.h18,
          color: theme.primaryBlack,
          textAlign: "center",
          marginTop: 20,
          // marginLeft:15
        }}
      >
        {title}
      </AppText>
      <AppView style={{ flex: isRightButtonVisible ? 0.3 : 0.5 }} />
      {isRightButtonVisible ? (
        <TouchableOpacity onPress={onRightPress}>
          <AppText
            style={{
              marginRight: 20,
              justifyContent: "center",
              alignItems: "center",
              marginTop: 20,
              textAlign: "center",
            }}
          >
            {t("Clear All")}
          </AppText>
        </TouchableOpacity>
      ) : null}
    </AppView>
  );
};

interface HeaderProps {
  title: string;
  height?: number;
  onBackPress?: () => void;
  children?: React.ReactNode;
  rightChildren?: React.ReactNode;
  storePhoneNumner?: boolean;
}

export const AuthHeader: React.FC<HeaderProps> = ({
  title,
  height,
  onBackPress,
  children,
  rightChildren,
  storePhoneNumner = false,
}) => {
  const navigation = useNavigation();
  const onBack = () => {
    navigation.goBack();
  };

  return (
    <LinearGradient
      style={{ width: phoneWidth, height: height || "auto" }}
      colors={["#EDE5FF", "#EDE5FF00"]}
    >
      <SafeAreaView style={styles.header}>
        {storePhoneNumner ? null : (
          <TouchableOpacity
            onPress={onBackPress || onBack}
            style={styles.headerLeft}
          >
            <BackIcon />
          </TouchableOpacity>
        )}
        <View style={styles.headerCenter}>
          <AppText style={{ ...apptheme.h18 }}>{title}</AppText>
        </View>
        <View style={styles.headerRight}>{rightChildren}</View>
      </SafeAreaView>
      {children}
    </LinearGradient>
  );
};

export const AppDivider = ({
  height = 1,
  width = phoneWidth - 50,
  color = "#ccc",
  margin = 8,
}) => (
  <View
    style={{ height, width, backgroundColor: color, marginVertical: margin }}
  />
);

export const AppChip = ({
  label,
  onPress,
  style,
}: {
  label: string;
  onPress: () => void;
  style: StyleProp<ViewStyle>;
}) => (
  <TouchableOpacity
    onPress={onPress}
    style={[
      {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        backgroundColor: "#eee",
      },
      style,
    ]}
  >
    <AppText>{label}</AppText>
  </TouchableOpacity>
);

export const AppEmptyState = ({
  message = "No data available",
  icon,
}: {
  message: string;
  icon: React.ReactNode;
}) => (
  <View style={{ alignItems: "center", marginTop: 40 }}>
    {icon}
    <AppText style={{ color: "#999", marginTop: 10 }}>{message}</AppText>
  </View>
);

export const AppListItem = ({
  title,
  subtitle,
  icon,
  onPress,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  onPress: () => void;
}) => (
  <TouchableOpacity
    onPress={onPress}
    style={{
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: "#eee",
    }}
  >
    {icon && <View style={{ marginRight: 12 }}>{icon}</View>}
    <View>
      <AppText style={{ fontWeight: "bold" }}>{title}</AppText>
      {subtitle && <AppText style={{ color: "#666" }}>{subtitle}</AppText>}
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    margin: 10,
    alignItems: "center",
  },
  headerLeft: {
    //flex: 0.2,
    padding: 5,
  },
  headerCenter: {
    //flex: 2,
    alignItems: "center",
    marginLeft: 20,
  },
  headerRight: {
    //flex: 1,

    alignItems: "flex-end",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },

  textInputContainer: {
    marginTop: 5,
    alignSelf: "center",
    borderRadius: 6,
    borderWidth: 1,
    height: 50,
    shadowColor: "#00000005",
    shadowOffset: {
      width: 1,
      height: 2,
    },
    shadowOpacity: 1,
    shadowRadius: 15,
    elevation: 1,
  },
  buttonContainer: {
    alignSelf: "center",
    height: 50,

    alignItems: "center",
    overflow: "hidden",
    justifyContent: "center",
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    width: width * 0.8,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    elevation: 10,
  },
  title: {
    marginBottom: 10,
    ...apptheme.h16_600,
  },
  message: {
    fontSize: 15,
    marginBottom: 20,
    color: "#333",
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginLeft: 10,
    borderRadius: 8,
  },
  confirm: {
    backgroundColor: "#007bff",
  },
  cancel: {
    backgroundColor: "#6c757d",
  },
  buttonText: {
    color: "#fff",
    fontSize: 14,
  },
  overlay_picker: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "flex-end",
  },
  container: {
    backgroundColor: "#fff",
    paddingTop: 16,
    paddingBottom: Platform.OS === "ios" ? 32 : 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
  },
  option: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },
  optionText: {},
  cancel_picker: {
    marginTop: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  cancelText: {
    fontSize: 16,
    color: "#d00",
  },
  phoneinputcontainer: {
    flexDirection: "row",
    width: width - 50,
    borderWidth: 1,
    borderRadius: 10,
    borderColor: "#ccc",
    padding: 10,
    alignItems: "center",
  },
  countryPicker: {
    marginRight: 8,
  },
  code: {
    fontSize: 16,
    marginRight: 6,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 4, // Android shadow
    marginVertical: 10,
  },
});

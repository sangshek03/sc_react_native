import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import React, { useContext } from "react";
import { AppView, AppText } from "./commonComponents";
import { phoneWidth } from "../Helper";
import { ThemeContext } from "../Theme/ThemeContext";
import Info from "../assets/svg/info.svg";
import EyeClose from "../assets/svg/eyeclose.svg";
import EyeOpen from "../assets/svg/eyeopen.svg";
import { OtpInput } from "react-native-otp-entry";
import { Controller, Control } from "react-hook-form";
import { POPPINS_REGULAR } from "../assets/fonts/fonts";

const PasswordOTP = ({
  control,
  name,
  rules,
  label,
  secureTextEntry: initialSecureTextEntry,
}: {
  control: Control<any>;
  name: string;
  rules: object;
  label: string;
  secureTextEntry?: boolean;
}) => {
  const theme = useContext(ThemeContext);
  const [secureEntry, setSecureEntry] = React.useState(initialSecureTextEntry);

  const toggleSecureEntry = () => {
    setSecureEntry(!secureEntry);
  };
  return (
    <>
      <AppView
        isRow
        style={{ alignItems: "center", marginTop: phoneWidth * 0.06 }}
      >
        <AppText style={{ color: theme.color9B, marginLeft: 20 }}>
          {label}
        </AppText>
        {/* <AppView style={{ marginLeft: 10 }}>{<Info />}</AppView> */}
      </AppView>

      <Controller
        control={control}
        name={name}
        rules={rules}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <>
            <AppView
              isRow
              style={{
                marginTop: 5,
                marginHorizontal: 20,
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <OtpInput
                focusColor={theme.themeColor}
                autoFocus={false}
                numberOfDigits={4}
                secureTextEntry={secureEntry}
                onTextChange={onChange}
                textInputProps={{
                  value: value,
                }}
                theme={{
                  containerStyle: {
                    width: "70%",
                  },
                  pinCodeTextStyle: {
                    fontFamily: POPPINS_REGULAR,
                    fontSize: 24,
                    color: "black",
                  },
                  pinCodeContainerStyle: {
                    width: 50,
                    height: 50,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: theme.colorE0,
                    shadowColor: "#000000",
                    shadowOffset: {
                      width: 0,
                      height: 2,
                    },
                    shadowOpacity: 0.1,
                    shadowRadius: 10,
                    elevation: 2,
                    backgroundColor: "white",
                  },
                }}
              />
              <TouchableOpacity onPress={toggleSecureEntry}>
                {secureEntry ? <EyeClose /> : <EyeOpen />}
              </TouchableOpacity>
            </AppView>
            {error && (
              <Text
                style={{
                  color: "red",
                  fontSize: 12,
                  paddingTop: 3,
                  fontFamily: POPPINS_REGULAR,
                  marginHorizontal: 20,
                }}
              >
                {error.message}
              </Text>
            )}
          </>
        )}
      />
    </>
  );
};

export default PasswordOTP;

const styles = StyleSheet.create({});

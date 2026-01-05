import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { View, Text } from "react-native";
import { Controller } from "react-hook-form";
import PhoneInput from "react-native-international-phone-number";
import { ThemeContext } from "../Theme/ThemeContext";
import { AppText } from "./commonComponents";
import { apptheme } from "../Theme/theme";
import { POPPINS_REGULAR } from "../assets/fonts/fonts";
import { Logger, phoneWidth } from "../Helper";
import { getCountryByCallingCode } from "../Helper/phoneHelper";
import { getUserCountryAndCode } from "../Helper/userCountry";
import { useUserCountry } from "../hooks/useUserCountry";
import { saveData } from "../../src/utils/storage";
import { asyncStorageKey } from "../../src/utils/constant";

const DEFAULT_INPUT_HEIGHT = 48;

const AppPhoneInput = ({
  phoneInputStyles,
  editable = true,
  style,
  name,
  label,
  control,
  rules,
  placeholder,
  defaultwidth,
  inputHeight = DEFAULT_INPUT_HEIGHT,
  labelStyle,
  valueMode = "string",
  onPartsChange,
}: any) => {
  const theme = useContext(ThemeContext);
  const width = defaultwidth || phoneWidth - 30;
  const phoneRef = useRef<any>(null);

  // Detect user country ONCE
  const { countryCode, callingCode } = useUserCountry();

  // Local country state
  const [country, setCountry] = useState({
    cca2: countryCode,
    callingCode,
  });

  // Resolve PhoneInput default country
  const resolvedCountry = useMemo(
    () => getCountryByCallingCode(country.callingCode),
    [country.callingCode]
  );
  Logger.log("resolvedCountry", resolvedCountry);
  return (
    <View style={style}>
      <AppText
        style={{
          ...apptheme.h14,
          color: theme.color9B,
          paddingHorizontal: 16,
          ...labelStyle,
        }}
      >
        {label}
      </AppText>

      <Controller
        control={control}
        name={name}
        rules={rules}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <>
            <PhoneInput
              ref={phoneRef}
              editable={editable}
              disabled={!editable}
              defaultCountry={resolvedCountry as any}
              value={
                valueMode === "string"
                  ? typeof value === "string"
                    ? value
                    : ""
                  : typeof value === "object"
                  ? value?.phoneNumber || ""
                  : ""
              }
              onChangePhoneNumber={(text: string) => {
                const nextFormValue =
                  valueMode === "string"
                    ? text
                    : {
                        phoneNumber: text,
                        callingCode: country.callingCode,
                        countryCode: country.cca2,
                      };
                Logger.log("onChangePhoneNumber", nextFormValue);
                onChange(nextFormValue);
                if (onPartsChange) {
                  onPartsChange({
                    phoneNumber: text,
                    callingCode: country.callingCode,
                    countryCode: country.cca2,
                  });
                }
              }}
              onChangeSelectedCountry={(c: any) => {
                Logger.log("onChangeSelectedCountry", c);
                const nextCallingCode = c?.idd
                  ? `${c.idd.root || ""}${
                      (c.idd.suffixes && c.idd.suffixes[0]) || ""
                    }`
                  : country.callingCode;
                Logger.log("nextCallingCode", nextCallingCode);

                setCountry({ cca2: c?.cca2, callingCode: nextCallingCode });
                const updatedValue =
                  valueMode === "string"
                    ? "" // or keep same?
                    : {
                        phoneNumber:
                          (typeof value === "string"
                            ? value
                            : value?.phoneNumber) || "",
                        callingCode: nextCallingCode,
                        countryCode: c?.cca2,
                      };
                saveData(asyncStorageKey.countryCode, updatedValue);
                onChange(updatedValue);
                if (onPartsChange) {
                  onPartsChange({
                    phoneNumber:
                      (typeof value === "string"
                        ? value
                        : value?.phoneNumber) || "",
                    callingCode: nextCallingCode,
                    countryCode: c?.cca2,
                  });
                }
              }}
              phoneInputStyles={{
                flagContainer: {
                  width: 120,
                  backgroundColor: theme.white,
                },
                container: {
                  marginTop: 5,
                  alignSelf: "center",
                  height: inputHeight,
                  width,
                  borderRadius: 6,
                  backgroundColor: theme.white,
                  borderColor: error ? "red" : theme.colorE0,
                  borderWidth: 1,
                  shadowColor: "#00000005",
                  shadowOffset: {
                    width: 1,
                    height: 2,
                  },
                  shadowOpacity: 1,
                  shadowRadius: 15,
                  elevation: 1,
                  ...phoneInputStyles?.container,
                },
                input: {
                  fontSize: 16,
                  fontFamily: POPPINS_REGULAR,
                  color: theme.primaryBlack,
                  marginTop: 5,
                  marginLeft: -15,
                },
                callingCode: {
                  marginTop: 5,
                  fontSize: 16,

                  fontFamily: POPPINS_REGULAR,
                  color: theme.color24,
                },
              }}
              placeholder={placeholder}
              phoneInputPlaceholderTextColor={theme.color9B}
              cursorColor={theme.themeColor}
            />

            {error && (
              <Text
                style={{
                  fontFamily: POPPINS_REGULAR,
                  fontSize: 12,
                  color: "red",
                  marginHorizontal: 19,
                  marginTop: 4,
                }}
              >
                {error.message}
              </Text>
            )}
          </>
        )}
      />
    </View>
  );
};

export default AppPhoneInput;

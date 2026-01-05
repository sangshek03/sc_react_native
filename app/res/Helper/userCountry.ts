import DeviceCountry from "react-native-device-country";
import { getCountryCallingCode } from "libphonenumber-js";
import { getData } from "../../src/utils/storage";
import { asyncStorageKey } from "../../src/utils/constant";

export const getUserCountryAndCode = async () => {
  let countryCode: string | null = null;
  const getCountryCode = await getData(asyncStorageKey.countryCode);
  if (getCountryCode) {
    countryCode = getCountryCode?.countryCode;
    const callingCode = getCountryCode?.callingCode;
    return { countryCode: countryCode || "IN", callingCode };
  } else {
    try {
      const res = await DeviceCountry.getCountryCode();
      countryCode = res?.code.toUpperCase() ?? null;
    } catch (e) {}

    let callingCode = "+91";
    try {
      callingCode = `+${getCountryCallingCode(countryCode as any)}`;
    } catch (e) {}

    return { countryCode: countryCode || "IN", callingCode };
  }
};

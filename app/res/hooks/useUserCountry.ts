import { getUserCountryAndCode } from "../Helper/userCountry";
import { useEffect, useState } from "react";

export const useUserCountry = () => {
  const [data, setData] = useState({
    countryCode: "IN",
    callingCode: "+91",
  });

  useEffect(() => {
    getUserCountryAndCode().then(setData);
  }, []);

  return data;
};

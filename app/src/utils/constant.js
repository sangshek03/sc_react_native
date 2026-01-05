export const nameRegex = /^[a-zA-Z .\-:/]{1,30}$/;
export const emailRegex =
  /^([A-Za-z0-9\+_\-]+)(\.[a-z0-9\+_\-]+)*@([a-z0-9\-]+\.)+[a-z]{2,3}$/;
export const phoneNumberRegEx =
  /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,9}$/;
export const passwordRegEx =
  /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,9}$/;
export const asyncStorageKey = {
  access_token: "access_token",
  refresh_token: "refresh_token",
  countryCode: "countryCode",
};
export const encryptionKey = "encryptionKey";

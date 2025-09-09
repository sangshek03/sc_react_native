export const BASE_URL = "http://13.204.67.134:3001";
// export const BASE_URL = "https://1f46962d7dec.ngrok-free.app";
export const ASSET_URL = "https://astro-dev01.s3.ap-south-1.amazonaws.com";
export const SOCKET_URL = BASE_URL + "/hi_astro_tecorb25";
export const API_VERSION = "/api/v1/";
export const AUTH_PATH = "user/auth/";
export const HOME_PATH = "user/home/";
export const SUBSCRIPTION_PATH = "user/sub/";
export const COMMON_PATH = "common/list/";
export const CHECKUSER = API_VERSION + AUTH_PATH + "getUserInfo";
export const SIGNUP = API_VERSION + AUTH_PATH + "signUp";
export const SIGNIN = API_VERSION + AUTH_PATH + "signIn";
export const LOGOUT = API_VERSION + AUTH_PATH + "logout";
export const USERDETAILS = API_VERSION + AUTH_PATH + "userDetails";
export const EDITPROFILE = API_VERSION + AUTH_PATH + "updateProfile";
export const REGENERATE_ACCESS_TOKEN =
  API_VERSION + AUTH_PATH + "re_generateAccessToken";
export const PRESIGN_URL = API_VERSION + COMMON_PATH + "generatePresignedUrl";
export const CONTACTLIST = API_VERSION + HOME_PATH + "contactList";
export const ROOMLIST = API_VERSION + HOME_PATH + "all_room_list";
export const CREATE_ROOM = API_VERSION + "user/chat_room/createRoom";
export const CHAT_MESSAGES = API_VERSION + HOME_PATH + "chatList";
export const CONTACT_LIST = API_VERSION + HOME_PATH + "contactList";
export const FEED_LIST = API_VERSION + HOME_PATH + "feed_list";
export const CREATE_GROUP =
  API_VERSION + "user/chat_room/createRoom_with_group";
export const ADD_PARTICIPANT = API_VERSION + "user/chat_room/add_participants";
export const ROOM_DETAILS = API_VERSION + "user/chat_room/room_details";
export const REMOVE_PARTICIPANT =
  API_VERSION + "user/chat_room/remove_participants";
export const PARTICIPANT_LIST = API_VERSION + "user/chat_room/participant_list";
export const EXIT_GROUP = API_VERSION + "user/chat_room/left_participant";
export const UPDATE_GROUP = API_VERSION + "user/chat_room/update_group_profile";
export const MEDIA_LIST = API_VERSION + "user/chat_room/room_medias_list";
export const BLOCK_UNBLOCK = API_VERSION + "user/chat_room/block_unblock_user";
export const NOTIFICATION_LIST = API_VERSION + "user/home/notification_list";
export const NOTIFICATION_READ = API_VERSION + "user/home/notification_read";
export const UNREAD_NOTIFICATION_COUNT =
  API_VERSION + "user/home/un_read_notification";
export const SUBSCRIPTION_LIST =
  API_VERSION + SUBSCRIPTION_PATH + "user_sub_list";
export const USER_HOME_DELETE_NOTIFICATION = API_VERSION + HOME_PATH + "delete_notification";
export const ENABLE_DISABLE_NOTIFICATION = API_VERSION+AUTH_PATH+'updateNotification';
const prod = "https://app.sirenchat.net";
export const policyUrl = "https://sirenchat.net";
const dev = "http://13.204.67.134:3001";
export const test = "http://192.168.1.66:3001";
export const BASE_URL = prod;
//export const ASSET_URL = "https://astro-dev01.s3.ap-south-1.amazonaws.com"; //for dev
export const ASSET_URL = "https://siren-prod.s3.ap-south-1.amazonaws.com"; //for prod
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
export const UN_DELIVERED_MESAGES =
  API_VERSION + "/user/chat_room/list_undelivered_msg";
export const USER_HOME_DELETE_NOTIFICATION =
  API_VERSION + HOME_PATH + "delete_notification";
export const ENABLE_DISABLE_NOTIFICATION =
  API_VERSION + AUTH_PATH + "updateNotification";
export const UPDATE_DB_SEEN_MSG =
  API_VERSION + HOME_PATH + "update_db_for_seen_msg";
export const UPDATE_DB_DELIVERED_MSG =
  API_VERSION + HOME_PATH + "update_db_for_delivered_msg";
export const DELETE_MESSAGE = API_VERSION + "user/chat_room/delete_msg";
export const DELIVERED_MSG =
  API_VERSION + HOME_PATH + "update_db_for_delivered_Ack_msg";
export const UTC_NOW = API_VERSION + "utc-now";
export const GET_LOGOUT_SESSION_TIME = API_VERSION + "logout_session_time";
export const GENERATE_SESSION_TOKEN =
  API_VERSION + AUTH_PATH + "generate_session_token";
export const RESET_PASSWORD = API_VERSION + AUTH_PATH + "forgotPassword";
export const CHANGE_PASSWORD = API_VERSION + AUTH_PATH + "changePassword";
export const SEND_OTP = API_VERSION + AUTH_PATH + "sendOtp";
export const VERIFY_OTP = API_VERSION + AUTH_PATH + "verifyOtp";

// realmSchemas.ts
import Realm from "realm";

// Define seen_details as embedded object
export class SeenDetail extends Realm.Object {
  participantId!: string;
  status!: string;

  static schema = {
    name: "SeenDetail",
    embedded: true, // means no separate table, lives inside parent
    properties: {
      participantId: "string",
      status: "string",
    },
  };
}

// Participant details embedded object
export class ParticipantDetails extends Realm.Object {
  _id!: string;
  name!: string;
  countryCode!: string;
  phoneNumber!: string;
  onlineStatus!: boolean;
  isDelete!: boolean;
  image!: string;

  static schema = {
    name: "ParticipantDetails",
    embedded: true,
    properties: {
      _id: "string",
      name: "string",
      countryCode: "string",
      phoneNumber: "string",
      onlineStatus: "bool",
      isDelete: "bool",
      image: "string",
    },
  };
}

// Participant embedded object
export class Participant extends Realm.Object {
  _id!: string;
  isBlocked!: boolean;
  participant_details!: ParticipantDetails;

  static schema = {
    name: "Participant",
    embedded: true,
    properties: {
      _id: "string",
      isBlocked: "bool",
      participant_details: "ParticipantDetails",
    },
  };
}

// Message details embedded object
export class MessageDetails extends Realm.Object {
  lastMessageTime?: any;
  senderId?: string;
  message?: string;
  messageType?: string;
  unRead_count?: number;
  senderName?: any;
  actionName?: any;
  sender_phoneNumber?: string;

  static schema = {
    name: "MessageDetails",
    embedded: true,
    properties: {
      lastMessageTime: "int",
      senderId: "string",
      message: "string",
      messageType: "string",
      unRead_count: "int",
      senderName: "string",
      actionName: "string",
      sender_phoneNumber: "string",
    },
  };
}

// Room details embedded object
export class RoomDetails extends Realm.Object {
  _id!: string;
  chat_encryptedId!: string;
  created_by!: string;
  groupName!: string;
  isGroup!: boolean;
  image!: string;
  created_timeStamp!: number;
  participant_list!: Participant[];
  message_details!: MessageDetails;

  static schema = {
    name: "RoomDetails",
    embedded: true,
    properties: {
      _id: "string",
      chat_encryptedId: "string",
      created_by: "string",
      groupName: "string",
      isGroup: "bool",
      image: "string",
      created_timeStamp: "int",
      participant_list: "Participant[]",
      message_details: "MessageDetails",
    },
  };
}

// Main Chat Room object
export class ChatRoom extends Realm.Object {
  _id!: string;
  userId!: string;
  roomDetails!: RoomDetails;
  lastMessageTime!: number;

  static schema = {
    name: "ChatRoom",
    primaryKey: "_id",
    properties: {
      _id: "string",
      userId: "string",
      roomDetails: "RoomDetails",
      lastMessageTime: "int",
    },
  };
}

export class Message extends Realm.Object {
  localId!: string;
  roomId!: string;
  senderId!: string;
  sender_name?: string;
  roomName?: string;
  message!: string;
  messageType!: string;
  send_timeStamp!: number;
  read_status?: string;
  uploadStatus?: string;
  addedTo_name?: string;
  media_name?: string;
  mediaType?: string;
  actionDetails?: Realm.Mixed; // can hold any object
  senderDetails?: Realm.Mixed; // can hold any object
  seen_details?: SeenDetail[];
  isDownloaded?: boolean;
  isForwarded?: boolean;
  sender_phoneNumber?: string;

  media_duration?: string;

  static schema = {
    name: "Message",
    primaryKey: "localId", // unique per message
    properties: {
      localId: "string",
      roomId: "string",
      senderId: "string",
      sender_name: "string?",
      roomName: "string?",
      message: "string",
      messageType: "string",
      send_timeStamp: "int",
      read_status: "string?",
      uploadStatus: "string?",
      addedTo_name: "string?",
      media_name: "string?",
      mediaType: "string?",
      actionDetails: "mixed",
      senderDetails: "mixed",
      seen_details: "SeenDetail[]",
      isDownloaded: "bool?",
      isForwarded: "bool?",
      sender_phoneNumber: "string?",

      media_duration: "string?",
    },
  };
}

import Realm from "realm";
import { realmConfig } from "./realm";
import { ChatRoom } from "./realmSchema";
import { Logger } from "../../res/Helper";
// Types for creating chat rooms
export interface ParticipantDetailsData {
  _id: string;
  name: string;
  countryCode: string;
  phoneNumber: string;
  onlineStatus: boolean;
  isDelete: boolean;
  image: string;
}

export interface ParticipantData {
  _id: string;
  isBlocked: boolean;
  participant_details: ParticipantDetailsData;
}

export interface MessageDetailsData {
  lastMessageTime: number;
  senderId: string;
  message: string;
  messageType: string;
  unRead_count: number;
  senderName?: string;
  actionName?: string;
}

export interface RoomDetailsData {
  _id: string;
  chat_encryptedId: string;
  groupName?: string;
  isGroup: boolean;
  image?: string;
  created_timeStamp: number;
  participant_list: ParticipantData[];
  message_details: MessageDetailsData;
}

export interface ChatRoomData {
  _id: string;
  userId: string;
  roomDetails: RoomDetailsData;
  lastMessageTime: number;
}

// Generate a unique room ID
export const generateRoomId = (): string => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  return `SIREN_chat_room${timestamp}${random}`;
};

// Generate encrypted chat ID (you can implement your encryption logic here)
export const generateChatEncryptedId = (): string => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  return `${timestamp}${random}`;
};

// Test function to verify Realm is working
export const testRealmConnection = async (): Promise<boolean> => {
  try {
    Logger.log("Testing Realm connection...");
    // This function should be called from within a component that has access to useRealm()
    Logger.log(
      "Realm test - this should be called from a component with useRealm()"
    );
    return true;
  } catch (error) {
    Logger.log("Error in testRealmConnection:", error);
    return false;
  }
};

// Function to check if a room exists in the database
export const checkRoomExists = (realm: any, roomId: string): boolean => {
  try {
    const room = realm.objectForPrimaryKey("ChatRoom", roomId);
    Logger.log(`Room ${roomId} exists in database:`, !!room);
    return !!room;
  } catch (error) {
    Logger.log("Error checking room existence:", error);
    return false;
  }
};

// Function to get all rooms in database for debugging
export const getAllRooms = (realm: any): any[] => {
  try {
    const rooms = realm.objects("ChatRoom");
    const roomArray = Array.from(rooms);
    Logger.log("Total rooms in database:", roomArray.length);
    roomArray.forEach((room: any, index) => {
      Logger.log(`Room ${index + 1}:`, {
        id: room._id,
        userId: room.userId,
        isGroup: room.roomDetails?.isGroup,
      });
    });
    return roomArray;
  } catch (error) {
    Logger.log("Error getting all rooms:", error);
    return [];
  }
};

// Create a new chat room - This function should be called from within a component
export const createChatRoom = (realm: any, chatRoomData: ChatRoomData): any => {
  Logger.log("Starting createChatRoom with data:", chatRoomData);

  try {
    let chatRoom: any;

    realm.write(() => {
      Logger.log("Creating ChatRoom in Realm...");
      chatRoom = realm.create(
        "ChatRoom",
        chatRoomData,
        Realm.UpdateMode.Modified
      );
      Logger.log("ChatRoom created in Realm:", chatRoom);
    });

    // Verify the object was created and persisted
    const createdRoom = realm.objectForPrimaryKey("ChatRoom", chatRoomData._id);
    Logger.log("Verification - Room in database:", createdRoom);

    if (!createdRoom) {
      throw new Error("Room was not persisted to database");
    }

    Logger.log("Returning chatRoom:", chatRoom);
    return chatRoom;
  } catch (error) {
    Logger.log("Error in createChatRoom:", error);
    throw error;
  }
};

// Get all chat rooms for a user - This function should be called from within a component
export const getChatRoomsForUser = (realm: any, userId: string): any[] => {
  try {
    const chatRooms = realm
      .objects("ChatRoom")
      .filtered("userId == $0", userId);
    return Array.from(chatRooms);
  } catch (error) {
    Logger.log("Error getting chat rooms:", error);
    throw error;
  }
};

// Get a specific chat room by ID - This function should be called from within a component
export const getChatRoomById = (realm: any, roomId: string): any | null => {
  try {
    const chatRoom = realm.objectForPrimaryKey("ChatRoom", roomId);
    return chatRoom || null;
  } catch (error) {
    Logger.log("Error getting chat room by ID:", error);
    throw error;
  }
};

// Update chat room message details - This function should be called from within a component
export const updateChatRoomMessage = (
  realm: any,
  roomId: string,
  messageDetails: MessageDetailsData
): void => {
  try {
    const chatRoom: any = realm.objectForPrimaryKey("ChatRoom", roomId);
    if (chatRoom) {
      realm.write(() => {
        chatRoom.roomDetails.message_details = messageDetails;
        chatRoom.lastMessageTime = messageDetails.lastMessageTime;
      });
    }
  } catch (error) {
    Logger.log("Error updating chat room message:", error);
    throw error;
  }
};

// Update unread count for a chat room - This function should be called from within a component
export const updateUnreadCount = (
  realm: any,
  roomId: string,
  unreadCount: number
): void => {
  try {
    const chatRoom: any = realm.objectForPrimaryKey("ChatRoom", roomId);
    if (chatRoom) {
      realm.write(() => {
        chatRoom.roomDetails.message_details.unRead_count = unreadCount;
      });
    }
  } catch (error) {
    Logger.log("Error updating unread count:", error);
    throw error;
  }
};

// Delete a chat room - This function should be called from within a component
export const deleteChatRoom = (realm: any, roomId: string): void => {
  try {
    const chatRoom = realm.objectForPrimaryKey("ChatRoom", roomId);
    if (chatRoom) {
      realm.write(() => {
        realm.delete(chatRoom);
      });
    }
  } catch (error) {
    Logger.log("Error deleting chat room:", error);
    throw error;
  }
};

// Create a simple one-on-one chat room - This function should be called from within a component
export const createOneOnOneChatRoom = (
  realm: any,
  userId: string,
  participantDetails: ParticipantDetailsData,
  initialMessage?: string
): any => {
  Logger.log("Starting createOneOnOneChatRoom");
  Logger.log("userId:", userId);
  Logger.log("participantDetails:", participantDetails);

  const roomId = generateRoomId();
  const chatEncryptedId = generateChatEncryptedId();
  const currentTime = Math.floor(Date.now() / 1000);

  Logger.log("Generated roomId:", roomId);
  Logger.log("Generated chatEncryptedId:", chatEncryptedId);
  Logger.log("Current time:", currentTime);

  const chatRoomData: ChatRoomData = {
    _id: roomId,
    userId: userId,
    roomDetails: {
      _id: roomId,
      chat_encryptedId: chatEncryptedId,
      groupName: "",
      isGroup: false,
      image: "",
      created_timeStamp: currentTime,
      participant_list: [
        {
          _id: participantDetails._id,
          isBlocked: false,
          participant_details: participantDetails,
        },
      ],
      message_details: {
        lastMessageTime: currentTime,
        senderId: userId,
        message: initialMessage || "",
        messageType: "text",
        unRead_count: 0,
        senderName: "",
        actionName: "",
      },
    },
    lastMessageTime: currentTime,
  };

  Logger.log("chatRoomData created:", chatRoomData);

  try {
    const result = createChatRoom(realm, chatRoomData);
    Logger.log("createChatRoom result:", result);
    return result;
  } catch (error) {
    Logger.log("Error in createOneOnOneChatRoom:", error);
    throw error;
  }
};

// Create a group chat room
export const createGroupChatRoom = async (
  realm: any,
  userId: string,
  groupName: string,
  participants: ParticipantData[],
  groupImage?: string,
  initialMessage?: string
): Promise<ChatRoom> => {
  const roomId = generateRoomId();
  const chatEncryptedId = generateChatEncryptedId();
  const currentTime = Math.floor(Date.now() / 1000);

  const chatRoomData: ChatRoomData = {
    _id: roomId,
    userId: userId,
    roomDetails: {
      _id: roomId,
      chat_encryptedId: chatEncryptedId,
      groupName: groupName,
      isGroup: true,
      image: groupImage || "",
      created_timeStamp: currentTime,
      participant_list: participants,
      message_details: {
        lastMessageTime: currentTime,
        senderId: userId,
        message: initialMessage || "",
        messageType: "text",
        unRead_count: 0,
        senderName: "",
        actionName: "",
      },
    },
    lastMessageTime: currentTime,
  };

  return await createChatRoom(realm, chatRoomData);
};

// Function to check if a one-on-one room exists between two users
export const checkOneOnOneRoomExists = (
  realm: any,
  userId: string,
  participantId: string
): any | null => {
  try {
    Logger.log(
      `Checking for existing room between userId: ${userId} and participantId: ${participantId}`
    );

    // Find rooms for the current user
    const userRooms = realm
      .objects("ChatRoom")
      .filtered("userId == $0", userId);
    Logger.log(`Found ${userRooms.length} total rooms for user ${userId}`);

    // Check if any of these rooms is a one-on-one room with the specific participant
    for (const room of userRooms) {
      Logger.log(
        `Checking room ${room._id}: isGroup=${room.roomDetails.isGroup}, participants=${room.roomDetails.participant_list.length}`
      );

      if (
        !room.roomDetails.isGroup &&
        room.roomDetails.participant_list.length === 1 &&
        room.roomDetails.participant_list[0].participant_details._id ===
          participantId
      ) {
        Logger.log(`Found existing one-on-one room: ${room._id}`);
        return room;
      }
    }

    Logger.log(
      `No existing one-on-one room found between ${userId} and ${participantId}`
    );
    return null;
  } catch (error) {
    Logger.log("Error checking one-on-one room existence:", error);
    return null;
  }
};

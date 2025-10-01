import Realm from "realm";
import { realmConfig } from "./realm";
import { ChatRoom } from "./realmSchema";
import { Logger } from "../../res/Helper";
import NetworkManager from "../../res/Network/NetworkManager";
import { CREATE_ROOM } from "../../res/Network/URL";
// Types for creating chat rooms
export interface ParticipantDetailsData {
  _id: string;
  name: string;
  countryCode: string;
  phoneNumber: string;
  onlineStatus: boolean;
  isDelete: boolean;
  image?: string;
}

export interface ParticipantData {
  _id: string;
  isBlocked: boolean;
  participant_details: ParticipantDetailsData;
}

export interface MessageDetailsData {
  lastMessageTime: number;
  senderId?: string;
  message: string;
  messageType: string;
  unRead_count: number;
  senderName?: string;
  actionName?: string;
  sender_phoneNumber?: string;
}

export interface RoomDetailsData {
  _id: string;
  created_by?: string;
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

// Unified params to create either one-on-one or group rooms
export interface CreateRoomParams {
  realm: any;
  userId: string;
  roomId: string;
  chat_encryptedId: string;
  isGroup: boolean;
  groupName?: string;
  groupImage?: string;
  participants: ParticipantData[]; // one-on-one uses a single participant here
  lastMessageTime: number;
  created_by?: string;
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

// Unified create room helper used by both one-on-one and group creation flows
export const createRoom = (params: CreateRoomParams): any => {
  const {
    realm,
    userId,
    roomId,
    chat_encryptedId,
    isGroup,
    groupName,
    groupImage,
    participants,
    lastMessageTime,
    created_by,
  } = params;

  const currentTime = Math.floor(Date.now() / 1000);

  const chatRoomData: ChatRoomData = {
    _id: roomId,
    userId,
    roomDetails: {
      _id: roomId,
      created_by: created_by ?? "",
      chat_encryptedId,
      groupName: isGroup ? groupName || "" : "",
      isGroup,
      image: isGroup ? groupImage || "" : "",
      created_timeStamp: currentTime,
      participant_list: participants,
      message_details: {
        lastMessageTime: lastMessageTime ?? 0,
        senderId: "",
        message: "",
        messageType: "text",
        unRead_count: 0,
        senderName: "",
        actionName: "",
        sender_phoneNumber: "",
      },
    },
    lastMessageTime: lastMessageTime ?? 0,
  };

  return createChatRoom(realm, chatRoomData);
};

export const getChatRoomsForUser = (realm: any, userId: string): any[] => {
  try {
    if (!realm || realm.isClosed) return [];
    const chatRooms = realm
      .objects("ChatRoom")
      .filtered("userId == $0", userId);

    // Deep clone to detach from Realm
    return chatRooms.map((room: any) => JSON.parse(JSON.stringify(room)));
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

// Check if a specific roomId already exists for a given userId (actionId)
export const checkRoomForUserExists = (
  realm: any,
  userId: string,
  roomId: string
): boolean => {
  try {
    if (!realm || realm.isClosed) return false;
    const results = realm
      .objects("ChatRoom")
      .filtered("userId == $0 AND _id == $1", userId, roomId);
    return results.length > 0;
  } catch (error) {
    Logger.log("Error checking room for user existence:", error);
    return false;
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

export const updateChatRoomAfterMessageDelete = (
  realm: any,
  roomId: string,
  deletedIds: string[]
): void => {
  try {
    Logger.log("updateChatRoomAfterMessageDelete", roomId, deletedIds);
    const chatRoom: any = realm.objectForPrimaryKey("ChatRoom", roomId);
    if (!chatRoom) return;

    realm.write(() => {
      // current last message id
      const lastLocalId = chatRoom?.roomDetails?.message_details?.message;
      Logger.log("lastLocalId", lastLocalId);
      if (lastLocalId) {
        // get latest remaining message
        const lastMsg = realm
          .objects("Message")
          .filtered("roomId == $0", roomId)
          .sorted("send_timeStamp", true)[0];
        Logger.log("lastMsg", lastMsg);
        if (lastMsg) {
          // update with latest message
          chatRoom.roomDetails.message_details = {
            localId: lastMsg.localId,
            message: lastMsg.message,
            messageType: lastMsg.messageType,
            senderId: lastMsg.senderId,
            lastMessageTime: lastMsg.send_timeStamp,
            unRead_count: 0,
            senderName: lastMsg.sender_name || "",
            actionName: "",
            sender_phoneNumber: lastMsg.sender_phoneNumber || "",
          };
          chatRoom.lastMessageTime = lastMsg.send_timeStamp;
        } else {
          // no messages left → reset to empty object
          chatRoom.roomDetails.message_details = {
            localId: "",
            message: "",
            messageType: "",
            senderId: "",
            lastMessageTime: 0,
            unRead_count: 0,
            senderName: "",
            actionName: "",
            sender_phoneNumber: "",
          };
          chatRoom.lastMessageTime = 0;
        }
      }
    });
  } catch (error) {
    console.log("Error updating chat room after delete:", error);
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
    if (!realm || realm.isClosed) {
      Logger.log(
        "Cannot update unread count: Realm is not available or closed"
      );
      return;
    }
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
  roomId: string,
  chat_encryptedId: string
): any => {
  Logger.log("Starting createOneOnOneChatRoom");
  Logger.log("userId:", userId);
  Logger.log("participantDetails:", participantDetails);

  const participants: ParticipantData[] = [
    {
      _id: participantDetails?._id,
      isBlocked: false,
      participant_details: participantDetails,
    },
  ];

  try {
    const result = createRoom({
      realm,
      userId,
      roomId,
      chat_encryptedId,
      isGroup: false,
      participants,
      lastMessageTime: 0,
    });
    Logger.log("createRoom (one-on-one) result:", result);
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
  roomId?: string,
  chat_encryptedId?: string,
  created_by?: string
): Promise<ChatRoom> => {
  const currentTime = Math.floor(Date.now() / 1000);

  return await createRoom({
    realm,
    userId,
    roomId: roomId ?? "",
    chat_encryptedId: chat_encryptedId ?? "",
    isGroup: true,
    groupName,
    groupImage,
    participants,
    lastMessageTime: currentTime,
    created_by: created_by,
  });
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

// Function to create room for recipient
export const createRoomForRecipient = (
  realm: any,
  recipientUserId: string,
  participantsList: ParticipantData[],
  roomId: string,
  isGroup: boolean,
  groupName: string,
  groupImage: string,
  chat_encryptedId: string,
  lastMessageTime: number,
  created_by?: string
): any => {
  Logger.log("Creating room for recipient:", recipientUserId);
  Logger.log("Participants list:", participantsList);
  Logger.log("Room ID:", roomId);
  Logger.log("Chat encrypted ID:", chat_encryptedId);

  const participants: ParticipantData[] =
    Array.isArray(participantsList) && participantsList.length > 0
      ? participantsList
      : [];

  try {
    const result = createRoom({
      realm,
      userId: recipientUserId,
      roomId,
      chat_encryptedId,
      isGroup: isGroup,
      groupName,
      groupImage,
      participants,
      lastMessageTime,
      created_by,
    });
    Logger.log("Recipient room created successfully:", result);

    return result;
  } catch (error) {
    Logger.log("Error creating room for recipient:", error);
    throw error;
  }
};

// Function to get media messages (images, videos, documents) from Realm where isDownloaded is true
export const getDownloadedMediaMessages = (
  realm: any,
  roomId: string
): any[] => {
  try {
    Logger.log(`Getting downloaded media messages for room: ${roomId}`);

    const mediaMessages = realm
      .objects("Message")
      .filtered(
        "roomId == $0 AND isDownloaded == true AND (messageType == 'image' OR messageType == 'video' OR messageType == 'doc')",
        roomId
      )
      .sorted("send_timeStamp", true); // Sort by timestamp, newest first

    const mediaArray = Array.from(mediaMessages);
    Logger.log(
      `Found ${mediaArray.length} downloaded media messages for room ${roomId}`
    );

    return mediaArray;
  } catch (error) {
    Logger.log("Error getting downloaded media messages:", error);
    return [];
  }
};

// Function to get all media messages (downloaded and not downloaded) from Realm
export const getAllMediaMessages = (realm: any, roomId: string): any[] => {
  try {
    Logger.log(`Getting all media messages for room: ${roomId}`);

    const mediaMessages = realm
      .objects("Message")
      .filtered(
        "roomId == $0 AND (messageType == 'image' OR messageType == 'video' OR messageType == 'doc')",
        roomId
      )
      .sorted("send_timeStamp", true); // Sort by timestamp, newest first

    const mediaArray = Array.from(mediaMessages);
    Logger.log(
      `Found ${mediaArray.length} total media messages for room ${roomId}`
    );

    return mediaArray;
  } catch (error) {
    Logger.log("Error getting all media messages:", error);
    return [];
  }
};

// Interface for participant updates
export interface ParticipantUpdateData {
  // Participant level properties
  isBlocked?: boolean;

  // ParticipantDetails level properties
  name?: string;
  image?: string;
  countryCode?: string;
  phoneNumber?: string;
  onlineStatus?: boolean;
  isDelete?: boolean;
}

// Common function to update participant details in a chat room
export const updateParticipantDetails = (
  realm: any,
  roomId: string,
  participantId: string,
  updateData: ParticipantUpdateData
): void => {
  try {
    Logger.log(
      `Updating participant ${participantId} details in room ${roomId}:`,
      updateData
    );

    const chatRoom: any = realm.objectForPrimaryKey("ChatRoom", roomId);
    if (!chatRoom) {
      Logger.log(`Chat room ${roomId} not found`);
      return;
    }

    realm.write(() => {
      const participantList = chatRoom.roomDetails.participant_list;

      // Find the participant in the list
      const participantIndex = participantList.findIndex(
        (participant: any) =>
          participant.participant_details._id === participantId
      );

      if (participantIndex !== -1) {
        const participant = participantList[participantIndex];

        // Update participant level properties
        if (updateData.isBlocked !== undefined) {
          participant.isBlocked = updateData.isBlocked;
        }

        // Update participant_details level properties
        if (updateData.name !== undefined) {
          participant.participant_details.name = updateData.name;
        }

        if (updateData.image !== undefined) {
          participant.participant_details.image = updateData.image;
        }

        if (updateData.countryCode !== undefined) {
          participant.participant_details.countryCode = updateData.countryCode;
        }

        if (updateData.phoneNumber !== undefined) {
          participant.participant_details.phoneNumber = updateData.phoneNumber;
        }

        if (updateData.onlineStatus !== undefined) {
          participant.participant_details.onlineStatus =
            updateData.onlineStatus;
        }

        if (updateData.isDelete !== undefined) {
          participant.participant_details.isDelete = updateData.isDelete;
        }

        Logger.log(`Successfully updated participant ${participantId} details`);
      } else {
        Logger.log(`Participant ${participantId} not found in room ${roomId}`);
      }
    });
  } catch (error) {
    Logger.log("Error updating participant details:", error);
    throw error;
  }
};

// Legacy function - now uses the common updateParticipantDetails function
export const updateParticipantBlockStatus = (
  realm: any,
  roomId: string,
  participantId: string,
  isBlocked: boolean
): void => {
  updateParticipantDetails(realm, roomId, participantId, { isBlocked });
};

// Usage examples for updateParticipantDetails:
//
// 1. Block/Unblock a user:
//    updateParticipantDetails(realm, roomId, participantId, { isBlocked: true });
//
// 2. Update participant name:
//    updateParticipantDetails(realm, roomId, participantId, { name: "New Name" });
//
// 3. Update participant image:
//    updateParticipantDetails(realm, roomId, participantId, { image: "/path/to/new/image.jpg" });
//
// 4. Update multiple properties at once:
//    updateParticipantDetails(realm, roomId, participantId, {
//      name: "Updated Name",
//      image: "/new/image.jpg",
//      onlineStatus: true
//    });
//
// 5. Update phone number and country code:
//    updateParticipantDetails(realm, roomId, participantId, {
//      phoneNumber: "1234567890",
//      countryCode: "+1"
//    });

// Note: Server sync is not needed here as rooms are already created on server in ContactScreen
// This function is kept for potential future use but not currently used

import Realm from "realm";
import {
  Message,
  SeenDetail,
  ChatRoom,
  RoomDetails,
  Participant,
  ParticipantDetails,
  MessageDetails,
} from "./realmSchema";
import {
  createOneOnOneChatRoom,
  createGroupChatRoom,
  getChatRoomsForUser,
  updateChatRoomMessage,
  ParticipantDetailsData,
  ParticipantData,
} from "./chatRoomUtils";

// Use the complete schema from realmSchema.ts
export const realmConfig = {
  schema: [
    Message,
    SeenDetail,
    ChatRoom,
    RoomDetails,
    Participant,
    ParticipantDetails,
    MessageDetails,
  ],
};

// 2. Minimal test
export const testRealmChat = async () => {
  // Always delete previous DB so schema is fresh
  Realm.deleteFile(realmConfig);

  const realm = await Realm.open(realmConfig);

  const sampleMessage = {
    localId: "local_123",
    roomId: "room_456",
    senderId: "user_789",
    sender_name: "Akshay",
    roomName: "Test Room",
    message:
      "a8798fd737c4fabec792747a4df20e8a:66174d8c6bb76f4cacea7e0a60f07e54",
    messageType: "text",
    send_timeStamp: Math.floor(Date.now() / 1000),
    read_status: "delivered",
    uploadStatus: "done",
  };

  realm.write(() => {
    realm.create("Message", sampleMessage, Realm.UpdateMode.Modified);
  });

  const messages = realm.objects("Message");
  console.log("👉 All Messages Count:", messages.length);

  messages.forEach((m) => {
    console.log("📝 Message:", {
      localId: m.localId,
      roomId: m.roomId,
      sender: m.sender_name,
      text: m.message,
    });
  });

  realm.close();
};

// Test chat room functionality
// export const testChatRooms = async () => {
//   // Always delete previous DB so schema is fresh
//   Realm.deleteFile(realmConfig);

//   const userId = "689209e4a511ff48fa3adbc0";

//   // Create a one-on-one chat room
//   const participantDetails: ParticipantDetailsData = {
//     _id: "68920a09a511ff48fa3adbcc",
//     name: "Akshay JIO",
//     countryCode: "+91",
//     phoneNumber: "7982954926",
//     onlineStatus: true,
//     isDelete: false,
//     image: "/image/user/profle-image/ASTRO_userMDYL8AI650",
//   };

//   const oneOnOneRoom = await createOneOnOneChatRoom(
//     realm,
//     userId,
//     participantDetails,
//     "Hello! How are you?"
//   );

//   console.log("✅ Created one-on-one chat room:", oneOnOneRoom._id);

//   // Create a group chat room
//   const participants: ParticipantData[] = [
//     {
//       _id: "participant1",
//       isBlocked: false,
//       participant_details: {
//         _id: "user1",
//         name: "User 1",
//         countryCode: "+91",
//         phoneNumber: "1234567890",
//         onlineStatus: true,
//         isDelete: false,
//         image: "/image/user1.jpg",
//       },
//     },
//     {
//       _id: "participant2",
//       isBlocked: false,
//       participant_details: {
//         _id: "user2",
//         name: "User 2",
//         countryCode: "+91",
//         phoneNumber: "0987654321",
//         onlineStatus: false,
//         isDelete: false,
//         image: "/image/user2.jpg",
//       },
//     },
//   ];

//   const groupRoom = await createGroupChatRoom(realm,
//     userId,
//     "Test Group",
//     participants,
//     "/image/group.jpg",
//     "Welcome to the group!"
//   );

//   console.log("✅ Created group chat room:", groupRoom._id);

//   // Get all chat rooms for the user
//   const userChatRooms = await getChatRoomsForUser(realm, userId);
//   console.log("📋 User chat rooms count:", userChatRooms.length);

//   userChatRooms.forEach((room) => {
//     console.log("🏠 Chat Room:", {
//       id: room._id,
//       isGroup: room.roomDetails.isGroup,
//       groupName: room.roomDetails.groupName,
//       participants: room.roomDetails.participant_list.length,
//       lastMessage: room.roomDetails.message_details.message,
//       lastMessageTime: room.roomDetails.message_details.lastMessageTime,
//     });
//   });

//   // Update message in the one-on-one room
//   await updateChatRoomMessage(realm, oneOnOneRoom._id, {
//     lastMessageTime: Math.floor(Date.now() / 1000),
//     senderId: participantDetails._id,
//     message: "This is an updated message",
//     messageType: "text",
//     unRead_count: 1,
//     senderName: participantDetails.name,
//     actionName: "",
//   });

//   console.log("✅ Updated message in one-on-one room");
// };

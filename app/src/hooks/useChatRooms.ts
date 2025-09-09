import { useState, useEffect, useCallback } from "react";
import {
  getChatRoomsForUser,
  createOneOnOneChatRoom,
  createGroupChatRoom,
  updateChatRoomMessage,
  updateUnreadCount,
  deleteChatRoom,
  getChatRoomById,
  createRoomForRecipient,
  ParticipantDetailsData,
  ParticipantData,
  MessageDetailsData,
} from "../realm/chatRoomUtils";
import { ChatRoom } from "../realm/realmSchema";
import { Logger } from "../../res/Helper";

export const useChatRooms = (realm: any, userId: string) => {
  Logger.log("userIddddd", userId);
  const [chatRooms, setChatRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load chat rooms for user
  const loadChatRooms = useCallback(
    async (realm: any) => {
      if (!userId) return;

      setLoading(true);
      setError(null);

      try {
        const rooms = await getChatRoomsForUser(realm, userId);
        setChatRooms(rooms);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load chat rooms"
        );
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  // Create one-on-one chat room
  const createOneOnOneRoom = useCallback(
    async (
      realm: any,
      participantDetails: ParticipantDetailsData,
      roomId: any,
      chat_encryptedId: any
    ): Promise<any | null> => {
      Logger.log("userIddddddddddddd", userId);
      if (!userId) return null;

      setLoading(true);
      setError(null);
      Logger.log("rommmmmmidddddd", roomId);
      try {
        const room = await createOneOnOneChatRoom(
          realm,
          userId,
          participantDetails,
          roomId,
          chat_encryptedId
        );
        await loadChatRooms(realm); // Refresh the list
        return room;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to create chat room"
        );
        return null;
      } finally {
        setLoading(false);
      }
    },
    [userId, loadChatRooms]
  );

  // Create group chat room
  const createGroupRoom = useCallback(
    async (
      realm: any,
      groupName: string,
      participants: ParticipantData[],
      groupImage?: string,
      roomId?: string,
      chat_encryptedId?: string
    ): Promise<any | null> => {
      if (!userId) return null;

      setLoading(true);
      setError(null);

      try {
        const room = await createGroupChatRoom(
          realm,
          userId,
          groupName,
          participants,
          groupImage,
          roomId,
          chat_encryptedId
        );
        await loadChatRooms(realm); // Refresh the list
        return room;
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to create group chat room"
        );
        return null;
      } finally {
        setLoading(false);
      }
    },
    [userId, loadChatRooms]
  );

  // Update chat room message
  const updateMessage = useCallback(
    async (
      realm: any,
      roomId: string,
      messageDetails: MessageDetailsData
    ): Promise<void> => {
      setError(null);

      try {
        await updateChatRoomMessage(realm, roomId, messageDetails);
        await loadChatRooms(realm); // Refresh the list
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to update message"
        );
      }
    },
    [loadChatRooms]
  );

  // Update unread count
  const updateUnread = useCallback(
    async (realm: any, roomId: string, unreadCount: number): Promise<void> => {
      setError(null);

      try {
        await updateUnreadCount(realm, roomId, unreadCount);
        await loadChatRooms(realm); // Refresh the list
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to update unread count"
        );
      }
    },
    [loadChatRooms]
  );

  // Delete chat room
  const deleteRoom = useCallback(
    async (realm: any, roomId: string): Promise<void> => {
      setError(null);

      try {
        await deleteChatRoom(realm, roomId);
        await loadChatRooms(realm); // Refresh the list
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to delete chat room"
        );
      }
    },
    [loadChatRooms]
  );

  // Get specific chat room
  const getRoom = useCallback(
    async (realm: any, roomId: string): Promise<any | null> => {
      setError(null);

      try {
        return await getChatRoomById(realm, roomId);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to get chat room"
        );
        return null;
      }
    },
    []
  );

  // Create room for recipient when first message is sent (WhatsApp-like behavior)
  const createRoomForRecipientOnFirstMessage = useCallback(
    async (
      realm: any,
      recipientUserId: string,
      senderDetails: ParticipantDetailsData,
      roomId: string,
      chat_encryptedId: string
    ): Promise<any | null> => {
      if (!userId) return null;

      setError(null);

      try {
        // Create room locally for recipient
        const room = await createRoomForRecipient(
          realm,
          recipientUserId,
          senderDetails,
          roomId,
          chat_encryptedId
        );

        // Note: Server sync not needed - room already created on server in ContactScreen

        await loadChatRooms(realm); // Refresh the list
        return room;
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to create room for recipient"
        );
        return null;
      }
    },
    [userId, loadChatRooms]
  );

  // Load chat rooms on mount and when userId changes
  useEffect(() => {
    loadChatRooms(realm);
  }, [loadChatRooms]);

  // Sort chat rooms by last message time (most recent first)
  const sortedChatRooms = chatRooms.sort(
    (a, b) => b.lastMessageTime - a.lastMessageTime
  );

  return {
    chatRooms: sortedChatRooms,
    loading,
    error,
    loadChatRooms,
    createOneOnOneRoom,
    createGroupRoom,
    updateMessage,
    updateUnread,
    deleteRoom,
    getRoom,
    createRoomForRecipientOnFirstMessage,
    clearError: () => setError(null),
  };
};

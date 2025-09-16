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
      Logger.log("loading chat rooms");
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
      chat_encryptedId?: string,
      created_by?: string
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
          chat_encryptedId,
          created_by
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

  // Load chat rooms on mount and when userId changes
  useEffect(() => {
    // Only load chat rooms if we have a valid userId and realm
    if (userId && realm && !realm.isClosed) {
      loadChatRooms(realm);
    }
  }, [userId, realm, loadChatRooms]);

  // Live update: listen to Realm changes for user's chat rooms
  useEffect(() => {
    if (!userId || !realm || realm.isClosed) return;

    try {
      const results: any = realm
        .objects("ChatRoom")
        .filtered("userId == $0", userId);

      const onChange = (collection: any) => {
        // Detach objects from Realm by deep-cloning
        const cloned = collection.map((room: any) =>
          JSON.parse(JSON.stringify(room))
        );
        setChatRooms(cloned);
      };

      // Initial emit to ensure state is in sync
      onChange(results);

      results.addListener(onChange);
      return () => {
        try {
          results.removeListener(onChange);
        } catch (_) {}
      };
    } catch (_) {
      // No-op; fallback to manual loading only
    }
  }, [realm, userId]);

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
    clearError: () => setError(null),
  };
};

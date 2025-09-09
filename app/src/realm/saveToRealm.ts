import { Realm } from "realm";
import { Logger } from "../../res/Helper";
import { createRoomForRecipient } from "./chatRoomUtils";

// Generic upsert for a single Message
export const upsertMessage = (realm: Realm, message: any) => {
  Logger.log("upsertMessage", message);
  try {
    realm.write(() => {
      realm.create("Message", message, Realm.UpdateMode.Modified);
    });
  } catch (err) {
    Logger.log("errr", err);
  }
};

// Save an incoming socket message
export const saveIncomingMessage = (realm: Realm, data: any) => {
  upsertMessage(realm, data);
};

// Save incoming message and create room for recipient if needed (WhatsApp-like behavior)
export const saveIncomingMessageWithRoomCreation = (
  realm: Realm,
  data: any,
  currentUserId: string
) => {
  try {
    // Save the message first
    upsertMessage(realm, data);

    // Check if this is a one-on-one message and create room for recipient if needed
    if (data.roomId && data.senderId && data.senderId !== currentUserId) {
      // Check if room exists for current user
      const existingRoom = realm.objectForPrimaryKey("ChatRoom", data.roomId);

      if (!existingRoom) {
        Logger.log(
          "Creating room for recipient on incoming message:",
          data.roomId
        );

        // Create room for current user (recipient) with sender's details
        const senderDetails = {
          _id: data.senderId,
          name: data.sender_name || "",
          countryCode: "",
          phoneNumber: "",
          onlineStatus: true,
          isDelete: false,
          image: "",
        };

        createRoomForRecipient(
          realm,
          currentUserId, // recipient's user ID
          senderDetails,
          data.roomId,
          data.chat_encryptedId || ""
        );
      }
    }
  } catch (error) {
    Logger.log("Error in saveIncomingMessageWithRoomCreation:", error);
  }
};

// Mark a message as seen for a specific localId and user
export const markSeenByLocalId = (
  realm: Realm,
  localId: string,
  seenByUserId: string,
  createIfMissing: boolean = true
) => {
  Logger.log(createIfMissing);
  realm.write(() => {
    const matches: any = realm
      .objects("Message")
      .filtered("localId == $0", String(localId));
    Logger.log("matches", matches);
    matches.forEach((m: any) => {
      const existing = Array.isArray(m.seen_details)
        ? (m.seen_details as any[])
        : [];
      Logger.log("existing", existing);
      const idx = existing.findIndex(
        (d: any) => String(d?.participantId) === String(seenByUserId)
      );
      if (idx >= 0) {
        const copy = existing.slice();
        copy[idx] = { ...copy[idx], status: "seen" };
        m.seen_details = copy as any;
      } else if (createIfMissing) {
        Logger.log("seen_details", m.seen_details);
        m.seen_details = [
          ...existing,
          { participantId: String(seenByUserId), status: "seen" },
        ] as any;
      }
    });
  });
};

export const markDeliveredByLocalId = (
  realm: Realm,
  localId: string,
  seenByUserId: string,
  createIfMissing: boolean = true
) => {
  realm.write(() => {
    const matches: any = realm
      .objects("Message")
      .filtered("localId == $0", String(localId));

    matches.forEach((m: any) => {
      const existing = Array.isArray(m.seen_details)
        ? (m.seen_details as any[])
        : [];
      const idx = existing.findIndex(
        (d: any) => String(d?.participantId) === String(seenByUserId)
      );
      Logger.log("idx", idx);
      if (idx >= 0) {
        const copy = existing.slice();
        copy[idx] = { ...copy[idx], status: "delivered" };
        m.seen_details = copy as any;
      } else if (createIfMissing) {
        m.seen_details = [
          ...existing,
          { participantId: String(seenByUserId), status: "delivered" },
        ] as any;
      }
    });
  });
};

// Upgrade undelivered/pending -> delivered for recipient within a room.
// If senderId is provided, limit upgrades to messages sent by that user.
export const markDeliveredInRoomForRecipient = (
  realm: Realm,
  roomId: string,
  recipientUserId: string,
  senderId?: string
) => {
  realm.write(() => {
    const query = senderId ? "roomId == $0 && senderId == $1" : "roomId == $0";
    const args = senderId ? [roomId, senderId] : [roomId];
    const realmMessages: any = (realm.objects("Message") as any).filtered(
      query,
      ...args
    );

    realmMessages.forEach((m: any) => {
      if (!Array.isArray(m.seen_details)) return;
      const updated = m.seen_details.map((d: any) => {
        if (String(d?.participantId) !== String(recipientUserId)) return d;
        if (d?.status === "seen") return d;
        if (d?.status === "un_delivered" || d?.status === "pending")
          return { ...d, status: "delivered" };
        return d;
      });
      m.seen_details = updated as any;
    });
  });
};

// Mark all messages in a room as seen for a given user (bulk update)
export const markAllSeenInRoomForUser = (
  realm: Realm,
  roomId: string,
  seenByUserId: string
) => {
  realm.write(() => {
    const realmMessages: any = (realm.objects("Message") as any).filtered(
      "roomId == $0",
      roomId
    );

    realmMessages.forEach((m: any) => {
      const existing = Array.isArray(m.seen_details)
        ? (m.seen_details as any[])
        : [];
      const idx = existing.findIndex(
        (d: any) => String(d?.participantId) === String(seenByUserId)
      );
      if (idx >= 0) {
        const copy = existing.slice();
        copy[idx] = { ...copy[idx], status: "seen" };
        m.seen_details = copy as any;
      } else {
        m.seen_details = [
          ...existing,
          { participantId: String(seenByUserId), status: "seen" },
        ] as any;
      }
    });
  });
};

// Mark a message as downloaded and replace its message (URL) with local path (already encrypted)
export const markMessageDownloaded = (
  realm: Realm,
  localId: string,
  encryptedLocalPath: string
) => {
  try {
    realm.write(() => {
      const msg: any = realm.objectForPrimaryKey("Message", String(localId));
      if (msg) {
        msg.message = encryptedLocalPath;
        msg.isDownloaded = true as any;
      }
    });
  } catch (e) {
    Logger.log("markMessageDownloaded error", e);
  }
};

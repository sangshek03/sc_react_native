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

// common helper
// export function updateMessageStatus({
//   realm,
//   roomId,
//   participantId,
//   newStatus,
//   localId,
// }: {
//   realm: Realm;
//   roomId: string;
//   participantId: string;
//   newStatus: "un_delivered" | "delivered" | "seen";
//   ackStatus?: boolean;
//   localId?: string; // optional
// }) {
//   try {
//     realm.write(() => {
//       let messages;

//       if (localId) {
//         // update only one message (roomId + localId)
//         messages = realm
//           .objects("Message")
//           .filtered("roomId == $0 AND localId == $1", roomId, localId);
//       } else {
//         // update all messages in the room
//         messages = realm.objects("Message").filtered("roomId == $0", roomId);
//       }

//       messages.forEach((msg: any) => {
//         const updated = msg.seen_details.map((d: any) => {
//           if (String(d.participantId) === String(participantId)) {
//             return {
//               ...d,
//               status: newStatus,
//             };
//           }
//           return d; // untouched
//         });
//         Logger.log("updated", updated);
//         msg.seen_details = updated;
//       });
//     });
//   } catch (err) {
//     console.error("updateMessageStatus error:", err);
//   }
// }

export function updateMessageStatus({
  realm,
  roomId,
  participantId,
  newStatus,
  localId,
}: {
  realm: Realm;
  roomId: string;
  participantId: string;
  newStatus: "un_delivered" | "delivered" | "seen";
  ackStatus?: boolean;
  localId?: string;
}) {
  try {
    realm.write(() => {
      let messages;

      if (localId) {
        // update only one message
        messages = realm
          .objects("Message")
          .filtered("roomId == $0 AND localId == $1", roomId, localId);
      } else {
        // update all messages in the room
        messages = realm.objects("Message").filtered("roomId == $0", roomId);
      }

      messages.forEach((msg: any) => {
        const details = msg.seen_details;

        // find existing index
        const idx = details.findIndex(
          (d: any) => String(d.participantId) === String(participantId)
        );
        Logger.log("idx", idx);
        if (idx !== -1) {
          Logger.log("details", details);
          // update in place
          //if (details[idx].status === "seen") return;
          details[idx].status = newStatus;
        }
      });
    });
  } catch (err) {
    console.error("updateMessageStatus error:", err);
  }
}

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
  try {
    realm.write(() => {
      const realmMessages = realm
        .objects("Message")
        .filtered("roomId == $0", roomId);
      Logger.log("realmMessages", realmMessages);
      realmMessages.forEach((m: any) => {
        const existing: any[] = Array.isArray(m.seen_details)
          ? [...m.seen_details]
          : [];
        console.log("Before update", m.seen_details);

        const idx = existing.findIndex(
          (d) => String(d?.participantId) === String(seenByUserId)
        );
        Logger.log("idx", idx);
        if (idx >= 0) {
          existing[idx] = { ...existing[idx], status: "seen" };
          m.seen_details = existing as any;
        }
      });
    });
  } catch (error) {
    Logger.log("errr", error);
  }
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

// Delete one or multiple messages from Realm
export const deleteMessagesFromRealm = (
  realm: Realm,
  localIds: string[] // array of localIds
) => {
  try {
    realm.write(() => {
      // Find all messages that match localIds
      const messagesToDelete = realm
        .objects("Message")
        .filtered("localId IN $0", localIds);

      if (messagesToDelete.length > 0) {
        realm.delete(messagesToDelete);
        console.log(`Deleted ${messagesToDelete.length} messages from Realm`);
      } else {
        console.log("No messages found for deletion");
      }
    });
  } catch (err) {
    console.error("Error deleting messages from Realm:", err);
  }
};

export const softDeleteMessages = (realm: Realm, localIds: string[]) => {
  try {
    Logger.log("soft deleting");
    realm.write(() => {
      const messages = realm
        .objects("Message")
        .filtered("localId IN $0", localIds);

      messages.forEach((m: any) => {
        m.messageType = "delete_msg";
        m.message = ""; // optional: clear message text
      });
    });
  } catch (err) {
    console.error("Error soft deleting messages:", err);
  }
};

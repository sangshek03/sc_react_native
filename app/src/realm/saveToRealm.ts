import { Realm } from "realm";

// Generic upsert for a single Message
export const upsertMessage = (realm: Realm, message: any) => {
  realm.write(() => {
    realm.create("Message", message, Realm.UpdateMode.Modified);
  });
};

// Save an incoming socket message
export const saveIncomingMessage = (realm: Realm, data: any) => {
  upsertMessage(realm, data);
};

// Mark a message as seen for a specific localId and user
export const markSeenByLocalId = (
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
      if (idx >= 0) {
        const copy = existing.slice();
        copy[idx] = { ...copy[idx], status: "seen" };
        m.seen_details = copy as any;
      } else if (createIfMissing) {
        m.seen_details = [
          ...existing,
          { participantId: String(seenByUserId), status: "seen" },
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

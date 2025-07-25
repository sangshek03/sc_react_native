import React from 'react';
import { Image, StyleSheet, TouchableOpacity } from 'react-native';
import { AppImage, AppText, AppView } from './commonComponents';
import { apptheme } from '../Theme/theme';

interface ChatListCardProps {
  name: string;
  lastMessage: string;
  imageUrl: string;
  time: string;
  unreadCount?: number;
  onPress: () => void;
}

const ChatListCard: React.FC<ChatListCardProps> = ({
  name,
  lastMessage,
  imageUrl,
  time,
  unreadCount,
  onPress,
}) => {
  return (
    <TouchableOpacity onPress={onPress} style={styles.container}>
      <AppView style={styles.imageContainer}>
        <AppImage source={{ uri: imageUrl }} style={styles.avatar} />
      </AppView>
      <AppView style={styles.textContainer}>
        <AppView isRow style={styles.header}>
          <AppText style={{ ...apptheme.h15 }}>{name}</AppText>
          <AppText style={styles.time}>{time}</AppText>
        </AppView>
        <AppView isRow style={styles.messageContainer}>
          <AppText style={styles.lastMessage} numberOfLines={1}>
            {lastMessage}
          </AppText>
          {unreadCount && unreadCount > 0 && (
            <AppView style={styles.unreadBadge}>
              <AppText style={styles.unreadText}>{unreadCount}</AppText>
            </AppView>
          )}
        </AppView>
      </AppView>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: 'white',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E0E0E0',
  },
  imageContainer: {
    marginRight: 16,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  time: {
    fontSize: 12,
    color: '#888',
  },
  messageContainer: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    color: '#555',
    flex: 1, // take available space
  },
  unreadBadge: {
    backgroundColor: '#25D366', // WhatsApp green
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    paddingHorizontal: 5,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  unreadText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default ChatListCard;

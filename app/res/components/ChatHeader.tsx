import React from 'react';
import { StyleSheet, Image, TouchableOpacity, View } from 'react-native';
import { AppFastImage, AppText, AppView } from './commonComponents';
import { defaultProfileImage } from '../assets/Assets';

interface ChatHeaderProps {
  name: string;
  profileImage?: string;
  onPressBack?: () => void;
}

const ChatHeader = ({ name, profileImage, onPressBack }: ChatHeaderProps) => {
  return (
    <AppView isRow style={styles.container}>
      {onPressBack && (
        <TouchableOpacity style={styles.backButton} onPress={onPressBack}>
          <AppText style={styles.backButtonText}>←</AppText>
        </TouchableOpacity>
      )}
      <AppView isRow style={styles.content}>
        <AppFastImage
          source={profileImage ? { uri: profileImage } : defaultProfileImage}
          style={styles.profileImage}
          resizeMode="cover"
        />
        <AppView style={styles.nameContainer}>
          <AppText style={styles.name}>{name}</AppText>
          <AppText style={styles.status}>online</AppText>
        </AppView>
      </AppView>
    </AppView>
  );
};

export default ChatHeader;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    marginRight: 10,
  },
  backButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    alignItems: 'center',
  },
  profileImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
  },
  nameContainer: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  status: {
    fontSize: 12,
    color: '#666',
  },
});
